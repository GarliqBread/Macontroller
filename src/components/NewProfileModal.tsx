import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import type { Preset } from "../tauri";

interface NewProfileModalProps {
  onCreate: (name: string, preset: Preset | null) => void;
  onClose: () => void;
}

const TEMPLATES: Array<{ preset: Preset | null; label: string; desc: string }> = [
  { preset: "blank", label: "Blank", desc: "Start empty and map only the keys you need" },
  { preset: "gaming", label: "Gaming (WASD)", desc: "Left stick WASD, Space, Shift, Esc, clicks" },
  { preset: "desktop", label: "Desktop", desc: "Pointer, scroll, volume, playback, macOS" },
  { preset: null, label: "Copy Current", desc: "Duplicate your currently active profile" },
];

export default function NewProfileModal({
  onCreate,
  onClose,
}: NewProfileModalProps) {
  const [name, setName] = useState("");
  const [preset, setPreset] = useState<Preset | null>("blank");

  const submit = () => {
    onCreate(name.trim() || "Custom Profile", preset);
  };

  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Popup className="studio-menu-surface fixed top-1/2 left-1/2 z-50 w-87.5 -translate-x-1/2 -translate-y-1/2 rounded-[10px] p-4 text-[#f2f2f7] outline-none">
          <Dialog.Title className="text-[13px] font-semibold text-white">
            New Profile
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-[12px] text-[#a6a6ad]">
            Create a separate keymap for a game or app workflow.
          </Dialog.Description>

          <form
            className="mt-3 space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              submit();
            }}
          >
            <div>
              <label htmlFor="profile-name" className="mb-1 block text-[11px] text-[#a6a6ad]">
                Profile Name
              </label>
              <input
                id="profile-name"
                autoFocus
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Hollow Knight, Browser, Figma…"
                className="h-7 w-full rounded-[5px] border border-white/15 bg-black/35 px-2.5 text-[12px] text-white placeholder-[#7a7a82] outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
              />
            </div>

            <div>
              <div className="mb-1 text-[11px] text-[#a6a6ad]">Start from</div>
              <div className="space-y-1.5">
                {TEMPLATES.map((t) => {
                  const active = preset === t.preset;
                  return (
                    <button
                      key={t.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setPreset(t.preset)}
                      className={`flex w-full items-center justify-between rounded-md border px-2.5 py-1.5 text-left transition-colors ${
                        active
                          ? "border-accent bg-accent/18"
                          : "border-white/10 bg-white/3 hover:bg-white/7"
                      }`}
                    >
                      <div>
                        <div className="text-[12px] font-medium text-white">
                          {t.label}
                        </div>
                        <div className="text-[10.5px] text-[#9a9aa2]">
                          {t.desc}
                        </div>
                      </div>
                      <span
                        className={`size-3.5 shrink-0 rounded-full border ${
                          active
                            ? "border-accent bg-accent shadow-[inset_0_0_0_2.5px_#23252c]"
                            : "border-white/25"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="studio-btn h-6.25 rounded-md border border-white/10 px-3 text-[12px] text-[#e8ecf4]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="studio-primary-btn h-6.25 rounded-md px-3.5 text-[12px] font-medium text-white"
              >
                Create
              </button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
