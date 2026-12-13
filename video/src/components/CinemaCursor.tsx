import React from "react";
import { interpolate } from "remotion";
import { COLORS, FONTS } from "../theme";

export type Point2D = { x: number; y: number };

export function quadBezier(p0: Point2D, p1: Point2D, p2: Point2D, t: number): Point2D {
  const u = 1 - t;
  return {
    x: u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x,
    y: u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y,
  };
}

export const CinemaCursor: React.FC<{
  x: number;
  y: number;
  vx?: number; // subtle bank rotation proportional to horizontal velocity
  clickAge?: number; // frames since click (< 0 if not clicked yet)
  rippleColor?: string;
  opacity?: number;
  dragCard?: {
    title: string;
    meta: string;
    opacity: number;
  };
}> = ({
  x,
  y,
  vx = 0,
  clickAge = -1,
  rippleColor = COLORS.emeraldCore,
  opacity = 1,
  dragCard,
}) => {
  if (opacity <= 0.005) return null;

  const bankDeg = Math.max(-7, Math.min(7, vx * 0.14));

  // Click squish (frames 0..8 after click)
  const clickScale =
    clickAge >= 0 && clickAge <= 10
      ? interpolate(clickAge, [0, 3, 10], [1, 0.8, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 1;

  // Concentric ripple (frames 0..18 after click)
  const showRipple = clickAge >= 0 && clickAge <= 18;
  const rippleRadius = showRipple
    ? interpolate(clickAge, [0, 18], [8, 52], { extrapolateRight: "clamp" })
    : 0;
  const rippleOp = showRipple
    ? interpolate(clickAge, [0, 4, 18], [0, 0.9, 0], { extrapolateRight: "clamp" })
    : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        opacity,
        pointerEvents: "none",
        zIndex: 80,
      }}
    >
      {/* Expanding Click Ripple */}
      {showRipple && (
        <div
          style={{
            position: "absolute",
            left: -rippleRadius,
            top: -rippleRadius,
            width: rippleRadius * 2,
            height: rippleRadius * 2,
            borderRadius: 999,
            border: `2.5px solid ${rippleColor}`,
            boxShadow: `0 0 24px ${rippleColor}`,
            opacity: rippleOp,
          }}
        />
      )}

      {/* Optional Dragged File Ghost Card */}
      {dragCard && dragCard.opacity > 0.01 && (
        <div
          style={{
            position: "absolute",
            left: 24,
            top: 22,
            opacity: dragCard.opacity,
            transform: `rotate(${-3.5 + bankDeg * 0.45}deg)`,
            padding: "12px 18px",
            borderRadius: 12,
            backgroundColor: "rgba(22, 16, 20, 0.95)",
            border: `1.5px solid ${COLORS.vermilionBorder}`,
            boxShadow:
              "0 24px 60px rgba(0,0,0,0.75), 0 0 36px rgba(255,69,58,0.22)",
            whiteSpace: "nowrap",
            display: "flex",
            alignItems: "center",
            gap: 12,
          }}
        >
          <div
            style={{
              width: 30,
              height: 36,
              borderRadius: 6,
              backgroundColor: "rgba(255, 69, 58, 0.18)",
              border: "1px solid rgba(255, 69, 58, 0.45)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontFamily: FONTS.mono,
              fontSize: 11,
              fontWeight: 800,
              color: COLORS.vermilion,
            }}
          >
            MD
          </div>
          <div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.warmBone,
              }}
            >
              {dragCard.title}
            </div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.vermilion,
                marginTop: 2,
              }}
            >
              {dragCard.meta}
            </div>
          </div>
        </div>
      )}

      {/* Crisp High-DPI macOS Vector Cursor */}
      <svg
        width="36"
        height="42"
        viewBox="0 0 28 34"
        fill="none"
        style={{
          transform: `scale(${clickScale}) rotate(${bankDeg}deg)`,
          transformOrigin: "2px 2px",
          filter: "drop-shadow(0 8px 14px rgba(0, 0, 0, 0.72))",
        }}
      >
        <path
          d="M2.5 2L2.5 27.5L8.6 21.6L13.3 31.2L17.4 29.2L12.7 19.7L21.5 19.7L2.5 2Z"
          fill="#0B0D12"
          stroke="#F5F2EB"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
