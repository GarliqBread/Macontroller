import { create } from "zustand";
import {
  accessibilityTrusted,
  clearAllMappings,
  createProfile,
  deleteProfile,
  engineStats,
  getConfig,
  hideWindow,
  isTauriRuntime,
  onEngineError,
  onGamepadEvent,
  onGamepadsChanged,
  openAccessibilitySettings,
  resetProfile,
  selectProfile,
  setButtonMapping,
  setDeadzone,
  setEnabled,
  setLayoutStyle,
  setPointerSpeed,
  setScrollSpeed,
  setStickMapping,
  setUiVisible,
  type AppConfig,
  type ButtonAction,
  type EngineStats,
  type LayoutStyle,
  type Preset,
  type Profile,
  type StickAction,
  type StickId,
} from "./tauri";

const EMPTY_PROFILE: Profile = {
  id: "blank",
  name: "Blank",
  preset: "blank",
  pointerSpeed: 5,
  scrollSpeed: 5,
  deadzone: 0.14,
  buttonMappings: {},
  stickMappings: {},
};

const EMPTY_CONFIG: AppConfig = {
  enabled: true,
  layoutStyle: "auto",
  activeProfileId: EMPTY_PROFILE.id,
  profiles: [EMPTY_PROFILE],
};

export function getActiveProfile(config: AppConfig): Profile {
  return (
    config.profiles.find((p) => p.id === config.activeProfileId) ??
    config.profiles[0]
  );
}

const AXES = new Set([
  "LeftStickX",
  "LeftStickY",
  "RightStickX",
  "RightStickY",
  "LeftTriggerAnalog",
  "RightTriggerAnalog",
]);

export interface LiveInputState {
  buttons: Record<string, boolean>;
  axes: Record<string, number>;
}

const EMPTY_LIVE: LiveInputState = { buttons: {}, axes: {} };

interface MacontrollerState {
  config: AppConfig;
  live: LiveInputState;
  trusted: boolean | null;
  stats: EngineStats | null;
  engineError: string | null;
  error: string | null;

  recordingControl: string | null;
  editingStick: StickId | null;
  creatingProfile: boolean;

  init: () => () => void;
  refreshStatus: () => Promise<void>;
  updateButton: (control: string, action: ButtonAction) => Promise<void>;
  updateStick: (stick: StickId, action: StickAction) => Promise<void>;
  updatePointerSpeed: (speed: number) => Promise<void>;
  updateScrollSpeed: (speed: number) => Promise<void>;
  updateDeadzone: (deadzone: number) => Promise<void>;
  updateLayoutStyle: (style: LayoutStyle) => Promise<void>;
  toggleEnabled: () => Promise<void>;
  switchProfile: (id: string) => Promise<void>;
  addProfile: (name: string, preset: Preset | null) => Promise<void>;
  removeProfile: (id: string) => Promise<void>;
  resetToDefaults: () => Promise<void>;
  clearMappings: () => Promise<void>;
  openSettings: () => Promise<void>;
  closeWindow: () => Promise<void>;

  openRecorder: (control: string) => void;
  closeRecorder: () => void;
  openStickEditor: (stick: StickId) => void;
  closeStickEditor: () => void;
  openNewProfile: () => void;
  closeNewProfile: () => void;
}

function patchActiveProfile(
  config: AppConfig,
  fn: (p: Profile) => Profile,
): AppConfig {
  return {
    ...config,
    profiles: config.profiles.map((p) =>
      p.id === config.activeProfileId ? fn(p) : p,
    ),
  };
}

