import { memo, useMemo, useState } from "react";
import { ButtonActionMenu, StickActionMenu } from "./components/ActionMenu";
import ControllerArtwork from "./components/ControllerArtwork";
import {
  buildRows,
  getControlLabel,
  isStick,
  type ControlRow,
} from "./controllerLayout";
import { buttonActionLabel } from "./keys";
import { getActiveProfile, useStore, type LiveInputState } from "./store";
import type { ControllerModel, StickId } from "./tauri";

const W = 880;
const H = 414;
const TRIGGER_GAUGE_WIDTH = 46;

const { openRecorder, openStickEditor, updateButton, updateStick } =
  useStore.getState();

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

const toPoints = (row: ControlRow) =>
  row.points.map(([x, y]) => `${x},${y}`).join(" ");

function isActive({ axes, buttons }: LiveInputState, id: string): boolean {
  if (isStick(id)) {
    return Math.hypot(axes[`${id}X`] ?? 0, axes[`${id}Y`] ?? 0) > 0.16;
  }
  return Boolean(buttons[id]);
}

function TriggerGauge({ x, value, fromRight }: { x: number; value: number; fromRight?: boolean }) {
  const width = Math.max(4, Math.min(1, value) * TRIGGER_GAUGE_WIDTH);
  return (
    <g opacity={value > 0.02 ? 1 : 0.3}>
      <rect
        x={x}
        y="63"
        width={TRIGGER_GAUGE_WIDTH}
        height="3.5"
        rx="1.75"
        fill="rgba(255,255,255,0.1)"
      />
      {value > 0.01 && (
        <rect
          x={fromRight ? x + TRIGGER_GAUGE_WIDTH - width : x}
          y="63"
          width={width}
          height="3.5"
          rx="1.75"
          fill="#4c8bf5"
        />
      )}
    </g>
  );
}

interface LiveArtworkProps {
  model: ControllerModel;
  rows: ControlRow[];
  hovered: string | null;
  onHover: (id: string | null) => void;
}

function LiveArtwork({ model, rows, hovered, onHover }: LiveArtworkProps) {
  const live = useStore((s) => s.live);
  const isHighlighted = (id: string) => hovered === id || isActive(live, id);
  const stickOffset = (stick: StickId) => ({
    dx: clamp(live.axes[`${stick}X`] ?? 0, -1, 1) * 7,
    dy: -clamp(live.axes[`${stick}Y`] ?? 0, -1, 1) * 7,
  });

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      className="absolute inset-0 size-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pearl-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e8ebf0" />
          <stop offset="100%" stopColor="#cfd5de" />
        </linearGradient>
        <linearGradient id="carbon-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#353841" />
          <stop offset="100%" stopColor="#23252c" />
        </linearGradient>
        <linearGradient id="switch-shell" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#464b57" />
          <stop offset="100%" stopColor="#31353e" />
        </linearGradient>
        <filter id="pad-shadow" x="-14%" y="-14%" width="128%" height="136%">
          <feDropShadow
            dx="0"
            dy="10"
            stdDeviation="9"
            floodColor="#000000"
            floodOpacity="0.42"
          />
        </filter>
      </defs>

      <TriggerGauge x={328} value={live.axes.LeftTriggerAnalog ?? 0} />
      <TriggerGauge x={506} value={live.axes.RightTriggerAnalog ?? 0} fromRight />

      {rows.map((row) => (
        <polyline
          key={row.id}
          points={toPoints(row)}
          fill="none"
          stroke="rgba(255, 255, 255, 0.17)"
          strokeLinecap="round"
          strokeLinejoin="round"
          pointerEvents="none"
        />
      ))}

      <ControllerArtwork
        model={model}
        isHighlighted={isHighlighted}
        lsOff={stickOffset("LeftStick")}
        rsOff={stickOffset("RightStick")}
        onClickButton={openRecorder}
        onClickStick={openStickEditor}
        onHover={onHover}
      />

      {rows
        .filter((row) => isHighlighted(row.id))
        .map((row) => {
          const [x, y] = row.points[row.points.length - 1];
          return (
            <g key={row.id} pointerEvents="none">
              <polyline
                points={toPoints(row)}
                fill="none"
                stroke="#4c8bf5"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx={x} cy={y} r="2.6" fill="#8bb6ff" />
            </g>
          );
        })}
    </svg>
  );
}

interface MappingRowProps {
  row: ControlRow;
  hovered: boolean;
  onHover: (id: string | null) => void;
}

const MappingRow = memo(function MappingRow({ row, hovered, onHover }: MappingRowProps) {
  const { id, side } = row;
  const active = useStore((s) => isActive(s.live, id));
  const buttonAction = useStore((s) => getActiveProfile(s.config).buttonMappings[id]);
  const stickAction = useStore((s) => getActiveProfile(s.config).stickMappings[id]);

  return (
    <div
      onMouseEnter={() => onHover(id)}
      onMouseLeave={() => onHover(null)}
      className={`absolute flex items-center gap-2 ${side === "left" ? "" : "flex-row-reverse"}`}
      style={{ top: row.y, left: side === "left" ? 0 : 628 }}
    >
      <span
        className={`w-24 shrink-0 text-[11.5px] font-medium tracking-[-0.01em] transition-colors ${
          side === "left" ? "text-right" : "text-left"
        } ${active || hovered ? "text-[#f8fafc]" : "text-[#8b93a5]"}`}
      >
        {row.label}
      </span>
      {isStick(id) ? (
        <StickActionMenu
          action={stickAction}
          active={active}
          onSelect={(action) => void updateStick(id, action)}
          onEditCustomKeys={() => openStickEditor(id)}
        />
      ) : (
        <ButtonActionMenu
          action={buttonAction}
          active={active}
          onSelect={(action) => void updateButton(id, action)}
          onRecordShortcut={() => openRecorder(id)}
        />
      )}
    </div>
  );
});

function ActiveOutput({ model }: { model: ControllerModel }) {
  const activeId = useStore(({ live }) =>
    Object.keys(live.buttons).find((id) => live.buttons[id]),
  );
  const action = useStore((s) =>
    activeId ? getActiveProfile(s.config).buttonMappings[activeId] : undefined,
  );

  return (
    <div className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2">
      {activeId ? (
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/40 bg-[#1e2430] px-3 py-0.5 text-[11.5px] text-[#e6edf8]">
          <span className="size-1.5 rounded-full bg-accent" />
          <span className="font-medium">{getControlLabel(activeId, model)}</span>
          <span className="text-[#8b93a5]">→</span>
          <span className="font-mono font-semibold text-white">
            {buttonActionLabel(action)}
          </span>
        </div>
      ) : (
        <span className="text-[11px] text-[#666b78]">
          Click any button on the controller to record a key
        </span>
      )}
    </div>
  );
}

function ControllerBoard({ model }: { model: ControllerModel }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const rows = useMemo(() => buildRows(model), [model]);

  return (
    <div
      className="relative mx-auto shrink-0 select-none"
      style={{ width: W, height: H }}
    >
      <LiveArtwork model={model} rows={rows} hovered={hovered} onHover={setHovered} />
      {rows.map((row) => (
        <MappingRow
          key={row.id}
          row={row}
          hovered={hovered === row.id}
          onHover={setHovered}
        />
      ))}
      <ActiveOutput model={model} />
    </div>
  );
}

export default memo(ControllerBoard);
