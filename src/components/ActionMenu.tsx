import type { ReactNode } from "react";
import { Menu } from "@base-ui/react/menu";
import {
  buttonActionLabel,
  MEDIA_LABELS,
  MOUSE_LABELS,
  stickActionLabel,
  SYSTEM_LABELS,
} from "../keys";
import type {
  ButtonAction,
  MediaKind,
  MouseBtn,
  StickAction,
  SystemKind,
} from "../tauri";

const KEY_DOT = "bg-accent";
const MOUSE_DOT = "bg-[#9d8cf2]";
const MEDIA_DOT = "bg-[#d9a24b]";
const SYSTEM_DOT = "bg-[#48b878]";
const NONE_DOT = "bg-[#4b5160]";

const BUTTON_DOTS: Record<ButtonAction["type"], string> = {
  none: NONE_DOT,
  key: KEY_DOT,
  mouseClick: MOUSE_DOT,
  media: MEDIA_DOT,
  system: SYSTEM_DOT,
};

const STICK_DOTS: Record<StickAction["type"], string> = {
  none: NONE_DOT,
  movePointer: MOUSE_DOT,
  scroll: MOUSE_DOT,
  wasd: KEY_DOT,
  arrows: KEY_DOT,
  customKeys: KEY_DOT,
};

const MOUSE_BUTTONS = Object.keys(MOUSE_LABELS) as MouseBtn[];
const PLAYBACK: MediaKind[] = ["playPause", "skipForward", "skipBack"];
const SOUND_AND_DISPLAY: MediaKind[] = [
  "volumeUp",
  "volumeDown",
  "mute",
  "brightnessUp",
  "brightnessDown",
];
const SYSTEM_ACTIONS = Object.keys(SYSTEM_LABELS) as SystemKind[];

const ITEM_CLS =
  "flex cursor-default select-none items-center gap-1.5 rounded-[5px] px-2 py-1 text-xs/4 text-[#e8ecf4] outline-none data-highlighted:bg-accent/22 data-highlighted:text-white";
const SUB_TRIGGER_CLS = `${ITEM_CLS} data-popup-open:bg-accent/22 data-popup-open:text-white`;
const POPUP_CLS =
  "studio-menu-surface z-50 min-w-48 rounded-[9px] p-1.5 outline-none";

function CheckMark({ visible }: { visible: boolean }) {
  return (
    <span className="inline-flex w-3.5 shrink-0 items-center justify-center text-[11px] font-semibold">
      {visible ? "✓" : ""}
    </span>
  );
}

const Dot = ({ color }: { color: string }) => (
  <span className={`size-1.5 shrink-0 rounded-full ${color}`} />
);

const Separator = () => (
  <Menu.Separator className="mx-1.5 my-1 h-px bg-white/8" />
);

interface OptionProps {
  label: string;
  checked: boolean;
  dot?: string;
  className?: string;
  onClick: () => void;
}

function Option({ label, checked, dot, className, onClick }: OptionProps) {
  return (
    <Menu.Item className={ITEM_CLS} onClick={onClick}>
      <CheckMark visible={checked} />
      {dot && <Dot color={dot} />}
      <span className={className}>{label}</span>
    </Menu.Item>
  );
}

interface ActionSubmenuProps<T extends string> {
  label: string;
  dot: string;
  options: T[];
  labels: Record<T, string>;
  selected: string | undefined;
  onSelect: (option: T) => void;
}

