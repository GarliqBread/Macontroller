mod config;
mod engine;
mod gc;
mod keys;
mod output;

use std::path::PathBuf;
use std::sync::{Mutex, MutexGuard};
use std::time::{SystemTime, UNIX_EPOCH};

use tauri::{
    menu::{MenuBuilder, MenuItemBuilder},
    tray::TrayIconBuilder,
    ActivationPolicy, Manager, RunEvent, State, WindowEvent,
};

use config::{
    load_config, save_config, AppConfig, ButtonAction, LayoutStyle, Preset, Profile, StickAction,
};
use engine::{EngineHandle, EngineStats};

#[link(name = "ApplicationServices", kind = "framework")]
extern "C" {
    fn AXIsProcessTrusted() -> bool;
}

fn is_accessibility_trusted() -> bool {
    unsafe { AXIsProcessTrusted() }
}

struct AppState {
    config: Mutex<AppConfig>,
    engine: EngineHandle,
    store_path: PathBuf,
}

impl AppState {
    fn config(&self) -> MutexGuard<'_, AppConfig> {
        self.config.lock().unwrap_or_else(|e| e.into_inner())
    }

    fn update(
        &self,
        change: impl FnOnce(&mut AppConfig) -> Result<(), String>,
    ) -> Result<AppConfig, String> {
        let mut config = self.config();
        change(&mut config)?;
        self.engine
            .configure(config.enabled, config.active_profile().clone())?;
        save_config(&self.store_path, &config)?;
        Ok(config.clone())
    }

    fn update_profile(&self, change: impl FnOnce(&mut Profile)) -> Result<AppConfig, String> {
        self.update(|config| {
            change(config.active_profile_mut());
            Ok(())
        })
    }
}

fn require_supported_key(key: &str) -> Result<(), String> {
    keys::parse_key(key)
        .map(|_| ())
        .ok_or_else(|| format!("Unsupported key: {key}"))
}

#[tauri::command]
fn get_config(state: State<AppState>) -> AppConfig {
    state.config().clone()
}

#[tauri::command]
fn set_button_mapping(
    state: State<AppState>,
    control: String,
    action: ButtonAction,
) -> Result<AppConfig, String> {
    if let ButtonAction::Key { key, .. } = &action {
        require_supported_key(key)?;
    }
    state.update_profile(|p| {
        p.button_mappings.insert(control, action);
    })
}

#[tauri::command]
fn set_stick_mapping(
    state: State<AppState>,
    stick: String,
    action: StickAction,
) -> Result<AppConfig, String> {
    if let StickAction::CustomKeys {
        up,
        down,
        left,
        right,
    } = &action
    {
        for key in [up, down, left, right].into_iter().flatten() {
            require_supported_key(key)?;
        }
    }
    state.update_profile(|p| {
        p.stick_mappings.insert(stick, action);
    })
}

#[tauri::command]
fn set_pointer_speed(state: State<AppState>, speed: f32) -> Result<AppConfig, String> {
    state.update_profile(|p| p.pointer_speed = speed.clamp(1.0, 9.0))
}

#[tauri::command]
fn set_scroll_speed(state: State<AppState>, speed: f32) -> Result<AppConfig, String> {
    state.update_profile(|p| p.scroll_speed = speed.clamp(1.0, 9.0))
}

#[tauri::command]
fn set_deadzone(state: State<AppState>, deadzone: f32) -> Result<AppConfig, String> {
    state.update_profile(|p| p.deadzone = deadzone.clamp(0.05, 0.40))
}

#[tauri::command]
fn set_layout_style(state: State<AppState>, style: LayoutStyle) -> Result<AppConfig, String> {
    state.update(|config| {
        config.layout_style = style;
        Ok(())
    })
}

#[tauri::command]
fn set_enabled(state: State<AppState>, enabled: bool) -> Result<AppConfig, String> {
    state.update(|config| {
        config.enabled = enabled;
        Ok(())
    })
}

