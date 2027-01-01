import type { ControllerModel } from "../tauri";

interface ArtworkProps {
  model: ControllerModel;
  isHighlighted: (id: string) => boolean;
  lsOff: { dx: number; dy: number };
  rsOff: { dx: number; dy: number };
  onClickButton: (id: string) => void;
  onClickStick: (stick: "LeftStick" | "RightStick") => void;
  onHover: (id: string | null) => void;
}

const ACTIVE_FILL = "#4c8bf5";
const ACTIVE_STROKE = "#8bb6ff";
export default function ControllerArtwork({
  model,
  isHighlighted,
  lsOff,
  rsOff,
  onClickButton,
  onClickStick,
  onHover,
}: ArtworkProps) {
  const fillFor = (id: string, base: string) =>
    isHighlighted(id) ? ACTIVE_FILL : base;

  const stickActive = (stick: "LeftStick" | "RightStick", thumb: string) =>
    isHighlighted(stick) || isHighlighted(thumb);

  const bindBtn = (id: string) => ({
    className: "cursor-pointer transition-colors duration-100",
    onClick: () => onClickButton(id),
    onMouseEnter: () => onHover(id),
    onMouseLeave: () => onHover(null),
  });

  const renderStick = (
    stick: "LeftStick" | "RightStick",
    thumb: "LeftThumb" | "RightThumb",
    cx: number,
    cy: number,
    off: { dx: number; dy: number },
    wellFill: string,
    wellStroke: string,
    capOuter: string,
    capInner: string,
  ) => {
    const hot = stickActive(stick, thumb);
    return (
      <g>
        <circle
          cx={cx}
          cy={cy}
          r="23.5"
          fill={wellFill}
          stroke={wellStroke}
          strokeWidth="1.2"
        />
        <circle
          cx={cx}
          cy={cy}
          r="20"
          fill="none"
          stroke="rgba(0,0,0,0.22)"
          strokeWidth="1"
        />
        <circle
          cx={cx + off.dx}
          cy={cy + off.dy}
          r="16"
          fill={hot ? ACTIVE_FILL : capOuter}
          stroke={hot ? ACTIVE_STROKE : "rgba(0,0,0,0.35)"}
          strokeWidth="1.1"
          className="cursor-pointer transition-colors duration-100"
          onClick={() => onClickStick(stick)}
          onMouseEnter={() => onHover(stick)}
          onMouseLeave={() => onHover(null)}
        />
        <circle
          cx={cx + off.dx}
          cy={cy + off.dy}
          r="11.2"
          fill={hot ? "#3b7ae4" : capInner}
          stroke={hot ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.08)"}
          strokeWidth="0.9"
          pointerEvents="none"
        />
      </g>
    );
  };
  const renderCrossDpad = (
    cx: number,
    cy: number,
    variant: "cross" | "split" | "hybrid",
    baseFill: string,
    wellFill: string,
  ) => {
    if (variant === "hybrid") {
      return (
        <g>
          <circle
            cx={cx}
            cy={cy}
            r="22"
            fill={wellFill}
            stroke="rgba(255,255,255,0.09)"
            strokeWidth="1"
          />
          <path
            d={`M ${cx - 14} ${cy - 14} L ${cx + 14} ${cy + 14} M ${cx + 14} ${cy - 14} L ${cx - 14} ${cy + 14}`}
            stroke="rgba(255,255,255,0.05)"
            strokeWidth="1"
          />
          <rect
            x={cx - 6}
            y={cy - 20}
            width="12"
            height="15"
            rx="2"
            fill={fillFor("DPadUp", baseFill)}
            {...bindBtn("DPadUp")}
          />
          <rect
            x={cx - 6}
            y={cy + 5}
            width="12"
            height="15"
            rx="2"
            fill={fillFor("DPadDown", baseFill)}
            {...bindBtn("DPadDown")}
          />
          <rect
            x={cx - 20}
            y={cy - 6}
            width="15"
            height="12"
            rx="2"
            fill={fillFor("DPadLeft", baseFill)}
            {...bindBtn("DPadLeft")}
          />
          <rect
            x={cx + 5}
            y={cy - 6}
            width="15"
            height="12"
            rx="2"
            fill={fillFor("DPadRight", baseFill)}
            {...bindBtn("DPadRight")}
          />
          <circle cx={cx} cy={cy} r="5.2" fill={baseFill} pointerEvents="none" />
          <circle cx={cx} cy={cy} r="2.8" fill="rgba(0,0,0,0.28)" pointerEvents="none" />
        </g>
      );
    }

    if (variant === "split") {
      return (
        <g>
          <path
            d={`M ${cx - 6} ${cy - 21} L ${cx + 6} ${cy - 21} L ${cx + 6} ${cy - 8} L ${cx} ${cy - 3} L ${cx - 6} ${cy - 8} Z`}
            fill={fillFor("DPadUp", baseFill)}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="0.9"
            strokeLinejoin="round"
            {...bindBtn("DPadUp")}
          />
          <path
            d={`M ${cx - 6} ${cy + 21} L ${cx + 6} ${cy + 21} L ${cx + 6} ${cy + 8} L ${cx} ${cy + 3} L ${cx - 6} ${cy + 8} Z`}
            fill={fillFor("DPadDown", baseFill)}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="0.9"
            strokeLinejoin="round"
            {...bindBtn("DPadDown")}
          />
          <path
            d={`M ${cx - 21} ${cy - 6} L ${cx - 21} ${cy + 6} L ${cx - 8} ${cy + 6} L ${cx - 3} ${cy} L ${cx - 8} ${cy - 6} Z`}
            fill={fillFor("DPadLeft", baseFill)}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="0.9"
            strokeLinejoin="round"
            {...bindBtn("DPadLeft")}
          />
          <path
            d={`M ${cx + 21} ${cy - 6} L ${cx + 21} ${cy + 6} L ${cx + 8} ${cy + 6} L ${cx + 3} ${cy} L ${cx + 8} ${cy - 6} Z`}
            fill={fillFor("DPadRight", baseFill)}
            stroke="rgba(0,0,0,0.28)"
            strokeWidth="0.9"
            strokeLinejoin="round"
            {...bindBtn("DPadRight")}
          />
        </g>
      );
    }
    return (
      <g>
        <circle cx={cx} cy={cy} r="22" fill={wellFill} opacity="0.55" />
        <rect x={cx - 6.5} y={cy - 6.5} width="13" height="13" fill={baseFill} />
        <rect
          x={cx - 6.5}
          y={cy - 21}
          width="13"
          height="16.5"
          rx="2"
          fill={fillFor("DPadUp", baseFill)}
          {...bindBtn("DPadUp")}
        />
        <rect
          x={cx - 6.5}
          y={cy + 4.5}
          width="13"
          height="16.5"
          rx="2"
          fill={fillFor("DPadDown", baseFill)}
          {...bindBtn("DPadDown")}
        />
        <rect
          x={cx - 21}
          y={cy - 6.5}
          width="16.5"
          height="13"
          rx="2"
          fill={fillFor("DPadLeft", baseFill)}
          {...bindBtn("DPadLeft")}
        />
        <rect
          x={cx + 4.5}
          y={cy - 6.5}
          width="16.5"
          height="13"
          rx="2"
          fill={fillFor("DPadRight", baseFill)}
          {...bindBtn("DPadRight")}
        />
        <circle cx={cx} cy={cy} r="3.4" fill="rgba(0,0,0,0.25)" pointerEvents="none" />
      </g>
    );
  };
  const renderPsFaceButtons = (
    cx: number,
    cy: number,
    btnFill: string,
    colored: boolean,
  ) => {
    const strokeOf = (id: string, hex: string) =>
      isHighlighted(id) ? "#ffffff" : colored ? hex : "#4a4f5c";

    return (
      <g>
        <g {...bindBtn("North")}>
          <circle cx={cx} cy={cy - 20} r="9.2" fill={fillFor("North", btnFill)} stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
          <polygon
            points={`${cx},${cy - 24.4} ${cx + 4.2},${cy - 17} ${cx - 4.2},${cy - 17}`}
            fill="none"
            stroke={strokeOf("North", "#4fd1a5")}
            strokeWidth="1.25"
            strokeLinejoin="round"
            pointerEvents="none"
          />
        </g>
        <g {...bindBtn("East")}>
          <circle cx={cx + 19} cy={cy} r="9.2" fill={fillFor("East", btnFill)} stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
          <circle
            cx={cx + 19}
            cy={cy}
            r="3.9"
            fill="none"
            stroke={strokeOf("East", "#e57373")}
            strokeWidth="1.25"
            pointerEvents="none"
          />
        </g>
        <g {...bindBtn("South")}>
          <circle cx={cx} cy={cy + 20} r="9.2" fill={fillFor("South", btnFill)} stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
          <path
            d={`M ${cx - 3.6} ${cy + 16.4} L ${cx + 3.6} ${cy + 23.6} M ${cx + 3.6} ${cy + 16.4} L ${cx - 3.6} ${cy + 23.6}`}
            stroke={strokeOf("South", "#6fa8f5")}
            strokeWidth="1.25"
            strokeLinecap="round"
            pointerEvents="none"
          />
        </g>
        <g {...bindBtn("West")}>
          <circle cx={cx - 19} cy={cy} r="9.2" fill={fillFor("West", btnFill)} stroke="rgba(0,0,0,0.32)" strokeWidth="0.9" />
          <rect
            x={cx - 22.6}
            y={cy - 3.6}
            width="7.2"
            height="7.2"
            rx="0.6"
            fill="none"
            stroke={strokeOf("West", "#e08ec4")}
            strokeWidth="1.25"
            pointerEvents="none"
          />
        </g>
      </g>
    );
  };
  if (model === "rainbow3") {
    return (
      <g filter="url(#pad-shadow)">
        <path
          d="M 328 93 C 333 78 352 74 375 79 L 375 97 L 328 97 Z"
          fill={fillFor("LeftTrigger2", "#343740")}
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="0.9"
          {...bindBtn("LeftTrigger2")}
        />
        <path
          d="M 552 93 C 547 78 528 74 505 79 L 505 97 L 552 97 Z"
          fill={fillFor("RightTrigger2", "#343740")}
          stroke="rgba(0,0,0,0.35)"
          strokeWidth="0.9"
          {...bindBtn("RightTrigger2")}
        />
        <path
          d="M 322 110 C 330 89 356 85 390 91 C 412 95 468 95 490 91 C 524 85 550 89 558 110 L 566 144 L 314 144 Z"
          fill="#2a2d35"
        />
        <path
          d="M 318 113 C 324 98 349 94 381 100 L 379 114 C 352 110 330 113 318 119 Z"
          fill={fillFor("LeftTrigger", "#464a55")}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="0.8"
          {...bindBtn("LeftTrigger")}
        />
        <path
          d="M 562 113 C 556 98 531 94 499 100 L 501 114 C 528 110 550 113 562 119 Z"
          fill={fillFor("RightTrigger", "#464a55")}
          stroke="rgba(0,0,0,0.3)"
          strokeWidth="0.8"
          {...bindBtn("RightTrigger")}
        />
        <path
          d="M 358 106 C 392 106 414 111 440 111 C 466 111 488 106 522 106 C 553 106 573 128 583 176 C 593 226 597 278 583 303 C 572 323 550 326 535 308 C 519 289 509 266 488 262 L 392 262 C 371 266 361 289 345 308 C 330 326 308 323 297 303 C 283 278 287 226 297 176 C 307 128 327 106 358 106 Z"
          fill="url(#pearl-shell)"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1"
        />
        <path
          d="M 304 188 C 293 230 291 278 302 300 C 310 316 324 318 335 306 C 325 278 325 234 333 196 Z"
          fill="#cfd4dc"
          opacity="0.7"
        />
        <path
          d="M 576 188 C 587 230 589 278 578 300 C 570 316 556 318 545 306 C 555 278 555 234 547 196 Z"
          fill="#cfd4dc"
          opacity="0.7"
        />
        <path
          d="M 378 110 L 394 128 L 486 128 L 502 110"
          fill="none"
          stroke="rgba(28,32,40,0.14)"
          strokeWidth="1.1"
        />
        <line
          x1="406"
          y1="254"
          x2="474"
          y2="254"
          stroke="rgba(28,32,40,0.14)"
          strokeWidth="1.1"
        />
        {renderStick(
          "LeftStick",
          "LeftThumb",
          358,
          162,
          lsOff,
          "#bfc5cf",
          "rgba(0,0,0,0.18)",
          "#2d3038",
          "#23262d",
        )}
        {renderCrossDpad(398, 230, "hybrid", "#2d3038", "#c5cbd4")}
        {renderStick(
          "RightStick",
          "RightThumb",
          482,
          230,
          rsOff,
          "#bfc5cf",
          "rgba(0,0,0,0.18)",
          "#2d3038",
          "#23262d",
        )}
        <circle
          cx="414"
          cy="152"
          r="5"
          fill={fillFor("Select", "#3d414b")}
          {...bindBtn("Select")}
        />
        <circle
          cx="466"
          cy="152"
          r="5"
          fill={fillFor("Start", "#3d414b")}
          {...bindBtn("Start")}
        />
        <circle
          cx="440"
          cy="222"
          r="8.5"
          fill={fillFor("Mode", "#30343e")}
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1"
          {...bindBtn("Mode")}
        />
        <circle
          cx="440"
          cy="222"
          r="3.2"
          fill="none"
          stroke="#d8dde6"
          strokeWidth="1.1"
          pointerEvents="none"
        />
        {(
          [
            { id: "North", cx: 522, cy: 142, text: "Y" },
            { id: "East", cx: 542, cy: 162, text: "B" },
            { id: "South", cx: 522, cy: 182, text: "A" },
            { id: "West", cx: 502, cy: 162, text: "X" },
          ] as const
        ).map((b) => (
          <g key={b.id} {...bindBtn(b.id)}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r="9.4"
              fill={fillFor(b.id, "#2c2f37")}
              stroke="rgba(0,0,0,0.22)"
              strokeWidth="0.9"
            />
            <text
              x={b.cx}
              y={b.cy + 3.2}
              textAnchor="middle"
              fontSize="9"
              fontWeight="600"
              fill="#e6eaf0"
              pointerEvents="none"
            >
              {b.text}
            </text>
          </g>
        ))}
      </g>
    );
  }
  if (model === "xbox") {
    return (
      <g filter="url(#pad-shadow)">
        <path
          d="M 330 92 C 334 78 352 74 374 79 L 374 96 L 330 96 Z"
          fill={fillFor("LeftTrigger2", "#22242a")}
          {...bindBtn("LeftTrigger2")}
        />
        <path
          d="M 550 92 C 546 78 528 74 506 79 L 506 96 L 550 96 Z"
          fill={fillFor("RightTrigger2", "#22242a")}
          {...bindBtn("RightTrigger2")}
        />
        <path
          d="M 322 111 C 328 91 350 86 382 90 C 408 93 422 96 440 96 C 458 96 472 93 498 90 C 530 86 552 91 558 111 L 568 148 L 312 148 Z"
          fill="#202228"
        />
        <path
          d="M 320 112 C 326 98 349 94 381 100 L 379 114 C 352 110 331 113 320 118 Z"
          fill={fillFor("LeftTrigger", "#343741")}
          {...bindBtn("LeftTrigger")}
        />
        <path
          d="M 560 112 C 554 98 531 94 499 100 L 501 114 C 528 110 549 113 560 118 Z"
          fill={fillFor("RightTrigger", "#343741")}
          {...bindBtn("RightTrigger")}
        />
        <path
          d="M 358 105 C 394 105 415 109 440 109 C 465 109 486 105 522 105 C 554 105 574 126 582 172 C 591 224 593 274 579 298 C 567 318 545 319 530 301 C 514 282 505 262 486 258 L 394 258 C 375 262 366 282 350 301 C 335 319 313 318 301 298 C 287 274 289 224 298 172 C 306 126 326 105 358 105 Z"
          fill="url(#carbon-shell)"
          stroke="rgba(255,255,255,0.11)"
          strokeWidth="1.1"
        />

        {renderStick(
          "LeftStick",
          "LeftThumb",
          358,
          162,
          lsOff,
          "#191b20",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23252c",
        )}
        {renderCrossDpad(398, 230, "hybrid", "#353944", "#1b1d23")}
        {renderStick(
          "RightStick",
          "RightThumb",
          482,
          230,
          rsOff,
          "#191b20",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23252c",
        )}
        <g {...bindBtn("Mode")}>
          <circle
            cx="440"
            cy="128"
            r="11"
            fill={fillFor("Mode", "#30333d")}
            stroke="rgba(255,255,255,0.16)"
            strokeWidth="1"
          />
          <path
            d="M 435.5 123.5 Q 440 127.5 444.5 132.5 M 444.5 123.5 Q 440 127.5 435.5 132.5"
            fill="none"
            stroke="#e4e7ed"
            strokeWidth="1.4"
            strokeLinecap="round"
            pointerEvents="none"
          />
        </g>
        <circle cx="414" cy="158" r="5" fill={fillFor("Select", "#3a3e49")} {...bindBtn("Select")} />
        <circle cx="466" cy="158" r="5" fill={fillFor("Start", "#3a3e49")} {...bindBtn("Start")} />
        <rect x="434.5" y="172" width="11" height="5" rx="2.5" fill="#2c2f38" stroke="rgba(255,255,255,0.08)" strokeWidth="0.8" />
        {(
          [
            { id: "North", cx: 522, cy: 142, text: "Y", color: "#d6b05c" },
            { id: "East", cx: 542, cy: 162, text: "B", color: "#d46a6a" },
            { id: "South", cx: 522, cy: 182, text: "A", color: "#5cb87a" },
            { id: "West", cx: 502, cy: 162, text: "X", color: "#6898dc" },
          ] as const
        ).map((b) => (
          <g key={b.id} {...bindBtn(b.id)}>
            <circle
              cx={b.cx}
              cy={b.cy}
              r="9.4"
              fill={fillFor(b.id, "#1e2026")}
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="0.9"
            />
            <text
              x={b.cx}
              y={b.cy + 3.2}
              textAnchor="middle"
              fontSize="9.2"
              fontWeight="600"
              fill={isHighlighted(b.id) ? "#ffffff" : b.color}
              pointerEvents="none"
            >
              {b.text}
            </text>
          </g>
        ))}
      </g>
    );
  }
  if (model === "dualsense") {
    return (
      <g filter="url(#pad-shadow)">
        <path
          d="M 331 90 C 336 77 355 74 376 79 L 376 96 L 331 96 Z"
          fill={fillFor("LeftTrigger2", "#262830")}
          {...bindBtn("LeftTrigger2")}
        />
        <path
          d="M 549 90 C 544 77 525 74 504 79 L 504 96 L 549 96 Z"
          fill={fillFor("RightTrigger2", "#262830")}
          {...bindBtn("RightTrigger2")}
        />
        <path
          d="M 326 111 C 332 98 354 94 380 99 L 378 113 C 355 110 338 112 326 118 Z"
          fill={fillFor("LeftTrigger", "#343741")}
          {...bindBtn("LeftTrigger")}
        />
        <path
          d="M 554 111 C 548 98 526 94 500 99 L 502 113 C 525 110 542 112 554 118 Z"
          fill={fillFor("RightTrigger", "#343741")}
          {...bindBtn("RightTrigger")}
        />
        <path
          d="M 358 108 L 522 108 C 556 108 577 132 586 188 C 594 242 592 302 574 320 C 562 332 547 325 536 300 L 512 260 L 368 260 L 344 300 C 333 325 318 332 306 320 C 288 302 286 242 294 188 C 303 132 324 108 358 108 Z"
          fill="#1f2128"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="1"
        />
        <path
          d="M 354 108 C 378 108 394 113 401 116 L 395 178 C 382 188 369 208 362 232 L 344 300 C 334 323 319 329 306 318 C 289 301 287 244 295 190 C 304 136 323 108 354 108 Z"
          fill="url(#pearl-shell)"
        />
        <path
          d="M 526 108 C 502 108 486 113 479 116 L 485 178 C 498 188 511 208 518 232 L 536 300 C 546 323 561 329 574 318 C 591 301 593 244 585 190 C 576 136 557 108 526 108 Z"
          fill="url(#pearl-shell)"
        />
        <path
          d="M 401 115 L 479 115 L 473 172 C 472 176 469 178 465 178 L 415 178 C 411 178 408 176 407 172 Z"
          fill="#dde0e6"
          stroke="#1b1d23"
          strokeWidth="1.6"
        />
        <rect
          x="390.5"
          y="138"
          width="4.5"
          height="12"
          rx="2.25"
          transform="rotate(-8 392.75 144)"
          fill={fillFor("Select", "#8a909d")}
          {...bindBtn("Select")}
        />
        <rect
          x="485"
          y="138"
          width="4.5"
          height="12"
          rx="2.25"
          transform="rotate(8 487.25 144)"
          fill={fillFor("Start", "#8a909d")}
          {...bindBtn("Start")}
        />
        {renderCrossDpad(362, 168, "split", "#cfd4dd", "#c6cbd4")}
        {renderPsFaceButtons(518, 168, "#d2d6df", false)}
        {renderStick(
          "LeftStick",
          "LeftThumb",
          398,
          224,
          lsOff,
          "#14161b",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23262e",
        )}
        {renderStick(
          "RightStick",
          "RightThumb",
          482,
          224,
          rsOff,
          "#14161b",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23262e",
        )}
        <circle
          cx="440"
          cy="224"
          r="7.5"
          fill={fillFor("Mode", "#30343e")}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.9"
          {...bindBtn("Mode")}
        />
        <rect x="435" y="241" width="10" height="2.6" rx="1.3" fill="#3b3f4a" />
      </g>
    );
  }
  if (model === "dualshock4") {
    return (
      <g filter="url(#pad-shadow)">
        <path
          d="M 333 90 C 337 77 354 74 374 80 L 374 96 L 333 96 Z"
          fill={fillFor("LeftTrigger2", "#24262d")}
          {...bindBtn("LeftTrigger2")}
        />
        <path
          d="M 547 90 C 543 77 526 74 506 80 L 506 96 L 547 96 Z"
          fill={fillFor("RightTrigger2", "#24262d")}
          {...bindBtn("RightTrigger2")}
        />
        <path
          d="M 328 113 C 335 101 356 97 380 103 L 378 115 C 356 111 339 114 328 119 Z"
          fill={fillFor("LeftTrigger", "#343741")}
          {...bindBtn("LeftTrigger")}
        />
        <path
          d="M 552 113 C 545 101 524 97 500 103 L 502 115 C 524 111 541 114 552 119 Z"
          fill={fillFor("RightTrigger", "#343741")}
          {...bindBtn("RightTrigger")}
        />
        <path
          d="M 362 113 L 518 113 C 554 113 572 138 584 196 C 594 246 594 294 574 312 C 558 326 536 320 524 296 L 502 256 L 378 256 L 356 296 C 344 320 322 326 306 312 C 286 294 286 246 296 196 C 308 138 326 113 362 113 Z"
          fill="url(#carbon-shell)"
          stroke="rgba(255,255,255,0.11)"
          strokeWidth="1.1"
        />
        <rect
          x="408"
          y="124"
          width="64"
          height="46"
          rx="4"
          fill="#1b1d23"
          stroke="rgba(255,255,255,0.09)"
          strokeWidth="1"
        />
        <g fill="rgba(255,255,255,0.14)">
          <circle cx="434" cy="186" r="1.1" />
          <circle cx="440" cy="186" r="1.1" />
          <circle cx="446" cy="186" r="1.1" />
          <circle cx="437" cy="191" r="1.1" />
          <circle cx="443" cy="191" r="1.1" />
        </g>
        <rect x="390.5" y="138" width="5" height="12" rx="2.5" fill={fillFor("Select", "#3a3e49")} {...bindBtn("Select")} />
        <rect x="484.5" y="138" width="5" height="12" rx="2.5" fill={fillFor("Start", "#3a3e49")} {...bindBtn("Start")} />

        {renderCrossDpad(362, 168, "split", "#2f333d", "#1c1e24")}
        {renderPsFaceButtons(518, 168, "#22252d", true)}

        {renderStick(
          "LeftStick",
          "LeftThumb",
          398,
          224,
          lsOff,
          "#17191f",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23262e",
        )}
        {renderStick(
          "RightStick",
          "RightThumb",
          482,
          224,
          rsOff,
          "#17191f",
          "rgba(255,255,255,0.08)",
          "#2d3039",
          "#23262e",
        )}

        <circle
          cx="440"
          cy="224"
          r="7.8"
          fill={fillFor("Mode", "#2e313b")}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.9"
          {...bindBtn("Mode")}
        />
      </g>
    );
  }
  return (
    <g filter="url(#pad-shadow)">
      <path
        d="M 326 91 C 332 77 352 74 378 79 L 378 96 L 326 96 Z"
        fill={fillFor("LeftTrigger2", "#262931")}
        {...bindBtn("LeftTrigger2")}
      />
      <path
        d="M 554 91 C 548 77 528 74 502 79 L 502 96 L 554 96 Z"
        fill={fillFor("RightTrigger2", "#262931")}
        {...bindBtn("RightTrigger2")}
      />
      <path
        d="M 318 111 C 324 98 348 94 382 100 L 380 113 C 354 110 330 113 318 118 Z"
        fill={fillFor("LeftTrigger", "#3b3f4a")}
        {...bindBtn("LeftTrigger")}
      />
      <path
        d="M 562 111 C 556 98 532 94 498 100 L 500 113 C 526 110 550 113 562 118 Z"
        fill={fillFor("RightTrigger", "#3b3f4a")}
        {...bindBtn("RightTrigger")}
      />
      <path
        d="M 356 105 L 524 105 C 556 107 575 130 584 182 C 591 228 588 282 572 304 C 559 322 538 320 524 298 L 503 258 L 377 258 L 356 298 C 342 320 321 322 308 304 C 292 282 289 228 296 182 C 305 130 324 107 356 105 Z"
        fill="url(#switch-shell)"
        stroke="rgba(255,255,255,0.12)"
        strokeWidth="1.1"
      />
      <path
        d="M 332 182 C 321 218 320 264 334 303 C 320 318 307 314 299 298 C 289 276 290 228 298 184 Z"
        fill="#1e2026"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="0.9"
      />
      <path
        d="M 548 182 C 559 218 560 264 546 303 C 560 318 573 314 581 298 C 591 276 590 228 582 184 Z"
        fill="#1e2026"
        stroke="rgba(255,255,255,0.06)"
        strokeWidth="0.9"
      />
      <rect
        x="398"
        y="124"
        width="84"
        height="72"
        rx="10"
        fill="none"
        stroke="rgba(255,255,255,0.05)"
        strokeWidth="1"
      />

      {renderStick(
        "LeftStick",
        "LeftThumb",
        358,
        162,
        lsOff,
        "#20232b",
        "rgba(255,255,255,0.1)",
        "#2e313a",
        "#24272f",
      )}
      {renderCrossDpad(398, 230, "cross", "#2d3039", "#242730")}
      {renderStick(
        "RightStick",
        "RightThumb",
        482,
        230,
        rsOff,
        "#20232b",
        "rgba(255,255,255,0.1)",
        "#2e313a",
        "#24272f",
      )}
      <g {...bindBtn("Select")}>
        <circle cx="412" cy="144" r="5.8" fill={fillFor("Select", "#2f333d")} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
        <line x1="409.2" y1="144" x2="414.8" y2="144" stroke="#dde2eb" strokeWidth="1.3" strokeLinecap="round" pointerEvents="none" />
      </g>
      <g {...bindBtn("Start")}>
        <circle cx="468" cy="144" r="5.8" fill={fillFor("Start", "#2f333d")} stroke="rgba(255,255,255,0.12)" strokeWidth="0.8" />
        <line x1="465.2" y1="144" x2="470.8" y2="144" stroke="#dde2eb" strokeWidth="1.3" strokeLinecap="round" pointerEvents="none" />
        <line x1="468" y1="141.2" x2="468" y2="146.8" stroke="#dde2eb" strokeWidth="1.3" strokeLinecap="round" pointerEvents="none" />
      </g>
      <rect x="417" y="167.5" width="9" height="9" rx="1.8" fill="#2c3039" stroke="rgba(255,255,255,0.1)" strokeWidth="0.8" />
      <circle cx="458" cy="172" r="6.8" fill={fillFor("Mode", "#2f333d")} stroke="rgba(255,255,255,0.18)" strokeWidth="0.9" {...bindBtn("Mode")} />
      {(
        [
          { id: "North", cx: 522, cy: 142, text: "X" },
          { id: "East", cx: 542, cy: 162, text: "A" },
          { id: "South", cx: 522, cy: 182, text: "B" },
          { id: "West", cx: 502, cy: 162, text: "Y" },
        ] as const
      ).map((b) => (
        <g key={b.id} {...bindBtn(b.id)}>
          <circle
            cx={b.cx}
            cy={b.cy}
            r="9.6"
            fill={fillFor(b.id, "#272a33")}
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="0.9"
          />
          <text
            x={b.cx}
            y={b.cy + 3.2}
            textAnchor="middle"
            fontSize="9.2"
            fontWeight="600"
            fill="#e2e6ee"
            pointerEvents="none"
          >
            {b.text}
          </text>
        </g>
      ))}
    </g>
  );
}
