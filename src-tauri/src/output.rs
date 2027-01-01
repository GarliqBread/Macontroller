use std::collections::HashMap;

use enigo::{
    Axis, Button, Coordinate, Direction, Enigo, InputResult, Key, Keyboard, Mouse, Settings,
};

use crate::config::{ButtonAction, MediaKind, MouseBtn, Profile, StickAction, SystemKind};
use crate::{is_accessibility_trusted, keys};

enum Held {
    Key(Key),
    Mouse(Button),
}

#[derive(Default)]
pub struct Output {
    enigo: Option<Enigo>,
    held_buttons: HashMap<&'static str, Held>,
    held_stick_keys: HashMap<(&'static str, usize), Key>,
    pointer_remainder: (f32, f32),
    scroll_remainder: (f32, f32),
    pub actions_sent: u64,
}

impl Output {
    pub fn is_ready(&self) -> bool {
        self.enigo.is_some()
    }

    pub fn try_connect(&mut self) {
        if self.enigo.is_none() && is_accessibility_trusted() {
            self.enigo = Enigo::new(&Settings::default()).ok();
        }
    }

    pub fn press(&mut self, control: &'static str, action: &ButtonAction) -> Result<(), String> {
        let enigo = self
            .enigo
            .as_mut()
            .ok_or("Accessibility permission required to send keyboard and mouse events.")?;

        let sent = match action {
            ButtonAction::None => return Ok(()),
            ButtonAction::Key { key, modifiers } => {
                let parsed = keys::parse_key(key).ok_or_else(|| {
                    format!("Key '{key}' on {control} isn't supported. Record it again.")
                })?;
                if modifiers.is_empty() {
                    enigo.key(parsed, Direction::Press).map(|()| {
                        self.held_buttons.insert(control, Held::Key(parsed));
                    })
                } else {
                    let modifiers: Vec<Key> = modifiers
                        .iter()
                        .filter_map(|m| keys::parse_modifier(m))
                        .collect();
                    chord(enigo, &modifiers, parsed)
                }
            }
            ButtonAction::MouseClick { button } => {
                let button = match button {
                    MouseBtn::Primary => Some(Button::Left),
                    MouseBtn::Secondary => Some(Button::Right),
                    MouseBtn::Middle => Some(Button::Middle),
                    MouseBtn::DoubleClick => None,
                };
                match button {
                    Some(button) => enigo.button(button, Direction::Press).map(|()| {
                        self.held_buttons.insert(control, Held::Mouse(button));
                    }),
                    None => enigo
                        .button(Button::Left, Direction::Click)
                        .and_then(|()| enigo.button(Button::Left, Direction::Click)),
                }
            }
            ButtonAction::Media { kind } => enigo.key(media_key(kind), Direction::Click),
            ButtonAction::System { kind } => {
                let (modifiers, key) = system_shortcut(kind);
                chord(enigo, modifiers, key)
            }
        };

        sent.map_err(|e| format!("Couldn't send the action for {control}: {e}"))?;
        self.actions_sent += 1;
        Ok(())
    }

    pub fn release(&mut self, control: &str) {
        if let (Some(held), Some(enigo)) = (self.held_buttons.remove(control), &mut self.enigo) {
            release_held(enigo, held);
        }
    }

    pub fn release_all(&mut self) {
        let buttons = self.held_buttons.drain().map(|(_, held)| held);
        let stick_keys = self.held_stick_keys.drain().map(|(_, key)| Held::Key(key));
        let held: Vec<Held> = buttons.chain(stick_keys).collect();
        if let Some(enigo) = &mut self.enigo {
            for item in held {
                release_held(enigo, item);
            }
        }
    }

    pub fn drive_stick(
        &mut self,
        stick: &'static str,
        position: (f32, f32),
        profile: &Profile,
        dt: f32,
    ) {
        let deadzone = profile.deadzone.clamp(0.05, 0.40);
        match profile.stick_mappings.get(stick) {
            None | Some(StickAction::None) => {}
            Some(StickAction::MovePointer) => {
                self.move_pointer(position, deadzone, profile.pointer_speed, dt);
            }
            Some(StickAction::Scroll) => {
                self.scroll(position, deadzone + 0.04, profile.scroll_speed, dt);
            }
            Some(StickAction::Wasd) => {
                let keys = [Some("w"), Some("s"), Some("a"), Some("d")];
                self.hold_directions(stick, position, deadzone, keys);
            }
            Some(StickAction::Arrows) => {
                let keys = [Some("up"), Some("down"), Some("left"), Some("right")];
                self.hold_directions(stick, position, deadzone, keys);
            }
            Some(StickAction::CustomKeys {
                up,
                down,
                left,
                right,
            }) => {
                let keys = [up, down, left, right].map(|key| key.as_deref());
                self.hold_directions(stick, position, deadzone, keys);
            }
        }
    }

    fn move_pointer(&mut self, position: (f32, f32), deadzone: f32, speed: f32, dt: f32) {
        let Some(enigo) = &mut self.enigo else { return };
        let Some((x, y, amount)) = deflection(position, deadzone) else {
            return;
        };
        let curve = amount * amount * 0.85 + amount * 0.15;
        let distance = curve * (220.0 + speed.clamp(1.0, 9.0) * 210.0) * dt;
        let dx = whole_steps(&mut self.pointer_remainder.0, x * distance);
        let dy = whole_steps(&mut self.pointer_remainder.1, -y * distance);
        if (dx != 0 || dy != 0) && enigo.move_mouse(dx, dy, Coordinate::Rel).is_ok() {
            self.actions_sent += 1;
        }
    }

