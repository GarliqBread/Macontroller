import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";

export interface InputEventPayload {
  control: string;
  value: number;
}

export type StickId = "LeftStick" | "RightStick";

export type MouseBtn = "primary" | "secondary" | "middle" | "doubleClick";

export type MediaKind =
  | "playPause"
  | "skipForward"
  | "skipBack"
  | "volumeUp"
  | "volumeDown"
  | "mute"
  | "brightnessUp"
  | "brightnessDown";

export type SystemKind =
  | "missionControl"
  | "appExpose"
  | "showDesktop"
  | "launchpad"
  | "nextDesktop"
  | "prevDesktop"
  | "lookUp";

export type ButtonAction =
  | { type: "none" }
  | { type: "key"; key: string; modifiers: string[] }
  | { type: "mouseClick"; button: MouseBtn }
  | { type: "media"; kind: MediaKind }
  | { type: "system"; kind: SystemKind };

export type StickAction =
  | { type: "none" }
  | { type: "movePointer" }
  | { type: "scroll" }
  | { type: "wasd" }
  | { type: "arrows" }
  | {
      type: "customKeys";
      up: string | null;
      down: string | null;
      left: string | null;
      right: string | null;
    };

export type ControllerModel =
  | "rainbow3"
  | "xbox"
  | "dualsense"
  | "dualshock4"
  | "switchpro";

export type LayoutStyle = "auto" | ControllerModel;

export type Preset = "blank" | "desktop" | "gaming";

export interface Profile {
  id: string;
  name: string;
  preset: Preset;
  pointerSpeed: number;
  scrollSpeed: number;
  deadzone: number;
  buttonMappings: Record<string, ButtonAction>;
  stickMappings: Record<string, StickAction>;
}

export interface AppConfig {
  enabled: boolean;
  layoutStyle: LayoutStyle;
  activeProfileId: string;
  profiles: Profile[];
}

export interface EngineStats {
  controllers: string[];
  category: string;
  backend: string;
  batteryPercent: number | null;
  batteryState: "discharging" | "charging" | "full" | "wired" | "unknown";
  hasMotion: boolean;
  hasHaptics: boolean;
  pollHz: number;
  events: number;
  actionsSent: number;
  lastAction: { control: string; action: ButtonAction } | null;
}

export const isTauriRuntime = (): boolean =>
  typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;

export const getConfig = () => invoke<AppConfig>("get_config");

export const setButtonMapping = (control: string, action: ButtonAction) =>
  invoke<AppConfig>("set_button_mapping", { control, action });

export const setStickMapping = (stick: StickId, action: StickAction) =>
  invoke<AppConfig>("set_stick_mapping", { stick, action });

export const setPointerSpeed = (speed: number) =>
  invoke<AppConfig>("set_pointer_speed", { speed });

export const setScrollSpeed = (speed: number) =>
  invoke<AppConfig>("set_scroll_speed", { speed });

export const setDeadzone = (deadzone: number) =>
  invoke<AppConfig>("set_deadzone", { deadzone });

export const setLayoutStyle = (style: LayoutStyle) =>
  invoke<AppConfig>("set_layout_style", { style });

export const setEnabled = (enabled: boolean) =>
  invoke<AppConfig>("set_enabled", { enabled });

export const selectProfile = (id: string) =>
  invoke<AppConfig>("select_profile", { id });

export const createProfile = (name: string, preset: Preset | null) =>
  invoke<AppConfig>("create_profile", { name, preset });

export const deleteProfile = (id: string) =>
  invoke<AppConfig>("delete_profile", { id });

export const resetProfile = () => invoke<AppConfig>("reset_profile");
export const clearAllMappings = () => invoke<AppConfig>("clear_all_mappings");

export const engineStats = () => invoke<EngineStats>("engine_stats");
export const accessibilityTrusted = () =>
  invoke<boolean>("accessibility_trusted");
export const openAccessibilitySettings = () =>
  invoke<void>("open_accessibility_settings");

export const setUiVisible = (visible: boolean) =>
  invoke<void>("set_ui_visible", { visible });

export const hideWindow = () => getCurrentWindow().hide();

export const onGamepadEvent = (
  cb: (ev: InputEventPayload) => void,
): Promise<UnlistenFn> =>
  listen<InputEventPayload>("gamepad-event", (e) => cb(e.payload));

export const onGamepadsChanged = (cb: () => void): Promise<UnlistenFn> =>
  listen("gamepads-changed", () => cb());

export const onEngineError = (cb: (msg: string) => void): Promise<UnlistenFn> =>
  listen<string>("engine-error", (e) => cb(e.payload));
