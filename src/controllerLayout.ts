import type { ControllerModel, StickId } from "./tauri";

type Point = [number, number];
type Side = "left" | "right";

export interface ControlRow {
  id: string;
  label: string;
  side: Side;
  y: number;
  points: Point[];
}

const LINE_START: Record<Side, number> = { left: 258, right: 622 };
const LINE_ELBOW: Record<Side, number> = { left: 284, right: 596 };

const DEFAULT_LABELS: Record<string, string> = {
  Select: "View",
  Start: "Menu",
  Mode: "Home",
  LeftTrigger: "LB",
  LeftTrigger2: "LT",
  RightTrigger: "RB",
  RightTrigger2: "RT",
  LeftStick: "Left Stick",
  LeftThumb: "L3",
  RightStick: "Right Stick",
  RightThumb: "R3",
  DPadUp: "D-Pad Up",
  DPadDown: "D-Pad Down",
  DPadLeft: "D-Pad Left",
  DPadRight: "D-Pad Right",
  North: "Y",
  East: "B",
  South: "A",
  West: "X",
};

const PLAYSTATION_LABELS: Record<string, string> = {
  Start: "Options",
  Mode: "PS Button",
  LeftTrigger: "L1",
  LeftTrigger2: "L2",
  RightTrigger: "R1",
  RightTrigger2: "R2",
  North: "Triangle",
  East: "Circle",
  South: "Cross",
  West: "Square",
};

const LABEL_OVERRIDES: Record<ControllerModel, Record<string, string>> = {
  rainbow3: {},
  xbox: { Mode: "Xbox" },
  dualsense: { ...PLAYSTATION_LABELS, Select: "Create" },
  dualshock4: { ...PLAYSTATION_LABELS, Select: "Share" },
  switchpro: {
    Select: "Minus (−)",
    Start: "Plus (+)",
    LeftTrigger: "L",
    LeftTrigger2: "ZL",
    RightTrigger: "R",
    RightTrigger2: "ZR",
    North: "X",
    East: "A",
    South: "B",
    West: "Y",
  },
};

export function isStick(id: string): id is StickId {
  return id === "LeftStick" || id === "RightStick";
}

export function getControlLabel(id: string, model: ControllerModel): string {
  return LABEL_OVERRIDES[model][id] ?? DEFAULT_LABELS[id] ?? id;
}

export function buildRows(model: ControllerModel): ControlRow[] {
  const row = (
    id: string,
    side: Side,
    y: number,
    target: Point[],
    elbow = LINE_ELBOW[side],
  ): ControlRow => ({
    id,
    label: getControlLabel(id, model),
    side,
    y,
    points: [[LINE_START[side], y + 13], [elbow, y + 13], ...target],
  });

  if (model === "dualsense" || model === "dualshock4") {
    return [
      row("Select", "left", 12, [[393, 78], [393, 144]]),
      row("LeftTrigger2", "left", 46, [[352, 85]]),
      row("LeftTrigger", "left", 80, [[352, 108]]),
      row("DPadUp", "left", 132, [[362, 154]]),
      row("DPadLeft", "left", 166, [[347, 168]]),
      row("DPadDown", "left", 200, [[362, 183]]),
      row("DPadRight", "left", 234, [[377, 168]]),
      row("LeftStick", "left", 286, [[398, 224]]),
      row("LeftThumb", "left", 320, [[284, 299]]),
      row("Start", "right", 12, [[487, 78], [487, 144]]),
      row("RightTrigger2", "right", 46, [[528, 85]]),
      row("RightTrigger", "right", 80, [[528, 108]]),
      row("North", "right", 132, [[518, 148]]),
      row("East", "right", 166, [[537, 168]]),
      row("South", "right", 200, [[518, 188]]),
      row("West", "right", 234, [[499, 168]]),
      row("RightStick", "right", 286, [[482, 224]]),
      row("RightThumb", "right", 320, [[596, 299]]),
      row("Mode", "right", 354, [[440, 224]]),
    ];
  }

  const { menuY, mode } = {
    rainbow3: { menuY: 152, mode: [[440, 222]] as Point[] },
    xbox: { menuY: 158, mode: [[440, 338], [440, 128]] as Point[] },
    switchpro: { menuY: 144, mode: [[458, 172]] as Point[] },
  }[model];

  return [
    row("Select", "left", 12, [[414, 78], [414, menuY]]),
    row("LeftTrigger2", "left", 46, [[352, 85]]),
    row("LeftTrigger", "left", 80, [[356, 108]]),
    row("LeftStick", "left", 132, [[358, 162]]),
    row("LeftThumb", "left", 166, [[284, 145]]),
    row("DPadUp", "left", 220, [[398, 215]], 286),
    row("DPadLeft", "left", 254, [[383, 230]], 286),
    row("DPadDown", "left", 288, [[398, 245]], 286),
    row("DPadRight", "left", 322, [[413, 230]], 286),
    row("Start", "right", 12, [[466, 78], [466, menuY]]),
    row("RightTrigger2", "right", 46, [[528, 85]]),
    row("RightTrigger", "right", 80, [[524, 108]]),
    row("North", "right", 132, [[522, 142]]),
    row("East", "right", 166, [[542, 162]]),
    row("South", "right", 200, [[522, 182]]),
    row("West", "right", 234, [[502, 162]]),
    row("RightStick", "right", 286, [[482, 230]]),
    row("RightThumb", "right", 320, [[596, 299]]),
    row("Mode", "right", 354, mode),
  ];
}
