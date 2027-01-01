import { Menu } from "@base-ui/react/menu";
import type { Profile } from "../tauri";

interface ProfileMenuProps {
  profiles: Profile[];
  activeProfileId: string;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onDelete: (id: string) => void;
  onClearAll: () => void;
  onResetPreset: () => void;
}

const ITEM_CLS =
  "flex cursor-default select-none items-center gap-1.5 rounded-[5px] px-2 py-1 text-xs/4 text-[#e8ecf4] outline-none data-highlighted:bg-accent/22 data-highlighted:text-white";

export default function ProfileMenu({
  profiles,
  activeProfileId,
  onSelect,
  onCreateNew,
  onDelete,
  onClearAll,
  onResetPreset,
}: ProfileMenuProps) {
  const active =
    profiles.find((p) => p.id === activeProfileId) ?? profiles[0];

  return (
    <Menu.Root>
      <Menu.Trigger className="studio-btn group flex h-7 max-w-45 cursor-default items-center gap-2 rounded-[7px] border border-white/10 px-2.5 text-left outline-none transition-colors hover:border-white/20 focus-visible:border-accent">
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          className="shrink-0 text-accent"
          aria-hidden="true"
        >
          <rect x="1.5" y="1.5" width="3.8" height="3.8" rx="1" stroke="currentColor" strokeWidth="1.2" />
          <rect x="6.7" y="1.5" width="3.8" height="3.8" rx="1" stroke="currentColor" strokeWidth="1.2" />
          <rect x="1.5" y="6.7" width="3.8" height="3.8" rx="1" stroke="currentColor" strokeWidth="1.2" />
          <rect x="6.7" y="6.7" width="3.8" height="3.8" rx="1" fill="currentColor" />
        </svg>
        <span className="min-w-0 flex-1 truncate text-[12px] font-medium tracking-[-0.01em] text-[#edf0f5]">
          {active?.name ?? "Default"}
        </span>
        <svg
          width="10"
          height="10"
          viewBox="0 0 10 10"
          fill="none"
          className="shrink-0 opacity-50 group-hover:opacity-90"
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
          <Menu.Popup className="studio-menu-surface z-50 min-w-49 rounded-[9px] p-1.5 outline-none">
            <div className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#6e7585]">
              Keymap Profiles
            </div>
            {profiles.map((p) => {
              const isSelected = p.id === activeProfileId;
              return (
                <Menu.Item
                  key={p.id}
                  className={ITEM_CLS}
                  onClick={() => onSelect(p.id)}
                >
                  <span className="inline-flex w-3.5 shrink-0 justify-center text-[11px] font-semibold text-accent">
                    {isSelected ? "✓" : ""}
                  </span>
                  <span className="truncate">{p.name}</span>
                </Menu.Item>
              );
            })}

            <Menu.Separator className="mx-1.5 my-1 h-px bg-white/8" />

            <Menu.Item className={ITEM_CLS} onClick={onCreateNew}>
              <span className="inline-flex w-3.5 shrink-0 justify-center text-[13px] text-accent">
                +
              </span>
              <span>New Profile…</span>
            </Menu.Item>

            <Menu.Item className={ITEM_CLS} onClick={onResetPreset}>
              <span className="inline-flex w-3.5 shrink-0 justify-center text-[11px]">
                ↺
              </span>
              <span>Reset Current Profile</span>
            </Menu.Item>

            <Menu.Item className={ITEM_CLS} onClick={onClearAll}>
              <span className="inline-flex w-3.5 shrink-0 justify-center text-[11px]">
                ×
              </span>
              <span>Clear All Mappings</span>
            </Menu.Item>

            {profiles.length > 1 && active && (
              <>
                <Menu.Separator className="mx-1.5 my-1 h-px bg-white/8" />
                <Menu.Item
                  className="flex cursor-default select-none items-center gap-1.5 rounded-[5px] px-2 py-1 text-xs/4 text-[#f87171] outline-none data-highlighted:bg-[#ef4444]/20 data-highlighted:text-[#fca5a5]"
                  onClick={() => onDelete(active.id)}
                >
                  <span className="inline-flex w-3.5 shrink-0 justify-center text-[11px]">
                    −
                  </span>
                  <span className="truncate">Delete “{active.name}”</span>
                </Menu.Item>
              </>
            )}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
