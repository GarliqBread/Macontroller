use std::collections::{HashMap, HashSet};
use std::sync::mpsc::{channel, Receiver, RecvTimeoutError, Sender};
use std::time::{Duration, Instant};

use gilrs::ev::Code;
use gilrs::{Axis, Button, Event, EventType, Gilrs, PowerInfo};
use serde::Serialize;
use tauri::{AppHandle, Emitter};

use crate::config::{ButtonAction, Profile};
use crate::gc::{self, GcState};
use crate::output::Output;

const ACTIVE_INTERVAL: Duration = Duration::from_millis(8);
const IDLE_INTERVAL: Duration = Duration::from_millis(250);
const STICKS: [&str; 2] = ["LeftStick", "RightStick"];

#[derive(Clone, Serialize)]
pub struct LastAction {
    control: &'static str,
    action: ButtonAction,
}

#[derive(Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct EngineStats {
    controllers: Vec<String>,
    category: String,
    backend: &'static str,
    battery_percent: Option<u8>,
    battery_state: &'static str,
    has_motion: bool,
    has_haptics: bool,
    poll_hz: u32,
    events: u64,
    actions_sent: u64,
    last_action: Option<LastAction>,
}

#[derive(Clone, Serialize)]
struct InputEvent {
    control: &'static str,
    value: f32,
}

enum EngineCommand {
    Configure { enabled: bool, profile: Profile },
    SetUiVisible(bool),
    Stats(Sender<EngineStats>),
    Shutdown(Sender<()>),
}

pub struct EngineHandle {
    commands: Sender<EngineCommand>,
}

impl EngineHandle {
    pub fn start(app: AppHandle, enabled: bool, profile: Profile) -> Self {
        let (commands, receiver) = channel();
        std::thread::spawn(move || Engine::new(app, enabled, profile).run(receiver));
        Self { commands }
    }

    pub fn configure(&self, enabled: bool, profile: Profile) -> Result<(), String> {
        self.send(EngineCommand::Configure { enabled, profile })
    }

    pub fn set_ui_visible(&self, visible: bool) -> Result<(), String> {
        self.send(EngineCommand::SetUiVisible(visible))
    }

    pub fn stats(&self) -> Result<EngineStats, String> {
        let (reply, response) = channel();
        self.send(EngineCommand::Stats(reply))?;
        response
            .recv_timeout(Duration::from_secs(2))
            .map_err(|e| e.to_string())
    }

    pub fn shutdown(&self) {
        let (reply, response) = channel();
        if self.send(EngineCommand::Shutdown(reply)).is_ok() {
            let _ = response.recv_timeout(Duration::from_secs(1));
        }
    }

    fn send(&self, command: EngineCommand) -> Result<(), String> {
        self.commands.send(command).map_err(|e| e.to_string())
    }
}

struct Engine {
    app: AppHandle,
    gilrs: Option<Gilrs>,
    output: Output,
    enabled: bool,
    profile: Profile,
    ui_visible: bool,
    gc_name: Option<String>,
    pressed: HashSet<&'static str>,
    sticks: [(f32, f32); 2],
    reported_axes: HashMap<&'static str, f32>,
    last_tick: Instant,
    last_connect_attempt: Instant,
    poll_window: (Instant, u32),
    poll_hz: u32,
    events: u64,
    last_action: Option<LastAction>,
}

impl Engine {
    fn new(app: AppHandle, enabled: bool, profile: Profile) -> Self {
        let now = Instant::now();
        let mut output = Output::default();
        output.try_connect();
        Self {
            app,
            gilrs: Gilrs::new().ok(),
            output,
            enabled,
            profile,
            ui_visible: true,
            gc_name: None,
            pressed: HashSet::new(),
            sticks: [(0.0, 0.0); 2],
            reported_axes: HashMap::new(),
            last_tick: now,
            last_connect_attempt: now,
            poll_window: (now, 0),
            poll_hz: 0,
            events: 0,
            last_action: None,
        }
    }