export const useStore = create<MacontrollerState>((set, get) => {
  const attempt = async (action: () => Promise<void>) => {
    if (!isTauriRuntime()) return;
    try {
      await action();
    } catch (e) {
      set({ error: String(e) });
    }
  };

  const sync = (change: () => Promise<AppConfig>) =>
    attempt(async () => {
      try {
        set({ config: await change(), error: null, engineError: null });
      } catch (e) {
        set({ config: await getConfig() });
        throw e;
      }
    });

  return {
    config: EMPTY_CONFIG,
    live: EMPTY_LIVE,
    trusted: null,
    stats: null,
    engineError: null,
    error: null,
    recordingControl: null,
    editingStick: null,
    creatingProfile: false,

    init: () => {
      if (!isTauriRuntime()) {
        set({ trusted: true });
        return () => {};
      }

      const { refreshStatus } = get();
      const subscriptions = [
        onGamepadEvent(({ control, value }) =>
          set(({ live }) => ({
            live: AXES.has(control)
              ? { ...live, axes: { ...live.axes, [control]: value } }
              : { ...live, buttons: { ...live.buttons, [control]: value > 0 } },
          })),
        ),
        onGamepadsChanged(() => {
          set({ live: EMPTY_LIVE });
          void refreshStatus();
        }),
        onEngineError((message) => set({ engineError: message || null })),
      ];

      const reportVisibility = () => {
        set({ live: EMPTY_LIVE });
        void attempt(() => setUiVisible(!document.hidden));
      };
      document.addEventListener("visibilitychange", reportVisibility);

      void attempt(async () => {
        await Promise.all(subscriptions);
        set({ config: await getConfig() });
        reportVisibility();
        await refreshStatus();
      });

      const timer = window.setInterval(() => {
        if (!document.hidden) void refreshStatus();
      }, 1500);

      return () => {
        window.clearInterval(timer);
        document.removeEventListener("visibilitychange", reportVisibility);
        for (const subscription of subscriptions) {
          subscription.then(
            (unlisten) => unlisten(),
            () => {},
          );
        }
      };
    },

    refreshStatus: () =>
      attempt(async () => {
        const [trusted, stats] = await Promise.all([
          accessibilityTrusted(),
          engineStats(),
        ]);
        const justGranted = trusted && !get().trusted;
        set({
          trusted,
          stats,
          engineError: justGranted ? null : get().engineError,
        });
      }),

    updateButton: (control, action) => {
      set((s) => ({
        config: patchActiveProfile(s.config, (p) => ({
          ...p,
          buttonMappings: { ...p.buttonMappings, [control]: action },
        })),
      }));
      return sync(() => setButtonMapping(control, action));
    },

    updateStick: (stick, action) => {
      set((s) => ({
        config: patchActiveProfile(s.config, (p) => ({
          ...p,
          stickMappings: { ...p.stickMappings, [stick]: action },
        })),
      }));
      return sync(() => setStickMapping(stick, action));
    },

    updatePointerSpeed: (speed) => {
      set((s) => ({
        config: patchActiveProfile(s.config, (p) => ({ ...p, pointerSpeed: speed })),
      }));
      return sync(() => setPointerSpeed(speed));
    },

    updateScrollSpeed: (speed) => {
      set((s) => ({
        config: patchActiveProfile(s.config, (p) => ({ ...p, scrollSpeed: speed })),
      }));
      return sync(() => setScrollSpeed(speed));
    },

    updateDeadzone: (deadzone) => {
      set((s) => ({
        config: patchActiveProfile(s.config, (p) => ({ ...p, deadzone })),
      }));
      return sync(() => setDeadzone(deadzone));
    },

    updateLayoutStyle: (style) => {
      set((s) => ({ config: { ...s.config, layoutStyle: style } }));
      return sync(() => setLayoutStyle(style));
    },

    toggleEnabled: () => {
      const next = !get().config.enabled;
      set((s) => ({ config: { ...s.config, enabled: next } }));
      return sync(() => setEnabled(next));
    },

    switchProfile: (id) => {
      set((s) => ({ config: { ...s.config, activeProfileId: id } }));
      return sync(() => selectProfile(id));
    },

    addProfile: async (name, preset) => {
      await sync(() => createProfile(name, preset));
      set({ creatingProfile: false });
    },

    removeProfile: (id) => sync(() => deleteProfile(id)),
    resetToDefaults: () => sync(resetProfile),
    clearMappings: () => sync(clearAllMappings),

    openSettings: () => attempt(openAccessibilitySettings),
    closeWindow: () => attempt(hideWindow),

    openRecorder: (control) => set({ recordingControl: control }),
    closeRecorder: () => set({ recordingControl: null }),
    openStickEditor: (stick) => set({ editingStick: stick }),
    closeStickEditor: () => set({ editingStick: null }),
    openNewProfile: () => set({ creatingProfile: true }),
    closeNewProfile: () => set({ creatingProfile: false }),
  };
});
