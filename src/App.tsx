import { lazy, Suspense, useEffect, useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { Switch } from "@base-ui/react/switch";
import ControllerBoard from "./ControllerBoard";
import BatteryBadge from "./components/BatteryBadge";
import ConfirmDialog, { type Confirmation } from "./components/ConfirmDialog";
import ProfileMenu from "./components/ProfileMenu";
import TickSlider from "./components/TickSlider";
import { getControlLabel } from "./controllerLayout";
import { buttonActionLabel } from "./keys";
import { getActiveProfile, useStore } from "./store";
import type { ControllerModel, LayoutStyle, Preset } from "./tauri";

const ShortcutModal = lazy(() => import("./components/ShortcutModal"));
const StickKeysModal = lazy(() => import("./components/StickKeysModal"));
const NewProfileModal = lazy(() => import("./components/NewProfileModal"));

const LAYOUT_OPTIONS: Array<{ id: LayoutStyle; label: string }> = [
  { id: "auto", label: "Auto" },
  { id: "rainbow3", label: "Rainbow 3" },
  { id: "xbox", label: "Xbox" },
  { id: "dualsense", label: "DualSense" },
  { id: "dualshock4", label: "DualShock 4" },
  { id: "switchpro", label: "Switch Pro" },
];

const PRESET_LABELS: Record<Preset, string> = {
  blank: "Blank",
  desktop: "Desktop",
  gaming: "Gaming (WASD)",
};

function resolveModel(
  pref: LayoutStyle,
  gamepadName: string | undefined,
  category: string | undefined,
): ControllerModel {
  if (pref !== "auto") return pref;
  const haystack = `${gamepadName ?? ""} ${category ?? ""}`;
  if (/rainbow|mojhon|bigbig/i.test(haystack)) return "rainbow3";
  if (/dualsense|\bps5\b/i.test(haystack)) return "dualsense";
  if (/dualshock|\bps[34]\b|playstation|sony/i.test(haystack)) return "dualshock4";
  if (/switch|nintendo|pro controller|joy-con/i.test(haystack)) return "switchpro";
  if (/xbox|microsoft/i.test(haystack)) return "xbox";
  return "rainbow3";
}

const {
  init,
  refreshStatus,
  updateButton,
  updateStick,
  updatePointerSpeed,
  updateScrollSpeed,
  updateDeadzone,
  updateLayoutStyle,
  toggleEnabled,
  switchProfile,
  addProfile,
  removeProfile,
  resetToDefaults,
  clearMappings,
  openSettings,
  closeWindow,
  closeRecorder,
  closeStickEditor,
  openNewProfile,
  closeNewProfile,
} = useStore.getState();

const countMapped = (mappings: Record<string, { type: string }>) =>
  Object.values(mappings).filter((action) => action.type !== "none").length;

export default function App() {
  const config = useStore((s) => s.config);
  const trusted = useStore((s) => s.trusted);
  const stats = useStore((s) => s.stats);
  const engineError = useStore((s) => s.engineError);
  const error = useStore((s) => s.error);
  const recordingControl = useStore((s) => s.recordingControl);
  const editingStick = useStore((s) => s.editingStick);
  const creatingProfile = useStore((s) => s.creatingProfile);

  useEffect(() => init(), []);

  const activeProfile = getActiveProfile(config);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

  const confirmReset = () =>
    setConfirmation({
      title: `Reset “${activeProfile.name}”?`,
      description: `This replaces its mappings and speeds with the ${PRESET_LABELS[activeProfile.preset]} preset. You can’t undo this.`,
      actionLabel: "Reset",
      onConfirm: () => void resetToDefaults(),
    });
  const confirmClear = () =>
    setConfirmation({
      title: `Clear “${activeProfile.name}”?`,
      description: "This removes every mapping in the profile. You can’t undo this.",
      actionLabel: "Clear",
      onConfirm: () => void clearMappings(),
    });
  const confirmDelete = (id: string) =>
    setConfirmation({
      title: `Delete “${config.profiles.find((p) => p.id === id)?.name}”?`,
      description: "You can’t undo this.",
      actionLabel: "Delete",
      onConfirm: () => void removeProfile(id),
    });

  const controllers = stats?.controllers ?? [];
  const controllerName = controllers[0];
  const isConnected = controllers.length > 0;
  const model = resolveModel(config.layoutStyle, controllerName, stats?.category);
  const mappedCount =
    countMapped(activeProfile.buttonMappings) +
    countMapped(activeProfile.stickMappings);

  const recordingAction = recordingControl
    ? activeProfile.buttonMappings[recordingControl]
    : undefined;
  const initialRecordedKey =
    recordingAction?.type === "key"
      ? { key: recordingAction.key, modifiers: recordingAction.modifiers }
      : null;

  const deadzonePct = Math.round(activeProfile.deadzone * 100);

  return (
    <div className="flex h-full flex-col bg-canvas text-ink">
      <header
        data-tauri-drag-region
        className="flex h-13 shrink-0 items-center justify-between gap-3 border-b border-edge bg-surface/90 pr-4 pl-21 backdrop-blur-md"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex min-w-0 items-center gap-2 rounded-lg border border-white/8 bg-[#14161b] px-2.5 py-1">
            <span
              className={`size-2 shrink-0 rounded-full transition-colors ${
                isConnected
                  ? config.enabled
                    ? "bg-mint"
                    : "bg-[#d9a24b]"
                  : "bg-[#525661]"
              }`}
            />
            <span className="max-w-52.5 truncate text-[12px] font-medium text-[#edf0f5]">
              {isConnected ? controllerName : "No Controller"}
            </span>

            {isConnected && stats && (
              <BatteryBadge
                percent={stats.batteryPercent}
                state={stats.batteryState}
              />
            )}

            {isConnected && stats?.hasMotion && (
              <span className="hidden rounded bg-white/6 px-1.5 py-px text-[10px] font-medium text-[#9aa1b2] sm:inline">
                Gyro
              </span>
            )}
            {isConnected && stats?.hasHaptics && (
              <span className="hidden rounded bg-white/6 px-1.5 py-px text-[10px] font-medium text-[#9aa1b2] md:inline">
                Haptics
              </span>
            )}
            {isConnected && stats?.pollHz ? (
              <span className="hidden font-mono text-[10px] tabular-nums text-[#6d7485] lg:inline">
                {stats.pollHz}Hz
              </span>
            ) : null}
            {!isConnected && (
              <button
                type="button"
                onClick={() => void refreshStatus()}
                className="ml-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-accent transition-colors hover:bg-accent/15"
              >
                Scan
              </button>
            )}
          </div>

          {trusted === false && (
            <button
              type="button"
              onClick={() => void openSettings()}
              className="shrink-0 rounded-[7px] border border-[#f87171]/35 bg-[#f87171]/12 px-2.5 py-1 text-[11px] font-medium text-[#fca5a5] transition-colors hover:bg-[#f87171]/20"
            >
              Grant Accessibility
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <ProfileMenu
            profiles={config.profiles}
            activeProfileId={config.activeProfileId}
            onSelect={(id) => void switchProfile(id)}
            onCreateNew={openNewProfile}
            onDelete={confirmDelete}
            onClearAll={confirmClear}
            onResetPreset={confirmReset}
          />

          <label className="flex h-7 cursor-pointer items-center gap-2 rounded-[7px] border border-white/9 bg-[#14161b] px-2.5 text-[11.5px] font-medium">
            <span
              className={config.enabled ? "text-mint" : "text-[#8b91a0]"}
            >
              {config.enabled ? "Active" : "Paused"}
            </span>
            <Switch.Root
              checked={config.enabled}
              onCheckedChange={() => void toggleEnabled()}
              className="relative h-4 w-7 rounded-full bg-[#333845] transition-colors data-checked:bg-[#2eb85c]"
            >
              <Switch.Thumb className="absolute top-0.5 left-0.5 size-3 rounded-full bg-white shadow transition-transform data-checked:translate-x-3" />
            </Switch.Root>
          </label>

          <Popover.Root>
            <Popover.Trigger
              aria-label="Info & Diagnostics"
              className="studio-btn flex size-7 items-center justify-center rounded-[7px] border border-white/10 text-[12px] text-[#a7b0c2] outline-none hover:border-white/20 hover:text-white focus-visible:border-accent"
            >
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6.25" stroke="currentColor" strokeWidth="1.3" />
                <path d="M8 7.2V11.2" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                <circle cx="8" cy="4.9" r="0.85" fill="currentColor" />
              </svg>
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner
                side="bottom"
                align="end"
                sideOffset={6}
                className="z-50"
              >
                <Popover.Popup className="studio-menu-surface w-75 rounded-[10px] p-3.5 text-[12px] leading-relaxed text-[#cbd5e1] outline-none">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">macontroller</span>
                    <span className="rounded bg-white/6 px-1.5 py-0.5 font-mono text-[10px] text-[#94a3b8]">
                      {mappedCount} mapped
                    </span>
                  </div>

                  <p className="mt-1.5 text-[11.5px] text-[#94a3b8]">
                    Click any button directly on the controller to record a key
                    or shortcut, or use the side pills for mouse, media, and
                    macOS system actions.
                  </p>

                  <div className="mt-3 space-y-1.5 rounded-[7px] bg-black/25 p-2.5 text-[11px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#8b93a5]">Accessibility</span>
                      {trusted ? (
                        <span className="font-medium text-mint">Granted</span>
                      ) : (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void openSettings()}
                            className="font-medium text-accent hover:underline"
                          >
                            Open Settings
                          </button>
                          <button
                            type="button"
                            onClick={() => void refreshStatus()}
                            className="text-[#94a3b8] hover:text-white"
                          >
                            Re-check
                          </button>
                        </div>
                      )}
                    </div>
                    {stats && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className="text-[#8b93a5]">Input Driver</span>
                          <span className="font-mono text-[#e2e8f0]">
                            {stats.backend}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#8b93a5]">Events / Sent</span>
                          <span className="font-mono tabular-nums text-[#cbd5e1]">
                            {stats.events} / {stats.actionsSent}
                          </span>
                        </div>
                        {stats.lastAction && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[#8b93a5]">Last Output</span>
                            <span className="truncate font-mono text-[#8bb6ff]">
                              {getControlLabel(stats.lastAction.control, model)} →{" "}
                              {buttonActionLabel(stats.lastAction.action)}
                            </span>
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  {controllers.length > 1 && (
                    <div className="mt-2 rounded-md bg-white/4 px-2.5 py-1.5 text-[11px] text-[#94a3b8]">
                      {controllers.length} controllers connected:{" "}
                      {controllers.join(", ")}
                    </div>
                  )}

                  <div className="mt-3 flex items-center justify-between border-t border-white/8 pt-2.5">
                    <button
                      type="button"
                      onClick={confirmClear}
                      className="text-[11.5px] text-[#f87171] hover:underline"
                    >
                      Clear Profile
                    </button>
                    <button
                      type="button"
                      onClick={confirmReset}
                      className="text-[11.5px] text-accent hover:underline"
                    >
                      Reset Preset
                    </button>
                  </div>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        </div>
      </header>

      {(engineError || error) && (
        <div className="shrink-0 border-b border-[#f87171]/25 bg-[#f87171]/10 px-4 py-1 text-center text-[11.5px] text-[#fca5a5]">
          {engineError ?? error}
        </div>
      )}

      <main className="studio-grid relative flex min-h-0 flex-1 flex-col items-center justify-between overflow-auto px-4 pt-3.5 pb-2">
        <div className="flex shrink-0 items-center gap-1 rounded-[9px] border border-white/8 bg-[#121419]/85 p-1 shadow-[0_6px_20px_rgba(0,0,0,0.35)] backdrop-blur-md">
          {LAYOUT_OPTIONS.map((item) => {
            const selected = config.layoutStyle === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={selected}
                onClick={() => void updateLayoutStyle(item.id)}
                className={`rounded-md px-3 py-1 text-[11.5px] font-medium tracking-[-0.01em] transition-all ${
                  selected
                    ? "bg-[#262b36] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_1px_2px_rgba(0,0,0,0.4)]"
                    : "text-[#7d8597] hover:text-[#cbd5e1]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-1 items-center justify-center py-1">
          <ControllerBoard model={model} />
        </div>
      </main>

      <footer className="flex h-11.5 shrink-0 items-center justify-between gap-4 border-t border-edge bg-surface/95 px-5">
        <div className="flex items-center gap-5">
          <TickSlider
            label="Pointer"
            value={activeProfile.pointerSpeed}
            min={1}
            max={9}
            unit="x"
            onCommit={(v) => void updatePointerSpeed(v)}
          />
          <div className="h-3.5 w-px bg-white/10" />
          <TickSlider
            label="Scroll"
            value={activeProfile.scrollSpeed}
            min={1}
            max={9}
            unit="x"
            onCommit={(v) => void updateScrollSpeed(v)}
          />
          <div className="h-3.5 w-px bg-white/10" />
          <TickSlider
            label="Deadzone"
            value={deadzonePct}
            min={5}
            max={40}
            unit="%"
            onCommit={(v) => void updateDeadzone(v / 100)}
          />
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden items-center gap-3 text-[10.5px] text-[#7c8496] xl:flex">
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-accent" />
              Key
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-[#9d8cf2]" />
              Mouse
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-[#d9a24b]" />
              Media
            </span>
            <span className="flex items-center gap-1">
              <span className="size-1.5 rounded-full bg-[#48b878]" />
              System
            </span>
          </div>

          <button
            type="button"
            onClick={() => void closeWindow()}
            className="studio-btn h-6.5 rounded-md border border-white/10 px-3 text-[11.5px] font-medium text-[#d8dee9] outline-none hover:border-white/20 hover:text-white focus-visible:border-accent"
          >
            Hide to Menu Bar
          </button>
        </div>
      </footer>

      {confirmation && (
        <ConfirmDialog {...confirmation} onClose={() => setConfirmation(null)} />
      )}

      <Suspense fallback={null}>
        {recordingControl !== null && (
          <ShortcutModal
            controlLabel={getControlLabel(recordingControl, model)}
            initialKey={initialRecordedKey}
            onSave={(key, modifiers) => {
              void updateButton(recordingControl, {
                type: "key",
                key,
                modifiers,
              });
              closeRecorder();
            }}
            onClose={closeRecorder}
          />
        )}

        {editingStick !== null && (
          <StickKeysModal
            stickLabel={
              editingStick === "LeftStick" ? "Left Stick" : "Right Stick"
            }
            initial={activeProfile.stickMappings[editingStick]}
            onSave={(action) => {
              void updateStick(editingStick, action);
              closeStickEditor();
            }}
            onClose={closeStickEditor}
          />
        )}

        {creatingProfile && (
          <NewProfileModal
            onCreate={(name, preset) => void addProfile(name, preset)}
            onClose={closeNewProfile}
          />
        )}
      </Suspense>
    </div>
  );
}
