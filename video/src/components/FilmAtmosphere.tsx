import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { COLORS } from "../theme";

export type PlateName = "vermilion" | "obsidian" | "emerald";

const PLATE_FILES: Record<PlateName, string> = {
  vermilion: "plates/plate-vermilion-tension.jpg",
  obsidian: "plates/plate-obsidian-stage.jpg",
  emerald: "plates/plate-emerald-horizon.jpg",
};

export const FilmAtmosphere: React.FC<{
  plate: PlateName;
  plateOpacity?: number;
  plateScaleFrom?: number;
  plateScaleTo?: number;
  durationInFrames?: number;
  panX?: [number, number];
  panY?: [number, number];
  accentTint?: "vermilion" | "emerald" | "sky" | "neutral";
  sweepProgress?: number; // 0..1 optional volumetric diagonal light sweep
  grainOpacity?: number;
  vignetteStrength?: number;
  darkGlaze?: number;
}> = ({
  plate,
  plateOpacity = 0.62,
  plateScaleFrom = 1.04,
  plateScaleTo = 1.11,
  durationInFrames = 240,
  panX = [-14, 14],
  panY = [6, -8],
  accentTint = "neutral",
  sweepProgress,
  grainOpacity = 0.032,
  vignetteStrength = 0.68,
  darkGlaze = 0.36,
}) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scale = interpolate(t, [0, 1], [plateScaleFrom, plateScaleTo]);
  const tx = interpolate(t, [0, 1], panX);
  const ty = interpolate(t, [0, 1], panY);

  // Continuous gentle ambient anamorphic drift
  const ambientDrift = interpolate(frame, [0, Math.max(1, durationInFrames)], [-220, 260]);

  const tintGradient =
    accentTint === "vermilion"
      ? "radial-gradient(1080px 560px at 50% 10%, rgba(255, 69, 58, 0.22), transparent 68%)"
      : accentTint === "emerald"
      ? "radial-gradient(1060px 620px at 50% 42%, rgba(16, 185, 129, 0.16), transparent 68%)"
      : accentTint === "sky"
      ? "radial-gradient(1120px 600px at 50% 24%, rgba(56, 189, 248, 0.15), transparent 68%)"
      : "radial-gradient(1120px 560px at 45% 20%, rgba(245, 242, 235, 0.05), transparent 70%)";

  const sweepX =
    sweepProgress !== undefined
      ? interpolate(sweepProgress, [0, 1], [-480, 2240])
      : 0;
  const sweepOp =
    sweepProgress !== undefined
      ? interpolate(sweepProgress, [0, 0.2, 0.8, 1], [0, 1, 1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      : 0;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgObsidian,
        overflow: "hidden",
        pointerEvents: "none",
      }}
    >
      {/* 35mm Architectural Studio Lighting Plate with Ken Burns Parallax */}
      <Img
        src={staticFile(PLATE_FILES[plate])}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          objectFit: "cover",
          opacity: plateOpacity,
          transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})`,
        }}
      />

      {/* Atmospheric Dark Glaze so Glass & Bone Type Command Contrast */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `rgba(5, 6, 8, ${darkGlaze})`,
        }}
      />

      {/* Subtle Color Temperature Key Light */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: tintGradient,
        }}
      />

      {/* Ambient Drifting Volumetric Ray */}
      <div
        style={{
          position: "absolute",
          top: -280,
          left: 560 + ambientDrift,
          width: 420,
          height: 1640,
          transform: "rotate(-20deg)",
          background:
            accentTint === "vermilion"
              ? "linear-gradient(90deg, transparent, rgba(255,69,58,0.06), transparent)"
              : "linear-gradient(90deg, transparent, rgba(56,189,248,0.065), rgba(16,185,129,0.055), transparent)",
          filter: "blur(46px)",
        }}
      />

      {/* Active Hero Volumetric Sweep (when triggered) */}
      {sweepProgress !== undefined && sweepOp > 0.005 && (
        <div
          style={{
            position: "absolute",
            top: -320,
            left: sweepX,
            width: 360,
            height: 1720,
            transform: "rotate(-22deg)",
            background:
              "linear-gradient(90deg, transparent 0%, rgba(56,189,248,0.18) 38%, rgba(52,211,153,0.22) 60%, transparent 100%)",
            filter: "blur(34px)",
            opacity: sweepOp,
          }}
        />
      )}

      {/* Optical Cinema Vignette */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `radial-gradient(ellipse 78% 72% at 50% 48%, transparent 48%, rgba(0, 0, 0, ${vignetteStrength}) 100%)`,
        }}
      />

      {/* 35mm Subtle Film Grain Overlay */}
      {grainOpacity > 0 && (
        <svg
          width="1920"
          height="1080"
          style={{
            position: "absolute",
            inset: 0,
            opacity: grainOpacity,
            mixBlendMode: "overlay",
          }}
        >
          <filter id={`filmGrain-${plate}`}>
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.82"
              numOctaves="2"
              seed={Math.floor(frame / 2) % 97}
            />
          </filter>
          <rect width="1920" height="1080" filter={`url(#filmGrain-${plate})`} />
        </svg>
      )}
    </AbsoluteFill>
  );
};

export const HyperCortexMonolith: React.FC<{
  size?: number;
  glow?: boolean;
  sheenProgress?: number;
}> = ({ size = 92, glow = true, sheenProgress }) => {
  const radius = Math.round(size * 0.24);
  const sheenX =
    sheenProgress !== undefined
      ? interpolate(sheenProgress, [0, 1], [-size * 1.4, size * 1.6])
      : -size * 2;

  return (
    <div
      style={{
        position: "relative",
        width: size,
        height: size,
        borderRadius: radius,
        background: "linear-gradient(155deg, #212531 0%, #0D1017 58%, #07090D 100%)",
        border: "1px solid rgba(245, 242, 235, 0.22)",
        boxShadow: glow
          ? "0 0 64px rgba(16, 185, 129, 0.28), 0 0 36px rgba(56, 189, 248, 0.22), 0 20px 50px rgba(0,0,0,0.78), inset 0 1px 0 rgba(245,242,235,0.34)"
          : "0 14px 36px rgba(0,0,0,0.65), inset 0 1px 0 rgba(245,242,235,0.22)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        overflow: "hidden",
        flexShrink: 0,
      }}
    >
      {/* 1px Specular Rim Top */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: Math.round(size * 0.16),
          right: Math.round(size * 0.16),
          height: 1.5,
          background: COLORS.glassRimTop,
        }}
      />

      {/* Specular Glare Pass */}
      {sheenProgress !== undefined && (
        <div
          style={{
            position: "absolute",
            top: -size * 0.4,
            left: sheenX,
            width: size * 0.45,
            height: size * 1.8,
            transform: "rotate(-22deg)",
            background:
              "linear-gradient(90deg, transparent, rgba(245,242,235,0.35), transparent)",
            pointerEvents: "none",
          }}
        />
      )}

      <svg
        width={Math.round(size * 0.7)}
        height={Math.round(size * 0.7)}
        viewBox="0 0 32 32"
        fill="none"
      >
        <path
          d="M7.4 6.4H11.6V14H20.4V6.4H24.6V25.6H20.4V17.7H11.6V25.6H7.4V6.4Z"
          fill="#F5F2EB"
        />
        <circle cx="26.2" cy="5.8" r="3.2" fill="#10B981" />
      </svg>
    </div>
  );
};
