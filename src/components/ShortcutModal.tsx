import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  formatKeyShortcut,
  formatModifiers,
  heldModifiers,
  isModifierKey,
  keyEventToBinding,
} from "../keys";

interface ShortcutModalProps {
  controlLabel: string;
  initialKey?: { key: string; modifiers: string[] } | null;
  onSave: (key: string, modifiers: string[]) => void;
  onClose: () => void;
}

const QUICK_KEYS: Array<{ label: string; key: string }> = [
  { label: "Space", key: "space" },
  { label: "↩ Enter", key: "enter" },
  { label: "⇥ Tab", key: "tab" },
  { label: "⎋ Esc", key: "escape" },
  { label: "⇧ Shift", key: "shift" },
  { label: "⌃ Ctrl", key: "control" },
  { label: "⌥ Option", key: "alt" },
  { label: "⌘ Cmd", key: "meta" },
];

export default function ShortcutModal({
  controlLabel,
  initialKey,
  onSave,
  onClose,
}: ShortcutModalProps) {
  const [captured, setCaptured] = useState<{
    key: string;
    modifiers: string[];
  } | null>(initialKey ?? null);
  const [heldMods, setHeldMods] = useState<string[]>([]);
  const [unsupported, setUnsupported] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();

      if (e.key === "Escape" && heldModifiers(e).length === 0) {
        onClose();
        return;
      }

      setHeldMods(heldModifiers(e));

      const binding = keyEventToBinding(e);
      if (binding) {
        setCaptured(binding);
        onSave(binding.key, binding.modifiers);
      }
      setUnsupported(!binding && !isModifierKey(e));
    };

    const onKeyUp = (e: KeyboardEvent) => setHeldMods(heldModifiers(e));

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
    };
  }, [onSave, onClose]);

  const modPreview = formatModifiers(heldMods);

  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px]" />
        <Dialog.Popup className="studio-menu-surface fixed top-1/2 left-1/2 z-50 w-85 -translate-x-1/2 -translate-y-1/2 rounded-[10px] p-4 text-[#f2f2f7] outline-none">
          <Dialog.Title className="text-[13px] font-semibold text-white">
            Assign Key to {controlLabel}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-[12px] text-[#a6a6ad]">
            Press any keyboard key or shortcut combination (e.g.{" "}
            <span className="text-[#e5e5e7]">Z</span>,{" "}
            <span className="text-[#e5e5e7]">Space</span>,{" "}
            <span className="text-[#e5e5e7]">⌘C</span>).
          </Dialog.Description>

          <div className="mt-3 flex h-13.5 items-center justify-center rounded-[7px] border border-accent/65 bg-accent/12">
            {modPreview ? (
              <span className="font-mono text-[20px] font-medium tracking-widest text-white">
                {modPreview}…
              </span>
            ) : captured ? (
              <span className="font-mono text-[18px] font-medium text-white">
                {formatKeyShortcut(captured.key, captured.modifiers)}
              </span>
            ) : (
              <span className="flex items-center gap-2 text-[12px] text-[#9ec0f9]">
                <span className="size-2 animate-pulse rounded-full bg-accent" />
                Listening for key press…
              </span>
            )}
          </div>

          {unsupported && (
            <p role="alert" className="mt-2 text-[11.5px] text-[#fca5a5]">
              That key isn’t supported. Try another one.
            </p>
          )}

          <div className="mt-3">
            <div className="mb-1.5 text-[11px] text-[#8e8e95]">
              Or pick a standalone key:
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {QUICK_KEYS.map((q) => (
                <button
                  key={q.key}
                  type="button"
                  onClick={() => onSave(q.key, [])}
                  className="studio-btn h-6 rounded-[5px] border border-white/10 text-[11px] text-[#e8ecf4]"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="studio-btn h-6.25 rounded-md border border-white/10 px-3 text-[12px] text-[#e8ecf4]"
            >
              Cancel
            </button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
