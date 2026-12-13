import React from "react";
import { interpolate } from "remotion";
import { COLORS, FONTS } from "../theme";

export const GlassWindow: React.FC<{
  width: number;
  height?: number;
  title?: string;
  rightSlot?: React.ReactNode;
  accent?: "neutral" | "vermilion" | "emerald" | "sky";
  sheenProgress?: number; // 0..1 diagonal glare stripe across glass
  activeTrafficLights?: boolean;
  children: React.ReactNode;
  style?: React.CSSProperties;
}> = ({
  width,
  height,
  title,
  rightSlot,
  accent = "neutral",
  sheenProgress,
  activeTrafficLights = true,
  children,
  style,
}) => {
  const borderColor =
    accent === "vermilion"
      ? COLORS.vermilionBorder
      : accent === "emerald"
      ? COLORS.emeraldBorder
      : accent === "sky"
      ? COLORS.skyBorder
      : COLORS.borderHairline;

  const rimGlow =
    accent === "vermilion"
      ? "0 48px 120px rgba(0,0,0,0.86), 0 0 90px rgba(255, 69, 58, 0.16)"
      : accent === "emerald"
      ? "0 48px 120px rgba(0,0,0,0.86), 0 0 90px rgba(16, 185, 129, 0.18)"
      : accent === "sky"
      ? "0 48px 120px rgba(0,0,0,0.86), 0 0 90px rgba(56, 189, 248, 0.16)"
      : "0 48px 120px rgba(0,0,0,0.84), 0 12px 32px rgba(0,0,0,0.58)";

  const sheenX =
    sheenProgress !== undefined
      ? interpolate(sheenProgress, [0, 1], [-360, width + 360])
      : -500;

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        borderRadius: 20,
        backgroundColor: COLORS.glassChassis,
        border: `1px solid ${borderColor}`,
        boxShadow: rimGlow,
        backdropFilter: "blur(22px)",
        WebkitBackdropFilter: "blur(22px)",
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        ...style,
      }}
    >
      {/* 1px Top Specular Hardware Rim Highlight */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 24,
          right: 24,
          height: 1.5,
          background:
            accent === "emerald"
              ? "linear-gradient(90deg, transparent 5%, rgba(52,211,153,0.65) 50%, transparent 95%)"
              : accent === "vermilion"
              ? "linear-gradient(90deg, transparent 5%, rgba(255,69,58,0.65) 50%, transparent 95%)"
              : accent === "sky"
              ? "linear-gradient(90deg, transparent 5%, rgba(56,189,248,0.65) 50%, transparent 95%)"
              : COLORS.glassRimTop,
          pointerEvents: "none",
          zIndex: 20,
        }}
      />

      {/* Animated Diagonal Specular Glare Sheen */}
      {sheenProgress !== undefined && (
        <div
          style={{
            position: "absolute",
            top: -180,
            left: sheenX,
            width: 210,
            height: (height ?? 860) + 360,
            transform: "rotate(-20deg)",
            background:
              "linear-gradient(90deg, transparent, rgba(245, 242, 235, 0.075), transparent)",
            pointerEvents: "none",
            zIndex: 18,
          }}
        />
      )}

      {/* Authentic macOS Window Titlebar */}
      {title !== undefined && (
        <div
          style={{
            height: 46,
            padding: "0 20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            backgroundColor: "rgba(18, 21, 30, 0.88)",
            borderBottom: "1px solid rgba(245, 242, 235, 0.08)",
            flexShrink: 0,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            {[
              activeTrafficLights ? "rgba(255, 95, 86, 0.86)" : "rgba(255,255,255,0.16)",
              activeTrafficLights ? "rgba(255, 189, 46, 0.86)" : "rgba(255,255,255,0.16)",
              activeTrafficLights ? "rgba(39, 201, 63, 0.86)" : "rgba(255,255,255,0.16)",
            ].map((dot, idx) => (
              <span
                key={idx}
                style={{
                  width: 11.5,
                  height: 11.5,
                  borderRadius: 999,
                  backgroundColor: dot,
                }}
              />
            ))}
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 13.5,
              fontWeight: 500,
              color: COLORS.slateBody,
              letterSpacing: "0.01em",
            }}
          >
            {title}
          </div>

          <div style={{ minWidth: 64, display: "flex", justifyContent: "flex-end" }}>
            {rightSlot}
          </div>
        </div>
      )}

      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column" }}>
        {children}
      </div>
    </div>
  );
};
