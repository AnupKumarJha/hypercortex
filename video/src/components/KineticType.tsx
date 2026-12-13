import React from "react";
import { interpolate } from "remotion";
import { CAM_DOLLY, prog } from "../theme";

export const KineticLine: React.FC<{
  frame: number;
  start: number;
  duration?: number;
  children: React.ReactNode;
  style?: React.CSSProperties;
  trackTighten?: boolean;
}> = ({ frame, start, duration = 18, children, style, trackTighten = true }) => {
  const p = prog(frame, start, start + duration, CAM_DOLLY);
  const yPct = interpolate(p, [0, 1], [114, 0]);
  const op = interpolate(p, [0, 0.25, 1], [0, 1, 1]);
  const letterDelta = trackTighten ? interpolate(p, [0, 1], [0.02, 0]) : 0;

  return (
    <div
      style={{
        overflow: "hidden",
        display: "inline-block",
        paddingBottom: "0.08em",
        marginBottom: "-0.08em",
      }}
    >
      <div
        style={{
          transform: `translateY(${yPct}%)`,
          opacity: op,
          letterSpacing:
            trackTighten && typeof style?.letterSpacing === "string"
              ? style.letterSpacing
              : `${-0.04 + letterDelta}em`,
          ...style,
        }}
      >
        {children}
      </div>
    </div>
  );
};