    fn run(mut self, commands: Receiver<EngineCommand>) {
        let mut next_tick = Instant::now();
        loop {
            match commands.recv_timeout(next_tick.saturating_duration_since(Instant::now())) {
                Ok(EngineCommand::Configure { enabled, profile }) => {
                    self.configure(enabled, profile);
                    next_tick = Instant::now();
                }
                Ok(EngineCommand::SetUiVisible(visible)) => {
                    self.set_ui_visible(visible);
                    next_tick = Instant::now();
                }
                Ok(EngineCommand::Stats(reply)) => {
                    let _ = reply.send(self.stats());
                }
                Ok(EngineCommand::Shutdown(reply)) => {
                    self.output.release_all();
                    std::thread::sleep(Duration::from_millis(50));
                    // Reply before dropping: Enigo's drop sleeps longer the more events it has sent.
                    let _ = reply.send(());
                    return;
                }
                Err(RecvTimeoutError::Timeout) => {
                    let interval = self.tick();
                    next_tick = Instant::now() + interval;
                }
                Err(RecvTimeoutError::Disconnected) => return,
            }
        }
    }

    fn configure(&mut self, enabled: bool, profile: Profile) {
        let mappings_changed = profile.id != self.profile.id
            || profile.button_mappings != self.profile.button_mappings
            || profile.stick_mappings != self.profile.stick_mappings;
        if !enabled || mappings_changed {
            self.output.release_all();
        }
        self.enabled = enabled;
        self.profile = profile;
    }

    fn set_ui_visible(&mut self, visible: bool) {
        self.ui_visible = visible;
        if visible {
            self.reported_axes.clear();
            for &control in &self.pressed {
                self.emit_input(control, 1.0);
            }
        }
    }

    fn tick(&mut self) -> Duration {
        let now = Instant::now();
        let dt = now.duration_since(self.last_tick).as_secs_f32().min(0.05);
        self.last_tick = now;
        self.measure_poll_rate(now);

        if !self.output.is_ready()
            && now.duration_since(self.last_connect_attempt) >= Duration::from_secs(1)
        {
            self.last_connect_attempt = now;
            self.output.try_connect();
            if self.output.is_ready() {
                let _ = self.app.emit("engine-error", "");
            }
        }

        let pad = gc::poll_all().into_iter().next();
        let name = pad.as_ref().map(|p| p.name.clone());
        if name != self.gc_name {
            if name.is_none() {
                self.reset_input();
            }
            self.gc_name = name;
            let _ = self.app.emit("gamepads-changed", ());
        }

        let connected = match &pad {
            Some(pad) => {
                if let Some(gilrs) = &mut self.gilrs {
                    while gilrs.next_event().is_some() {}
                }
                self.read_gc(pad);
                true
            }
            None => {
                while let Some(event) = self.gilrs.as_mut().and_then(Gilrs::next_event) {
                    self.read_gilrs(event);
                }
                self.gilrs
                    .as_ref()
                    .is_some_and(|g| g.gamepads().any(|(_, pad)| pad.is_connected()))
            }
        };

        if self.enabled {
            for (stick, position) in STICKS.into_iter().zip(self.sticks) {
                self.output.drive_stick(stick, position, &self.profile, dt);
            }
        }

        if connected && (self.enabled || self.ui_visible) {
            ACTIVE_INTERVAL
        } else {
            IDLE_INTERVAL
        }
    }

    fn measure_poll_rate(&mut self, now: Instant) {
        let (started, ticks) = &mut self.poll_window;
        *ticks += 1;
        let elapsed = now.duration_since(*started).as_secs_f32();
        if elapsed >= 1.0 {
            self.poll_hz = (*ticks as f32 / elapsed).round() as u32;
            self.poll_window = (now, 0);
        }
    }

    fn stats(&self) -> EngineStats {
        let base = EngineStats {
            battery_state: "unknown",
            backend: "None",
            poll_hz: self.poll_hz,
            events: self.events,
            actions_sent: self.output.actions_sent,
            last_action: self.last_action.clone(),
            ..Default::default()
        };

        let gc_pads = gc::poll_all();
        if let Some(pad) = gc_pads.first() {
            return EngineStats {
                controllers: gc_pads.iter().map(|p| p.name.clone()).collect(),
                category: pad.category.clone(),
                backend: "GameController",
                battery_percent: pad.battery_percent,
                battery_state: pad.battery_state,
                has_motion: pad.has_motion,
                has_haptics: pad.has_haptics,
                ..base
            };
        }

        let hid_pads: Vec<_> = self
            .gilrs
            .iter()
            .flat_map(|g| g.gamepads())
            .map(|(_, pad)| pad)
            .filter(|pad| pad.is_connected())
            .collect();
        let Some(pad) = hid_pads.first() else {
            return base;
        };
        let (battery_percent, battery_state) = match pad.power_info() {
            PowerInfo::Discharging(percent) => (Some(percent), "discharging"),
            PowerInfo::Charging(percent) => (Some(percent), "charging"),
            PowerInfo::Charged => (Some(100), "full"),
            PowerInfo::Wired => (None, "wired"),
            PowerInfo::Unknown => (None, "unknown"),
        };
        EngineStats {
            controllers: hid_pads.iter().map(|p| p.name().to_string()).collect(),
            category: "HID Gamepad".into(),
            backend: "IOKit HID",
            battery_percent,
            battery_state,
            has_haptics: pad.is_ff_supported(),
            ..base
        }
    }

