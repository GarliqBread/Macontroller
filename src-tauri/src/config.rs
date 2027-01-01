use std::collections::HashMap;
use std::io::{ErrorKind, Write};
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum MouseBtn {
    Primary,
    Secondary,
    Middle,
    DoubleClick,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum MediaKind {
    PlayPause,
    SkipForward,
    SkipBack,
    VolumeUp,
    VolumeDown,
    Mute,
    BrightnessUp,
    BrightnessDown,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum SystemKind {
    MissionControl,
    AppExpose,
    ShowDesktop,
    Launchpad,
    NextDesktop,
    PrevDesktop,
    LookUp,
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum ButtonAction {
    None,
    Key {
        key: String,
        #[serde(default)]
        modifiers: Vec<String>,
    },
    MouseClick {
        button: MouseBtn,
    },
    Media {
        kind: MediaKind,
    },
    System {
        kind: SystemKind,
    },
}

#[derive(Clone, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(tag = "type", rename_all = "camelCase")]
pub enum StickAction {
    None,
    MovePointer,
    Scroll,
    Wasd,
    Arrows,
    CustomKeys {
        up: Option<String>,
        down: Option<String>,
        left: Option<String>,
        right: Option<String>,
    },
}

fn default_deadzone() -> f32 {
    0.14
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub enum Preset {
    Blank,
    Desktop,
    Gaming,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub preset: Preset,
    pub pointer_speed: f32,
    pub scroll_speed: f32,
    #[serde(default = "default_deadzone")]
    pub deadzone: f32,
    pub button_mappings: HashMap<String, ButtonAction>,
    pub stick_mappings: HashMap<String, StickAction>,
}

impl Profile {
    pub fn from_preset(preset: Preset, id: impl Into<String>, name: impl Into<String>) -> Self {
        match preset {
            Preset::Blank => Self::blank_preset(id, name),
            Preset::Desktop => Self::desktop_preset(id, name),
            Preset::Gaming => Self::gaming_preset(id, name),
        }
    }

    pub fn reset(&mut self) {
        *self = Self::from_preset(self.preset, self.id.clone(), self.name.clone());
    }

    pub fn desktop_preset(id: impl Into<String>, name: impl Into<String>) -> Self {
        let mut buttons = HashMap::new();
        buttons.insert(
            "Select".into(),
            ButtonAction::Key {
                key: "n".into(),
                modifiers: vec!["shift".into(), "meta".into()],
            },
        );
        buttons.insert(
            "LeftTrigger2".into(),
            ButtonAction::System {
                kind: SystemKind::ShowDesktop,
            },
        );
        buttons.insert(
            "LeftTrigger".into(),
            ButtonAction::Media {
                kind: MediaKind::BrightnessDown,
            },
        );
        buttons.insert(
            "DPadUp".into(),
            ButtonAction::Media {
                kind: MediaKind::VolumeUp,
            },
        );
        buttons.insert(
            "DPadLeft".into(),
            ButtonAction::Media {
                kind: MediaKind::SkipBack,
            },
        );
        buttons.insert(
            "DPadDown".into(),
            ButtonAction::Media {
                kind: MediaKind::VolumeDown,
            },
        );
        buttons.insert(
            "DPadRight".into(),
            ButtonAction::Media {
                kind: MediaKind::SkipForward,
            },
        );
        buttons.insert(
            "LeftThumb".into(),
            ButtonAction::Key {
                key: "c".into(),
                modifiers: vec!["meta".into()],
            },
        );
        buttons.insert(
            "Start".into(),
            ButtonAction::Key {
                key: "i".into(),
                modifiers: vec!["alt".into(), "meta".into()],
            },
        );
        buttons.insert(
            "RightTrigger2".into(),
            ButtonAction::Media {
                kind: MediaKind::Mute,
            },
        );
        buttons.insert(
            "RightTrigger".into(),
            ButtonAction::Media {
                kind: MediaKind::BrightnessUp,
            },
        );
        buttons.insert(
            "North".into(),
            ButtonAction::System {
                kind: SystemKind::LookUp,
            },
        );
        buttons.insert(
            "East".into(),
            ButtonAction::MouseClick {
                button: MouseBtn::Secondary,
            },
        );
        buttons.insert(
            "South".into(),
            ButtonAction::MouseClick {
                button: MouseBtn::Primary,
            },
        );
        buttons.insert(
            "West".into(),
            ButtonAction::Media {
                kind: MediaKind::PlayPause,
            },
        );
        buttons.insert("RightThumb".into(), ButtonAction::None);
        buttons.insert(
            "Mode".into(),
            ButtonAction::Key {
                key: "v".into(),
                modifiers: vec!["meta".into()],
            },
        );

        let mut sticks = HashMap::new();
        sticks.insert("LeftStick".into(), StickAction::MovePointer);
        sticks.insert("RightStick".into(), StickAction::Scroll);

        Self {
            id: id.into(),
            name: name.into(),
            preset: Preset::Desktop,
            pointer_speed: 5.0,
            scroll_speed: 5.0,
            deadzone: default_deadzone(),
            button_mappings: buttons,
            stick_mappings: sticks,
        }
    }

    pub fn gaming_preset(id: impl Into<String>, name: impl Into<String>) -> Self {
        let mut buttons = HashMap::new();
        let key = |k: &str| ButtonAction::Key {
            key: k.into(),
            modifiers: vec![],
        };
        buttons.insert("South".into(), key("space"));
        buttons.insert("East".into(), key("e"));
        buttons.insert("West".into(), key("r"));
        buttons.insert("North".into(), key("q"));
        buttons.insert("DPadUp".into(), key("up"));
        buttons.insert("DPadDown".into(), key("down"));
        buttons.insert("DPadLeft".into(), key("left"));
        buttons.insert("DPadRight".into(), key("right"));
        buttons.insert("LeftTrigger".into(), key("shift"));
        buttons.insert("RightTrigger".into(), key("tab"));
        buttons.insert(
            "LeftTrigger2".into(),
            ButtonAction::MouseClick {
                button: MouseBtn::Secondary,
            },
        );
        buttons.insert(
            "RightTrigger2".into(),
            ButtonAction::MouseClick {
                button: MouseBtn::Primary,
            },
        );
        buttons.insert("LeftThumb".into(), key("control"));
        buttons.insert("RightThumb".into(), key("f"));
        buttons.insert("Select".into(), key("m"));
        buttons.insert("Start".into(), key("escape"));
        buttons.insert("Mode".into(), ButtonAction::None);

        let mut sticks = HashMap::new();
        sticks.insert("LeftStick".into(), StickAction::Wasd);
        sticks.insert("RightStick".into(), StickAction::MovePointer);

        Self {
            id: id.into(),
            name: name.into(),
            preset: Preset::Gaming,
            pointer_speed: 6.0,
            scroll_speed: 5.0,
            deadzone: default_deadzone(),
            button_mappings: buttons,
            stick_mappings: sticks,
        }
    }

    pub fn blank_preset(id: impl Into<String>, name: impl Into<String>) -> Self {
        Self {
            id: id.into(),
            name: name.into(),
            preset: Preset::Blank,
            pointer_speed: 5.0,
            scroll_speed: 5.0,
            deadzone: default_deadzone(),
            button_mappings: HashMap::new(),
            stick_mappings: HashMap::new(),
        }
    }
}

#[derive(Clone, Copy, Debug, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "lowercase")]
pub enum LayoutStyle {
    Auto,
    Rainbow3,
    Xbox,
    DualSense,
    DualShock4,
    SwitchPro,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppConfig {
    pub enabled: bool,
    pub layout_style: LayoutStyle,
    pub active_profile_id: String,
    pub profiles: Vec<Profile>,
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            layout_style: LayoutStyle::Auto,
            active_profile_id: "desktop".into(),
            profiles: vec![
                Profile::desktop_preset("desktop", "Desktop"),
                Profile::gaming_preset("gaming", "Gaming (WASD)"),
            ],
        }
    }
}

impl AppConfig {
    fn active_index(&self) -> usize {
        self.profiles
            .iter()
            .position(|p| p.id == self.active_profile_id)
            .unwrap_or(0)
    }

    pub fn active_profile(&self) -> &Profile {
        &self.profiles[self.active_index()]
    }

    pub fn active_profile_mut(&mut self) -> &mut Profile {
        let index = self.active_index();
        &mut self.profiles[index]
    }

    pub fn select_profile(&mut self, id: String) -> Result<(), String> {
        if !self.profiles.iter().any(|p| p.id == id) {
            return Err("That profile no longer exists.".into());
        }
        self.active_profile_id = id;
        Ok(())
    }

    pub fn delete_profile(&mut self, id: &str) -> Result<(), String> {
        if self.profiles.len() <= 1 {
            return Err("The last profile can't be deleted.".into());
        }
        self.profiles.retain(|p| p.id != id);
        self.active_profile_id = self.active_profile().id.clone();
        Ok(())
    }
}

pub fn load_config(path: &Path) -> AppConfig {
    let content = match std::fs::read_to_string(path) {
        Ok(content) => content,
        Err(e) if e.kind() == ErrorKind::NotFound => return AppConfig::default(),
        Err(e) => {
            back_up_unreadable(path, &e.to_string());
            return AppConfig::default();
        }
    };

    let reason = match serde_json::from_str::<AppConfig>(&content) {
        Ok(cfg) if !cfg.profiles.is_empty() => return cfg,
        Ok(_) => "no profiles".to_string(),
        Err(e) => e.to_string(),
    };
    back_up_unreadable(path, &reason);
    AppConfig::default()
}

fn back_up_unreadable(path: &Path, reason: &str) {
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis())
        .unwrap_or(0);
    let backup = path.with_extension(format!("invalid-{ts}.json"));
    match std::fs::rename(path, &backup) {
        Ok(()) => eprintln!(
            "config unreadable ({reason}); moved to {}",
            backup.display()
        ),
        Err(e) => eprintln!("config unreadable ({reason}); backup failed: {e}"),
    }
}

pub fn save_config(path: &Path, cfg: &AppConfig) -> Result<(), String> {
    let write = || -> std::io::Result<()> {
        if let Some(parent) = path.parent() {
            std::fs::create_dir_all(parent)?;
        }
        let tmp = path.with_extension("json.tmp");
        let mut file = std::fs::File::create(&tmp)?;
        file.write_all(&serde_json::to_vec_pretty(cfg)?)?;
        file.sync_all()?;
        std::fs::rename(&tmp, path)
    };
    write().map_err(|e| format!("Couldn't save settings: {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_config(test: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("macontroller-{test}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir.join("config.json")
    }

    #[test]
    fn unreadable_config_is_kept_as_backup() {
        let path = temp_config("backup");
        std::fs::write(&path, "{ not json").unwrap();

        let cfg = load_config(&path);
        save_config(&path, &cfg).unwrap();

        let dir = path.parent().unwrap();
        let backups: Vec<_> = std::fs::read_dir(dir)
            .unwrap()
            .map(|e| e.unwrap().path())
            .filter(|p| p.to_string_lossy().contains("invalid-"))
            .collect();
        assert_eq!(backups.len(), 1);
        assert_eq!(std::fs::read_to_string(&backups[0]).unwrap(), "{ not json");
        assert_eq!(load_config(&path).profiles.len(), 2);
        std::fs::remove_dir_all(dir).unwrap();
    }

    #[test]
    fn deleting_the_active_profile_selects_another_but_keeps_the_last() {
        let mut cfg = AppConfig::default();
        cfg.select_profile("gaming".into()).unwrap();
        cfg.delete_profile("gaming").unwrap();
        assert_eq!(cfg.active_profile_id, "desktop");
        assert!(cfg.delete_profile("desktop").is_err());
        assert_eq!(cfg.profiles.len(), 1);
    }

    #[test]
    fn reset_returns_a_profile_to_its_own_preset() {
        let mut blank = Profile::blank_preset("profile-1", "Mine");
        blank
            .button_mappings
            .insert("South".into(), ButtonAction::None);
        blank.reset();
        assert!(blank.button_mappings.is_empty());

        let mut copy = Profile::gaming_preset("profile-2", "Copy");
        copy.stick_mappings.clear();
        copy.reset();
        assert_eq!(copy.stick_mappings["LeftStick"], StickAction::Wasd);
        assert_eq!(
            (copy.id.as_str(), copy.name.as_str()),
            ("profile-2", "Copy")
        );
    }
}
