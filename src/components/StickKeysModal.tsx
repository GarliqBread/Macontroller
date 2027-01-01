import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { keyEventToSingleKey, keyNameToLabel } from "../keys";
import type { StickAction } from "../tauri";

type Dir = "up" | "down" | "left" | "right";

interface StickKeysModalProps {
  stickLabel: string;
  initial: StickAction | undefined;
  onSave: (action: StickAction) => void;
  onClose: () => void;
}

type Keys = Record<Dir, string | null>;

const WASD: Keys = { up: "w", left: "a", down: "s", right: "d" };
const ARROWS: Keys = { up: "up", left: "left", down: "down", right: "right" };

function initialKeys(action: StickAction | undefined): Keys {
  if (action?.type === "customKeys") {
    const { up, down, left, right } = action;
    return { up, down, left, right };
  }
  return action?.type === "arrows" ? ARROWS : WASD;
}

export default function StickKeysModal({
  stickLabel,
  initial,
  onSave,
  onClose,
}: StickKeysModalProps) {
  const [keys, setKeys] = useState(() => initialKeys(initial));
  const [activeDir, setActiveDir] = useState<Dir | null>(null);

  useEffect(() => {
    if (!activeDir) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === "Escape") {
        setActiveDir(null);
        return;
      }
      const k = keyEventToSingleKey(e);
      if (k) {
        setKeys((prev) => ({ ...prev, [activeDir]: k }));
        setActiveDir(null);
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [activeDir]);

  const slotBtn = (dir: Dir, caption: string) => {
    const isListening = activeDir === dir;
    const val = keys[dir];
    return (
      <button
        type="button"
        onClick={() => setActiveDir(isListening ? null : dir)}
        className={`flex h-10.5 w-21.5 flex-col items-center justify-center rounded-md border text-[12px] transition-colors ${
          isListening
            ? "border-accent bg-accent/22 text-white"
            : "border-white/12 bg-[#23262e] text-[#e8ecf4] hover:bg-[#2c303a]"
        }`}
      >
        <span className="text-[10px] text-[#8f96a6]">{caption}</span>
        <span className="font-mono font-medium">
          {isListening ? "Press key…" : val ? keyNameToLabel(val) : "—"}
        </span>
      </button>
    );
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
        <Dialog.Popup className="studio-menu-surface fixed top-1/2 left-1/2 z-50 w-82.5 -translate-x-1/2 -translate-y-1/2 rounded-[10px] p-4 text-[#f2f2f7] outline-none">
          <Dialog.Title className="text-[13px] font-semibold text-white">
            Custom Keys — {stickLabel}
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-[12px] text-[#a6a6ad]">
            Click a direction and press any keyboard key.
          </Dialog.Description>

          <div className="mt-4 flex flex-col items-center gap-2">
            {slotBtn("up", "Up")}
            <div className="flex gap-2">
              {slotBtn("left", "Left")}
              {slotBtn("down", "Down")}
              {slotBtn("right", "Right")}
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between">
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={() => setKeys(WASD)}
                className="rounded px-2 py-0.5 text-[11px] text-[#8bb6ff] hover:bg-white/10"
              >
                WASD
              </button>
              <button
                type="button"
                onClick={() => setKeys(ARROWS)}
                className="rounded px-2 py-0.5 text-[11px] text-[#8bb6ff] hover:bg-white/10"
              >
                Arrows
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="studio-btn h-6.25 rounded-md border border-white/10 px-3 text-[12px] text-[#e8ecf4]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onSave({ type: "customKeys", ...keys })}
                className="studio-primary-btn h-6.25 rounded-md px-3 text-[12px] font-medium text-white"
              >
                Save
              </button>
            </div>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