#[tauri::command]
fn select_profile(state: State<AppState>, id: String) -> Result<AppConfig, String> {
    state.update(|config| config.select_profile(id))
}

#[tauri::command]
fn create_profile(
    state: State<AppState>,
    name: String,
    preset: Option<Preset>,
) -> Result<AppConfig, String> {
    let name = match name.trim() {
        "" => "Custom Profile".to_string(),
        trimmed => trimmed.to_string(),
    };
    let timestamp = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_millis());
    let id = format!("profile-{timestamp}");

    state.update(|config| {
        let profile = match preset {
            Some(preset) => Profile::from_preset(preset, id.clone(), name),
            None => Profile {
                id: id.clone(),
                name,
                ..config.active_profile().clone()
            },
        };
        config.profiles.push(profile);
        config.active_profile_id = id;
        Ok(())
    })
}

#[tauri::command]
fn delete_profile(state: State<AppState>, id: String) -> Result<AppConfig, String> {
    state.update(|config| config.delete_profile(&id))
}

#[tauri::command]
fn reset_profile(state: State<AppState>) -> Result<AppConfig, String> {
    state.update_profile(Profile::reset)
}

#[tauri::command]
fn clear_all_mappings(state: State<AppState>) -> Result<AppConfig, String> {
    state.update_profile(|p| {
        p.button_mappings.clear();
        p.stick_mappings.clear();
    })
}

#[tauri::command]
fn accessibility_trusted() -> bool {
    is_accessibility_trusted()
}

#[tauri::command]
fn open_accessibility_settings() {
    let _ = std::process::Command::new("open")
        .arg("x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility")
        .spawn();
}

#[tauri::command]
fn engine_stats(state: State<AppState>) -> Result<EngineStats, String> {
    state.engine.stats()
}

#[tauri::command]
fn set_ui_visible(state: State<AppState>, visible: bool) -> Result<(), String> {
    state.engine.set_ui_visible(visible)
}

fn show_main_window(app: &tauri::AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.show();
        let _ = window.set_focus();
    }
}

pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            app.set_activation_policy(ActivationPolicy::Accessory);
            gc::init();
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let store_path = data_dir.join("config.json");
            let config = load_config(&store_path);
            let engine = EngineHandle::start(
                app.handle().clone(),
                config.enabled,
                config.active_profile().clone(),
            );

            app.manage(AppState {
                config: Mutex::new(config),
                engine,
                store_path,
            });

            let open_item = MenuItemBuilder::with_id("open", "Open macontroller").build(app)?;
            let quit_item = MenuItemBuilder::with_id("quit", "Quit macontroller").build(app)?;
            let menu = MenuBuilder::new(app)
                .items(&[&open_item, &quit_item])
                .build()?;

            let icon = app
                .default_window_icon()
                .ok_or("missing default window icon")?
                .clone();

            TrayIconBuilder::with_id("main-tray")
                .icon(icon)
                .tooltip("macontroller")
                .menu(&menu)
                .show_menu_on_left_click(true)
                .on_menu_event(move |app, event| match event.id().as_ref() {
                    "open" => show_main_window(app),
                    "quit" => app.exit(0),
                    _ => {}
                })
                .build(app)?;
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                api.prevent_close();
                let _ = window.hide();
            }
        })
        .invoke_handler(tauri::generate_handler![
            get_config,
            set_button_mapping,
            set_stick_mapping,
            set_pointer_speed,
            set_scroll_speed,
            set_deadzone,
            set_layout_style,
            set_enabled,
            select_profile,
            create_profile,
            delete_profile,
            reset_profile,
            clear_all_mappings,
            accessibility_trusted,
            open_accessibility_settings,
            engine_stats,
            set_ui_visible,
        ])
        .build(tauri::generate_context!())
        .expect("error while building macontroller")
        .run(|app, event| match event {
            RunEvent::Reopen { .. } => show_main_window(app),
            RunEvent::Exit => app.state::<AppState>().engine.shutdown(),
            _ => {}
        });
}