    fn read_gc(&mut self, pad: &GcState) {
        for &(control, bit) in gc::GC_BUTTON_BITS {
            self.set_button(control, pad.buttons & bit != 0);
        }
        self.set_trigger("LeftTrigger2", "LeftTriggerAnalog", pad.left_trigger);
        self.set_trigger("RightTrigger2", "RightTriggerAnalog", pad.right_trigger);
        self.sticks = [(pad.left_x, pad.left_y), (pad.right_x, pad.right_y)];
        self.report_axis("LeftStickX", pad.left_x);
        self.report_axis("LeftStickY", pad.left_y);
        self.report_axis("RightStickX", pad.right_x);
        self.report_axis("RightStickY", pad.right_y);
    }

    fn read_gilrs(&mut self, event: Event) {
        match event.event {
            EventType::Connected => {
                let _ = self.app.emit("gamepads-changed", ());
            }
            EventType::Disconnected => {
                self.reset_input();
                let _ = self.app.emit("gamepads-changed", ());
            }
            // ButtonPressed/Released also arrive, but their thresholds would press triggers twice.
            EventType::ButtonChanged(button, value, code) => match button_name(button, code) {
                Some("LeftTrigger2") => {
                    self.set_trigger("LeftTrigger2", "LeftTriggerAnalog", value);
                }
                Some("RightTrigger2") => {
                    self.set_trigger("RightTrigger2", "RightTriggerAnalog", value);
                }
                Some(control) => {
                    let was_down = self.pressed.contains(control);
                    self.set_button(control, is_past_threshold(was_down, value));
                }
                None => {}
            },
            EventType::AxisChanged(Axis::Unknown, value, code) => {
                if let Some(axis) = unknown_axis(code) {
                    let inverted =
                        matches!(axis, Axis::LeftStickY | Axis::RightStickY | Axis::DPadY);
                    self.set_axis(axis, if inverted { -value } else { value });
                }
            }
            EventType::AxisChanged(axis, value, _) => self.set_axis(axis, value),
            _ => {}
        }
    }

    fn set_axis(&mut self, axis: Axis, value: f32) {
        match axis {
            Axis::LeftStickX => {
                self.sticks[0].0 = value;
                self.report_axis("LeftStickX", value);
            }
            Axis::LeftStickY => {
                self.sticks[0].1 = value;
                self.report_axis("LeftStickY", value);
            }
            Axis::RightStickX => {
                self.sticks[1].0 = value;
                self.report_axis("RightStickX", value);
            }
            Axis::RightStickY => {
                self.sticks[1].1 = value;
                self.report_axis("RightStickY", value);
            }
            Axis::LeftZ => {
                self.set_trigger("LeftTrigger2", "LeftTriggerAnalog", (value + 1.0) * 0.5);
            }
            Axis::RightZ => {
                self.set_trigger("RightTrigger2", "RightTriggerAnalog", (value + 1.0) * 0.5);
            }
            Axis::DPadX => {
                self.set_button("DPadLeft", value < -0.5);
                self.set_button("DPadRight", value > 0.5);
            }
            Axis::DPadY => {
                self.set_button("DPadUp", value > 0.5);
                self.set_button("DPadDown", value < -0.5);
            }
            Axis::Unknown => {}
        }
    }

    fn set_trigger(&mut self, control: &'static str, analog: &'static str, value: f32) {
        self.report_axis(analog, value);
        let was_down = self.pressed.contains(control);
        self.set_button(control, is_past_threshold(was_down, value));
    }

