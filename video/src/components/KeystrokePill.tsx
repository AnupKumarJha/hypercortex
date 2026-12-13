import React from "react";
import { interpolate } from "remotion";
import { COLORS, FONTS } from "../theme";

export const KeystrokePill: React.FC<{
  label: string;
  sublabel?: string;
  pressAge?: number; // frames since pressed (<0 = idle)
  accent?: "emerald" | "sky" | "neutral";
  opacity?: number;
}> = ({ label, sublabel, pressAge = -1, accent = "sky", opacity = 1 }) => {
  if (opacity <= 0.01) return null;

  const pressed = pressAge >= 0 && pressAge <= 9;
  const pressY = pressed
    ? interpolate(pressAge, [0, 3, 9], [0, 4, 0], { extrapolateRight: "clamp" })
    : 0;
  const scale = pressed
    ? interpolate(pressAge, [0, 3, 9], [1, 0.93, 1], { extrapolateRight: "clamp" })
    : 1;
  const flash = pressed
    ? interpolate(pressAge, [0, 2, 9], [0, 1, 0], { extrapolateRight: "clamp" })
    : 0;

  const glowColor =
    accent === "emerald"
      ? "rgba(16, 185, 129, 0.65)"
      : accent === "sky"
      ? "rgba(56, 189, 248, 0.65)"
      : "rgba(245, 242, 235, 0.35)";

  return (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        opacity,
        transform: `translateY(${pressY}px) scale(${scale})`,
        padding: "8px 16px",
        borderRadius: 11,
        background:
          "linear-gradient(180deg, rgba(38, 43, 58, 0.96) 0%, rgba(18, 21, 30, 0.98) 100%)",
        border: `1px solid ${
          flash > 0.25 ? glowColor : "rgba(245, 242, 235, 0.22)"
        }`,
        boxShadow:
          flash > 0.1
            ? `0 2px 0 rgba(0,0,0,0.85), 0 0 28px ${glowColor}, inset 0 1px 0 rgba(255,255,255,0.28)`
            : "0 5px 0 rgba(0,0,0,0.85), 0 12px 28px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.22)",
        fontFamily: FONTS.mono,
      }}
    >
      <span
        style={{
          fontSize: 18,
          fontWeight: 800,
          color: COLORS.warmBone,
        }}
      >
        {label}
      </span>
      {sublabel && (
        <span
          style={{
            fontSize: 12,
            fontWeight: 600,
            letterSpacing: "0.06em",
            color: COLORS.slateBody,
            textTransform: "uppercase",
          }}
        >
          {sublabel}
        </span>
      )}
    </div>
  );
};
