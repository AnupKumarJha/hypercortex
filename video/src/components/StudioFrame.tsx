import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FONTS } from "../theme";

type Mood = "crimson" | "cobalt" | "emerald" | "dual";

export const HyperCortexMark: React.FC<{
  size?: number;
  glow?: boolean;
}> = ({ size = 44, glow = false }) => {
  const radius = Math.round(size * 0.24);
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: "linear-gradient(155deg, #232632 0%, #11131A 100%)",
        border: "1px solid rgba(255, 255, 255, 0.16)",
        boxShadow: glow
          ? "0 0 42px rgba(47, 128, 237, 0.34), 0 12px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.18)"
          : "0 6px 20px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.14)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
      }}
    >
      <svg
        width={Math.round(size * 0.72)}
        height={Math.round(size * 0.72)}
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M7.5 6.5H11.6V14.1H20.4V6.5H24.5V25.5H20.4V17.7H11.6V25.5H7.5V6.5Z"
          fill="#FFFFFF"
        />
        <circle cx="26.2" cy="5.8" r="3.1" fill="#10B981" />
      </svg>
    </div>
  );
};

export const StudioBackdrop: React.FC<{
  mood: Mood;
  showChrome?: boolean;
  chapterLabel?: string;
  chapterIndex?: string;
  totalFrames?: number;
}> = ({
  mood,
  showChrome = true,
  chapterLabel = "",
  chapterIndex = "01",
  totalFrames = 1200,
}) => {
  const frame = useCurrentFrame();

  const conePrimary =
    mood === "crimson"
      ? "rgba(239, 68, 68, 0.18)"
      : mood === "emerald"
      ? "rgba(16, 185, 129, 0.17)"
      : mood === "dual"
      ? "rgba(47, 128, 237, 0.14)"
      : "rgba(47, 128, 237, 0.19)";

  const coneSecondary =
    mood === "crimson"
      ? "rgba(245, 158, 11, 0.08)"
      : mood === "emerald"
      ? "rgba(47, 128, 237, 0.11)"
      : "rgba(16, 185, 129, 0.12)";

  const progressPct = interpolate(frame, [0, totalFrames], [0, 100], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Subtle ambient drift of radial light cone (strictly frame-driven)
  const driftX = Math.sin(frame / 75) * 32;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bg,
        overflow: "hidden",
        fontFamily: FONTS.sans,
      }}
    >
      {/* Radial Studio Light Cone */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            mood === "dual"
              ? `radial-gradient(640px 520px at 26% 36%, rgba(239, 68, 68, 0.13), transparent 72%), radial-gradient(720px 560px at 74% 36%, rgba(16, 185, 129, 0.15), transparent 72%), radial-gradient(880px 360px at 50% 0%, rgba(47, 128, 237, 0.11), transparent 70%)`
              : `radial-gradient(1080px 620px at calc(50% + ${driftX}px) -8%, ${conePrimary}, transparent 68%), radial-gradient(760px 480px at 50% 106%, ${coneSecondary}, transparent 72%)`,
        }}
      />

      {/* Crisp 1px Architectural Studio Grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,1) 35%, rgba(0,0,0,0.18) 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 84% 78% at 50% 48%, rgba(0,0,0,1) 35%, rgba(0,0,0,0.18) 100%)",
        }}
      />

      {/* Subtle architectural corner registration marks */}
      <svg
        width="1920"
        height="1080"
        viewBox="0 0 1920 1080"
        style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
      >
        <g stroke="rgba(255,255,255,0.12)" strokeWidth="1">
          <path d="M56 76 V56 H76" fill="none" />
          <path d="M1864 76 V56 H1844" fill="none" />
          <path d="M56 1004 V1024 H76" fill="none" />
          <path d="M1864 1004 V1024 H1844" fill="none" />
        </g>
      </svg>

      {showChrome && (
        <>
          {/* Ultra-thin top timeline rail */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 3,
              backgroundColor: "rgba(255,255,255,0.06)",
            }}
          >
            <div
              style={{
                width: `${progressPct}%`,
                height: "100%",
                background:
                  mood === "crimson"
                    ? "linear-gradient(90deg, #EF4444 0%, #F59E0B 100%)"
                    : "linear-gradient(90deg, #2F80ED 0%, #10B981 100%)",
              }}
            />
          </div>

          {/* Top Telemetry Strip */}
          <div
            style={{
              position: "absolute",
              top: 26,
              left: 84,
              right: 84,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <HyperCortexMark size={30} />
              <span
                style={{
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  color: COLORS.textPrimary,
                }}
              >
                HyperCortex
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 500,
                  color: COLORS.textMuted,
                  padding: "3px 9px",
                  borderRadius: 999,
                  border: `1px solid ${COLORS.borderDark}`,
                  backgroundColor: "rgba(255,255,255,0.03)",
                }}
              >
                CONTEXT OS · v0.1
              </span>
            </div>

            {chapterLabel ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  padding: "6px 14px",
                  borderRadius: 999,
                  border: `1px solid ${COLORS.borderDark}`,
                  backgroundColor: "rgba(18, 20, 27, 0.78)",
                }}
              >
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 600,
                    color: mood === "crimson" ? COLORS.crimsonBright : COLORS.emeraldBright,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {chapterIndex}
                </span>
                <span
                  style={{
                    width: 1,
                    height: 12,
                    backgroundColor: "rgba(255,255,255,0.14)",
                  }}
                />
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 500,
                    letterSpacing: "0.06em",
                    color: COLORS.textSecondary,
                  }}
                >
                  {chapterLabel}
                </span>
              </div>
            ) : null}
          </div>
        </>
      )}
    </AbsoluteFill>
  );
};
