import type {
  ButtonAction,
  MediaKind,
  MouseBtn,
  StickAction,
  SystemKind,
} from "./tauri";

const SPECIAL: Record<string, string> = {
  Enter: "enter",
  Escape: "escape",
  Backspace: "backspace",
  Delete: "delete",
  Tab: "tab",
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  Home: "home",
  End: "end",
  PageUp: "pageup",
  PageDown: "pagedown",
  CapsLock: "capslock",
};

const PUNCTUATION: Record<string, string> = {
  Minus: "-",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backquote: "`",
};

const MODIFIERS = [
  { name: "control", flag: "ctrlKey", symbol: "⌃" },
  { name: "alt", flag: "altKey", symbol: "⌥" },
  { name: "shift", flag: "shiftKey", symbol: "⇧" },
  { name: "meta", flag: "metaKey", symbol: "⌘" },
] as const;

const MODIFIER_KEYS = new Set(["Shift", "Control", "Alt", "Meta"]);

export const isModifierKey = (e: KeyboardEvent) => MODIFIER_KEYS.has(e.key);

export const heldModifiers = (e: KeyboardEvent): string[] =>
  MODIFIERS.filter((m) => e[m.flag]).map((m) => m.name);

export const formatModifiers = (modifiers: string[]): string =>
  MODIFIERS.filter((m) => modifiers.includes(m.name))
    .map((m) => m.symbol)
    .join("");

export function keyEventToBinding(
  e: KeyboardEvent,
): { key: string; modifiers: string[] } | null {
  if (isModifierKey(e)) {
    return null;
  }

  let key: string | null = null;
  if (e.code.startsWith("Key") && e.code.length === 4) {
    key = e.code.slice(3).toLowerCase();
  } else if (e.code.startsWith("Digit") && e.code.length === 6) {
    key = e.code.slice(5);
  } else if (e.key === " " || e.code === "Space") {
    key = "space";
  } else if (SPECIAL[e.key]) {
    key = SPECIAL[e.key];
  } else if (/^F([1-9]|1[0-9]|20)$/.test(e.key)) {
    key = e.key.toLowerCase();
  } else if (PUNCTUATION[e.code]) {
    key = PUNCTUATION[e.code];
  } else if (/^[0-9=/.-]$/.test(e.key)) {
    key = e.key;
  }

  if (!key) return null;

  return { key, modifiers: heldModifiers(e) };
}

export function keyEventToSingleKey(e: KeyboardEvent): string | null {
  if (isModifierKey(e)) return e.key.toLowerCase();
  return keyEventToBinding(e)?.key ?? null;
}

const KEY_LABELS: Record<string, string> = {
  enter: "↩",
  escape: "⎋",
  backspace: "⌫",
  delete: "⌦",
  tab: "⇥",
  space: "Space",
  up: "↑",
  down: "↓",
  left: "←",
  right: "→",
  home: "Home",
  end: "End",
  pageup: "PgUp",
  pagedown: "PgDn",
  shift: "⇧",
  control: "⌃",
  alt: "⌥",
  meta: "⌘",
  capslock: "⇪",
};

export function keyNameToLabel(name: string): string {
  return KEY_LABELS[name] ?? name.toUpperCase();
}

export function formatKeyShortcut(key: string, modifiers: string[] = []): string {
  return `${formatModifiers(modifiers)}${keyNameToLabel(key)}`;
}

export const MOUSE_LABELS: Record<MouseBtn, string> = {
  primary: "Primary Click",
  secondary: "Secondary Click",
  middle: "Middle Click",
  doubleClick: "Double Click",
};

export const MEDIA_LABELS: Record<MediaKind, string> = {
  playPause: "Play/Pause",
  skipForward: "Skip Forward",
  skipBack: "Skip Back",
  volumeUp: "Volume Up",
  volumeDown: "Volume Down",
  mute: "Mute",
  brightnessUp: "Brightness Up",
  brightnessDown: "Brightness Down",
};

export const SYSTEM_LABELS: Record<SystemKind, string> = {
  missionControl: "Mission Control",
  appExpose: "App Exposé",
  showDesktop: "Show Desktop",
  launchpad: "Launchpad",
  nextDesktop: "Next Desktop",
  prevDesktop: "Previous Desktop",
  lookUp: "Look Up",
};

export function buttonActionLabel(action: ButtonAction | undefined): string {
  if (!action || action.type === "none") return "Unassigned";
  switch (action.type) {
    case "key":
      return formatKeyShortcut(action.key, action.modifiers);
    case "mouseClick":
      return MOUSE_LABELS[action.button];
    case "media":
      return MEDIA_LABELS[action.kind];
    case "system":
      return SYSTEM_LABELS[action.kind];
  }
}

export function stickActionLabel(action: StickAction | undefined): string {
  if (!action || action.type === "none") return "Unassigned";
  switch (action.type) {
    case "movePointer":
      return "Move Pointer";
    case "scroll":
      return "Scroll";
    case "wasd":
      return "WASD Keys";
    case "arrows":
      return "Arrow Keys";
    case "customKeys": {
      const parts = [action.up, action.left, action.down, action.right]
        .filter(Boolean)
        .map((k) => keyNameToLabel(k!));
      return parts.length > 0 ? parts.join(" ") : "Custom Keys…";
    }
  }
}