    fn scroll(&mut self, position: (f32, f32), deadzone: f32, speed: f32, dt: f32) {
        let Some(enigo) = &mut self.enigo else { return };
        let Some((x, y, amount)) = deflection(position, deadzone) else {
            return;
        };
        let curve = amount * amount * 0.75 + amount * 0.25;
        let distance = curve * (8.0 + speed.clamp(1.0, 9.0) * 7.5) * dt;
        let dx = whole_steps(&mut self.scroll_remainder.0, x * distance);
        let dy = whole_steps(&mut self.scroll_remainder.1, -y * distance);
        for (steps, axis) in [(dy, Axis::Vertical), (dx, Axis::Horizontal)] {
            if steps != 0 && enigo.scroll(steps, axis).is_ok() {
                self.actions_sent += 1;
            }
        }
    }

    fn hold_directions(
        &mut self,
        stick: &'static str,
        (x, y): (f32, f32),
        deadzone: f32,
        keys: [Option<&str>; 4],
    ) {
        let Some(enigo) = &mut self.enigo else { return };
        let press_at = (deadzone + 0.28).clamp(0.35, 0.72);
        let release_at = press_at - 0.12;

        for (direction, (value, key)) in [y, -y, -x, x].into_iter().zip(keys).enumerate() {
            let slot = (stick, direction);
            if let Some(&held) = self.held_stick_keys.get(&slot) {
                if value <= release_at {
                    let _ = enigo.key(held, Direction::Release);
                    self.held_stick_keys.remove(&slot);
                }
            } else if value > press_at {
                if let Some(key) = key.and_then(keys::parse_key) {
                    if enigo.key(key, Direction::Press).is_ok() {
                        self.held_stick_keys.insert(slot, key);
                        self.actions_sent += 1;
                    }
                }
            }
        }
    }
}

fn release_held(enigo: &mut Enigo, held: Held) {
    let _ = match held {
        Held::Key(key) => enigo.key(key, Direction::Release),
        Held::Mouse(button) => enigo.button(button, Direction::Release),
    };
}

fn chord(enigo: &mut Enigo, modifiers: &[Key], key: Key) -> InputResult<()> {
    for &modifier in modifiers {
        let _ = enigo.key(modifier, Direction::Press);
    }
    let result = enigo.key(key, Direction::Click);
    for &modifier in modifiers.iter().rev() {
        let _ = enigo.key(modifier, Direction::Release);
    }
    result
}

fn media_key(kind: &MediaKind) -> Key {
    match kind {
        MediaKind::PlayPause => Key::MediaPlayPause,
        MediaKind::SkipForward => Key::MediaNextTrack,
        MediaKind::SkipBack => Key::MediaPrevTrack,
        MediaKind::VolumeUp => Key::VolumeUp,
        MediaKind::VolumeDown => Key::VolumeDown,
        MediaKind::Mute => Key::VolumeMute,
        MediaKind::BrightnessUp => Key::BrightnessUp,
        MediaKind::BrightnessDown => Key::BrightnessDown,
    }
}

fn system_shortcut(kind: &SystemKind) -> (&'static [Key], Key) {
    match kind {
        SystemKind::MissionControl => (&[], Key::MissionControl),
        SystemKind::Launchpad => (&[], Key::Launchpad),
        SystemKind::ShowDesktop => (&[], Key::F11),
        SystemKind::AppExpose => (&[Key::Control], Key::DownArrow),
        SystemKind::NextDesktop => (&[Key::Control], Key::RightArrow),
        SystemKind::PrevDesktop => (&[Key::Control], Key::LeftArrow),
        SystemKind::LookUp => (&[Key::Control, Key::Meta], Key::Other(keys::ANSI_D)),
    }
}

fn deflection((x, y): (f32, f32), deadzone: f32) -> Option<(f32, f32, f32)> {
    let magnitude = x.hypot(y);
    if magnitude <= deadzone {
        return None;
    }
    let amount = ((magnitude - deadzone) / (1.0 - deadzone)).min(1.0);
    Some((x / magnitude, y / magnitude, amount))
}

fn whole_steps(remainder: &mut f32, delta: f32) -> i32 {
    *remainder += delta;
    let whole = remainder.trunc();
    *remainder -= whole;
    whole as i32
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn deflection_ignores_the_deadzone_and_caps_at_full() {
        assert_eq!(deflection((0.1, 0.0), 0.14), None);
        assert_eq!(deflection((0.0, -1.0), 0.14), Some((0.0, -1.0, 1.0)));
        assert_eq!(deflection((1.0, 1.0), 0.14).unwrap().2, 1.0);
    }

    #[test]
    fn slow_movement_accumulates_into_whole_steps() {
        let mut remainder = 0.0;
        let total: i32 = (0..8).map(|_| whole_steps(&mut remainder, -0.25)).sum();
        assert_eq!(total, -2);
    }
}