    fn set_button(&mut self, control: &'static str, down: bool) {
        let changed = if down {
            self.pressed.insert(control)
        } else {
            self.pressed.remove(control)
        };
        if !changed {
            return;
        }
        self.events += 1;
        self.emit_input(control, if down { 1.0 } else { 0.0 });

        if !down {
            self.output.release(control);
            return;
        }
        if !self.enabled {
            return;
        }
        let Some(action) = self.profile.button_mappings.get(control) else {
            return;
        };
        if *action == ButtonAction::None {
            return;
        }
        match self.output.press(control, action) {
            Ok(()) => {
                self.last_action = Some(LastAction {
                    control,
                    action: action.clone(),
                });
            }
            Err(message) => {
                let _ = self.app.emit("engine-error", message);
            }
        }
    }

    fn report_axis(&mut self, axis: &'static str, value: f32) {
        let reported = self.reported_axes.entry(axis).or_default();
        if (value - *reported).abs() > 0.02 || (value == 0.0 && *reported != 0.0) {
            *reported = value;
            self.events += 1;
            self.emit_input(axis, value);
        }
    }

    fn emit_input(&self, control: &'static str, value: f32) {
        if self.ui_visible {
            let _ = self
                .app
                .emit("gamepad-event", InputEvent { control, value });
        }
    }

    fn reset_input(&mut self) {
        self.pressed.clear();
        self.reported_axes.clear();
        self.sticks = [(0.0, 0.0); 2];
        self.output.release_all();
    }
}

fn is_past_threshold(was_down: bool, value: f32) -> bool {
    value > if was_down { 0.35 } else { 0.45 }
}

fn button_name(button: Button, code: Code) -> Option<&'static str> {
    Some(match button {
        Button::South => "South",
        Button::East => "East",
        Button::West => "West",
        Button::North => "North",
        Button::LeftTrigger => "LeftTrigger",
        Button::RightTrigger => "RightTrigger",
        Button::LeftTrigger2 => "LeftTrigger2",
        Button::RightTrigger2 => "RightTrigger2",
        Button::Select => "Select",
        Button::Start => "Start",
        Button::Mode => "Mode",
        Button::LeftThumb => "LeftThumb",
        Button::RightThumb => "RightThumb",
        Button::DPadUp => "DPadUp",
        Button::DPadDown => "DPadDown",
        Button::DPadLeft => "DPadLeft",
        Button::DPadRight => "DPadRight",
        Button::Unknown => return unknown_button(code),
        Button::C | Button::Z => return None,
    })
}

fn unknown_button(code: Code) -> Option<&'static str> {
    const HID_BUTTON_PAGE: u32 = 0x09;
    const NAMES: [&str; 17] = [
        "South",
        "East",
        "West",
        "North",
        "LeftTrigger",
        "RightTrigger",
        "LeftTrigger2",
        "RightTrigger2",
        "Select",
        "Start",
        "LeftThumb",
        "RightThumb",
        "Mode",
        "DPadUp",
        "DPadDown",
        "DPadLeft",
        "DPadRight",
    ];
    let raw = code.into_u32();
    if raw >> 16 != HID_BUTTON_PAGE {
        return None;
    }
    let index = ((raw & 0xFFFF) as usize).checked_sub(1)?;
    NAMES.get(index).copied()
}

fn unknown_axis(code: Code) -> Option<Axis> {
    let raw = code.into_u32();
    match (raw >> 16, raw & 0xFFFF) {
        (0x01, 0x30) => Some(Axis::LeftStickX),
        (0x01, 0x31) => Some(Axis::LeftStickY),
        (0x01, 0x32) | (0x02, 0xC5) => Some(Axis::LeftZ),
        (0x01, 0x33) => Some(Axis::RightStickX),
        (0x01, 0x34) => Some(Axis::RightStickY),
        (0x01, 0x35) | (0x02, 0xC4) => Some(Axis::RightZ),
        (0x01, 0x39) => Some(Axis::DPadX),
        (0x01, 0x3A) => Some(Axis::DPadY),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::is_past_threshold;

    #[test]
    fn slow_trigger_pull_and_release_presses_once() {
        let mut down = false;
        let mut presses = 0;
        for v in [0.0, 0.3, 0.5, 0.8, 1.0, 0.7, 0.6, 0.5, 0.4, 0.3, 0.0] {
            let next = is_past_threshold(down, v);
            presses += u32::from(next && !down);
            down = next;
        }
        assert_eq!(presses, 1);
        assert!(!down);
    }
}