function ActionSubmenu<T extends string>({
  label,
  dot,
  options,
  labels,
  selected,
  onSelect,
}: ActionSubmenuProps<T>) {
  return (
    <Menu.SubmenuRoot>
      <Menu.SubmenuTrigger className={SUB_TRIGGER_CLS}>
        <CheckMark visible={options.some((option) => option === selected)} />
        <Dot color={dot} />
        <span>{label}</span>
        <svg
          width="6"
          height="9"
          viewBox="0 0 6 9"
          fill="none"
          className="ml-auto opacity-60"
          aria-hidden="true"
        >
          <path
            d="M1.25 1.25L4.75 4.5L1.25 7.75"
            stroke="currentColor"
            strokeWidth="1.35"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Menu.SubmenuTrigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={4} alignOffset={-4} className="z-50">
          <Menu.Popup className={POPUP_CLS}>
            {options.map((option) => (
              <Option
                key={option}
                label={labels[option]}
                checked={option === selected}
                onClick={() => onSelect(option)}
              />
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.SubmenuRoot>
  );
}

interface ActionMenuProps {
  label: string;
  labelClassName: string;
  dot: string;
  active: boolean;
  children: ReactNode;
}

function ActionMenu({ label, labelClassName, dot, active, children }: ActionMenuProps) {
  return (
    <Menu.Root>
      <Menu.Trigger
        className={`keycap-pill group flex h-6.5 w-37 shrink-0 cursor-default items-center gap-2 rounded-md border px-2 text-left outline-none transition-colors ${
          active
            ? "border-accent bg-[#242c3b]"
            : "border-white/8 hover:border-white/15 focus-visible:border-accent"
        }`}
      >
        <Dot color={dot} />
        <span
          className={`min-w-0 flex-1 truncate text-[11.5px] tracking-[-0.01em] ${labelClassName}`}
        >
          {label}
        </span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          className="shrink-0 opacity-45 transition-opacity group-hover:opacity-85"
          aria-hidden="true"
        >
          <path
            d="M2.5 4L5 6.5L7.5 4"
            stroke="currentColor"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={5} align="start" className="z-50">
          <Menu.Popup className={POPUP_CLS}>{children}</Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}

const UNASSIGNED_LABEL_CLS = "text-[#6d7485]";
const LABEL_CLS = "font-medium text-[#e4e8f0]";
const KEY_LABEL_CLS = "font-mono font-medium text-[#f0f6ff]";

interface ButtonActionMenuProps {
  action: ButtonAction | undefined;
  active: boolean;
  onSelect: (action: ButtonAction) => void;
  onRecordShortcut: () => void;
}

export function ButtonActionMenu({
  action = { type: "none" },
  active,
  onSelect,
  onRecordShortcut,
}: ButtonActionMenuProps) {
  const label = buttonActionLabel(action);
  const isNone = action.type === "none";
  const isKey = action.type === "key";
  const media = action.type === "media" ? action.kind : undefined;
  const selectMedia = (kind: MediaKind) => onSelect({ type: "media", kind });

  return (
    <ActionMenu
      label={label}
      labelClassName={
        isNone ? UNASSIGNED_LABEL_CLS : isKey ? KEY_LABEL_CLS : LABEL_CLS
      }
      dot={BUTTON_DOTS[action.type]}
      active={active}
    >
      <Option
        label={isKey ? `Record Key (${label})…` : "Record Key / Shortcut…"}
        checked={isKey}
        dot={KEY_DOT}
        className="font-medium"
        onClick={onRecordShortcut}
      />
      <Option
        label="Unassigned"
        checked={isNone}
        dot={NONE_DOT}
        className="text-[#a0a7b5]"
        onClick={() => onSelect({ type: "none" })}
      />
      <Separator />
      <ActionSubmenu
        label="Mouse"
        dot={MOUSE_DOT}
        options={MOUSE_BUTTONS}
        labels={MOUSE_LABELS}
        selected={action.type === "mouseClick" ? action.button : undefined}
        onSelect={(button) => onSelect({ type: "mouseClick", button })}
      />
      <ActionSubmenu
        label="Playback"
        dot={MEDIA_DOT}
        options={PLAYBACK}
        labels={MEDIA_LABELS}
        selected={media}
        onSelect={selectMedia}
      />
      <ActionSubmenu
        label="Sound & Display"
        dot={MEDIA_DOT}
        options={SOUND_AND_DISPLAY}
        labels={MEDIA_LABELS}
        selected={media}
        onSelect={selectMedia}
      />
      <ActionSubmenu
        label="macOS System"
        dot={SYSTEM_DOT}
        options={SYSTEM_ACTIONS}
        labels={SYSTEM_LABELS}
        selected={action.type === "system" ? action.kind : undefined}
        onSelect={(kind) => onSelect({ type: "system", kind })}
      />
    </ActionMenu>
  );
}

interface StickActionMenuProps {
  action: StickAction | undefined;
  active: boolean;
  onSelect: (action: StickAction) => void;
  onEditCustomKeys: () => void;
}

export function StickActionMenu({
  action = { type: "none" },
  active,
  onSelect,
  onEditCustomKeys,
}: StickActionMenuProps) {
  const option = (type: Exclude<StickAction["type"], "customKeys">) => (
    <Option
      label={stickActionLabel({ type })}
      checked={action.type === type}
      dot={STICK_DOTS[type]}
      className={type === "none" ? "text-[#a0a7b5]" : undefined}
      onClick={() => onSelect({ type })}
    />
  );

  return (
    <ActionMenu
      label={stickActionLabel(action)}
      labelClassName={action.type === "none" ? UNASSIGNED_LABEL_CLS : LABEL_CLS}
      dot={STICK_DOTS[action.type]}
      active={active}
    >
      {option("none")}
      <Separator />
      {option("movePointer")}
      {option("scroll")}
      <Separator />
      {option("wasd")}
      {option("arrows")}
      <Option
        label="Custom 4-Way Keys…"
        checked={action.type === "customKeys"}
        dot={KEY_DOT}
        onClick={onEditCustomKeys}
      />
    </ActionMenu>
  );
}
