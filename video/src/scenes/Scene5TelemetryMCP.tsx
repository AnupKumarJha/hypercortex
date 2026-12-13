import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HyperCortexMark } from "../components/StudioFrame";
import { COLORS, EASE_OUT_EXPO, FONTS, fadeOut, progress } from "../theme";

const CLIENTS = [
  { name: "Claude Code", role: "Anthropic CLI", x: 160 },
  { name: "Cursor", role: "AI Code Editor", x: 500 },
  { name: "Antigravity", role: "Agentic OS", x: 840 },
  { name: "Codex", role: "Terminal Agent", x: 1180 },
  { name: "Windsurf", role: "Cascade IDE", x: 1520 },
];

export const Scene5TelemetryMCP: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // 3 stat tiles stagger in (frames 0..42)
  const tile1 = progress(frame, 0, 22, EASE_OUT_EXPO);
  const tile2 = progress(frame, 8, 30, EASE_OUT_EXPO);
  const tile3 = progress(frame, 16, 38, EASE_OUT_EXPO);

  // Number animations
  const numProg = progress(frame, 6, 48, EASE_OUT_EXPO);
  const latencyVal = interpolate(numProg, [0, 1], [12.4, 0.49]);
  const ciCount = Math.round(interpolate(numProg, [0, 1], [0, 44]));

  // Central MCP Hub + Beams + Clients
  const hubSpring = spring({
    frame: Math.max(0, frame - 32),
    fps,
    config: { damping: 16, stiffness: 170, mass: 0.8 },
  });
  const hubOp = progress(frame, 32, 48);
  const beamDraw = progress(frame, 44, 82, EASE_OUT_EXPO);
  const clientsOp = progress(frame, 66, 92, EASE_OUT_EXPO);

  // Traveling photon pulse offset along SVG paths (strictly frame-driven)
  const pulseOffset = -(frame * 7.5);

  const exitOp = fadeOut(frame, 181, 195);

  const svgWidth = 1680;
  const hubX = svgWidth / 2; // 840

  return (
    <AbsoluteFill
      style={{
        padding: "96px 120px 128px 120px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: exitOp,
      }}
    >
      {/* 3 Enterprise Telemetry Stat Tiles */}
      <div
        style={{
          width: 1680,
          display: "grid",
          gridTemplateColumns: "1fr 1fr 1fr",
          gap: 28,
          marginBottom: 44,
        }}
      >
        {[
          {
            prog: tile1,
            value: `${latencyVal.toFixed(2)} ms`,
            title: "1,000-fact p50",
            sub: "Deterministic local BM25 + bi-temporal graph",
            accent: "#60A5FA",
            bar: "linear-gradient(90deg, #2F80ED, #60A5FA)",
            glow: "rgba(47, 128, 237, 0.16)",
            border: COLORS.cobaltBorder,
          },
          {
            prog: tile2,
            value: `${ciCount} / 44`,
            title: "Adversarial Context CI",
            sub: "Prompt injection, stale fact & PII regression gate",
            accent: COLORS.emeraldBright,
            bar: "linear-gradient(90deg, #059669, #34D399)",
            glow: "rgba(16, 185, 129, 0.16)",
            border: COLORS.emeraldBorder,
          },
          {
            prog: tile3,
            value: "0",
            title: "npm dependencies",
            sub: "Pure Node ESM · zero supply-chain bloat",
            accent: "#FBBF24",
            bar: "linear-gradient(90deg, #D97706, #FBBF24)",
            glow: "rgba(245, 158, 11, 0.14)",
            border: COLORS.amberBorder,
          },
        ].map((tile, idx) => (
          <div
            key={idx}
            style={{
              opacity: tile.prog,
              transform: `translateY(${interpolate(tile.prog, [0, 1], [26, 0])}px)`,
              borderRadius: 22,
              backgroundColor: "rgba(18, 20, 27, 0.94)",
              border: `1px solid ${tile.border}`,
              boxShadow: `0 24px 64px rgba(0,0,0,0.55), 0 0 60px ${tile.glow}, inset 0 1px 0 rgba(255,255,255,0.08)`,
              padding: "28px 32px 26px 32px",
              position: "relative",
              overflow: "hidden",
            }}
          >
            {/* Top accent hairline */}
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                height: 3,
                background: tile.bar,
              }}
            />
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 64,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: tile.accent,
                lineHeight: 1.05,
                fontVariantNumeric: "tabular-nums",
                marginBottom: 10,
              }}
            >
              {tile.value}
            </div>
            <div
              style={{
                fontSize: 25,
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: COLORS.textPrimary,
                marginBottom: 6,
              }}
            >
              {tile.title}
            </div>
            <div
              style={{
                fontSize: 16,
                fontWeight: 500,
                color: COLORS.textSecondary,
              }}
            >
              {tile.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Universal MCP Architecture Hub + Animated SVG Beams */}
      <div
        style={{
          width: 1680,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        {/* Central Glowing MCP Hub */}
        <div
          style={{
            opacity: hubOp,
            transform: `scale(${interpolate(hubSpring, [0, 1], [0.88, 1])})`,
            display: "flex",
            alignItems: "center",
            gap: 18,
            padding: "16px 34px",
            borderRadius: 18,
            backgroundColor: "rgba(18, 22, 34, 0.96)",
            border: "1.5px solid rgba(47, 128, 237, 0.65)",
            boxShadow:
              "0 0 60px rgba(47, 128, 237, 0.34), 0 0 28px rgba(16, 185, 129, 0.2), inset 0 1px 0 rgba(255,255,255,0.16)",
            zIndex: 2,
          }}
        >
          <HyperCortexMark size={44} glow />
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div
              style={{
                fontSize: 27,
                fontWeight: 800,
                letterSpacing: "-0.025em",
                color: COLORS.textPrimary,
              }}
            >
              HyperCortex MCP
            </div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 600,
                color: COLORS.emeraldBright,
              }}
            >
              8 tools · stdio JSON-RPC 2.0 · 100% local
            </div>
          </div>
        </div>

        {/* Crisp SVG Connecting Beams with Traveling Photons */}
        <svg
          width={svgWidth}
          height={138}
          viewBox={`0 0 ${svgWidth} 138`}
          style={{ display: "block", overflow: "visible" }}
        >
          <defs>
            <linearGradient id="beamGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2F80ED" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.95" />
            </linearGradient>
          </defs>
          {CLIENTS.map((client, idx) => {
            const pathD = `M ${hubX} 0 C ${hubX} 68, ${client.x} 58, ${client.x} 138`;
            const pathLen = 900;
            const dashOffset = interpolate(beamDraw, [0, 1], [pathLen, 0]);
            return (
              <g key={client.name}>
                {/* Base architectural guide curve */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="rgba(255,255,255,0.10)"
                  strokeWidth="2"
                />
                {/* Illuminated gradient curve */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="url(#beamGrad)"
                  strokeWidth="2.6"
                  strokeDasharray={pathLen}
                  strokeDashoffset={dashOffset}
                  opacity={0.82}
                />
                {/* Traveling data photon */}
                {beamDraw > 0.6 && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke="#A7F3D0"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray="24 280"
                    strokeDashoffset={pulseOffset - idx * 45}
                    opacity={interpolate(beamDraw, [0.6, 1], [0, 0.95])}
                  />
                )}
                {/* Endpoint terminal dot */}
                <circle
                  cx={client.x}
                  cy={136}
                  r={5}
                  fill="#10B981"
                  opacity={clientsOp}
                />
              </g>
            );
          })}
        </svg>

        {/* 5 Universal Agent Client Cards */}
        <div
          style={{
            width: 1680,
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: 20,
          }}
        >
          {CLIENTS.map((client, idx) => {
            const itemProg = progress(
              frame,
              64 + idx * 5,
              86 + idx * 5,
              EASE_OUT_EXPO
            );
            return (
              <div
                key={client.name}
                style={{
                  opacity: itemProg,
                  transform: `translateY(${interpolate(itemProg, [0, 1], [18, 0])}px)`,
                  borderRadius: 16,
                  backgroundColor: "rgba(18, 21, 28, 0.94)",
                  border: `1px solid ${COLORS.borderDarkStrong}`,
                  boxShadow:
                    "0 14px 36px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08)",
                  padding: "20px 18px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  textAlign: "center",
                  gap: 6,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span
                    style={{
                      width: 9,
                      height: 9,
                      borderRadius: 999,
                      backgroundColor: COLORS.emerald,
                      boxShadow: "0 0 10px rgba(16, 185, 129, 0.9)",
                    }}
                  />
                  <span
                    style={{
                      fontSize: 22,
                      fontWeight: 700,
                      letterSpacing: "-0.02em",
                      color: COLORS.textPrimary,
                    }}
                  >
                    {client.name}
                  </span>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 500,
                    color: COLORS.textMuted,
                  }}
                >
                  {client.role}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
