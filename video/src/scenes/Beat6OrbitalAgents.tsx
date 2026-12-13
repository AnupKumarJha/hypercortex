import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, DepthLayer } from "../components/CameraRig";
import { FilmAtmosphere, HyperCortexMonolith } from "../components/FilmAtmosphere";
import { KineticLine } from "../components/KineticType";
import { CAM_DOLLY, COLORS, FONTS, SNAP_SPRING, prog } from "../theme";

type Satellite = {
  name: string;
  role: string;
  x: number;
  y: number;
  z: number;
  delay: number;
};

const SATELLITES: Satellite[] = [
  { name: "Claude Code", role: "Anthropic CLI", x: 245, y: 690, z: -22, delay: 0 },
  { name: "Cursor", role: "AI Code Editor", x: 590, y: 775, z: 22, delay: 6 },
  { name: "Antigravity", role: "Agentic OS", x: 960, y: 820, z: 58, delay: 12 },
  { name: "Codex", role: "Terminal Agent", x: 1330, y: 775, z: 22, delay: 18 },
  { name: "Windsurf", role: "Cascade IDE", x: 1675, y: 690, z: -22, delay: 24 },
];

function evalCubic(
  p0: [number, number],
  p1: [number, number],
  p2: [number, number],
  p3: [number, number],
  t: number
): [number, number] {
  const u = 1 - t;
  const x =
    u * u * u * p0[0] +
    3 * u * u * t * p1[0] +
    3 * u * t * t * p2[0] +
    t * t * t * p3[0];
  const y =
    u * u * u * p0[1] +
    3 * u * u * t * p1[1] +
    3 * u * t * t * p2[1] +
    t * t * t * p3[1];
  return [x, y];
}

export const Beat6OrbitalAgents: React.FC<{
  durationInFrames?: number;
  fastMode?: boolean;
}> = ({ durationInFrames = 270, fastMode = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Camera: Majestic pull-back & tilt-up + slow orbital Y drift
  const reveal = prog(frame, 0, fastMode ? 14 : 42, CAM_DOLLY);
  const drift = prog(frame, fastMode ? 8 : 32, durationInFrames, CAM_DOLLY);

  const zoom = interpolate(reveal, [0, 1], [1.18, 1.0]);
  const rotX = interpolate(reveal, [0, 1], [22, 13]);
  const rotY = interpolate(drift, [0, 1], [-6.5, 6.5]);
  const camY = interpolate(reveal, [0, 1], [28, 0]);

  const coreSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: SNAP_SPRING,
  });
  const conduitDraw = prog(frame, fastMode ? 6 : 26, fastMode ? 24 : 68, CAM_DOLLY);

  // Beat-locked pulse cycle every 30 frames (2 beats @ 120 BPM) so packets are ALWAYS vividly in flight!
  const pulseStart = fastMode ? 14 : 56;
  const titleStart = fastMode ? 16 : 96;
  const exitOp = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const coreX = 960;
  const coreY = 448;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, opacity: exitOp }}>
      <FilmAtmosphere
        plate="obsidian"
        plateOpacity={0.72}
        darkGlaze={0.32}
        accentTint="emerald"
        durationInFrames={durationInFrames}
      />

      {/* Upper Monumental Sky Thesis: "One brain. Every agent." */}
      <div
        style={{
          position: "absolute",
          top: 74,
          left: 0,
          right: 0,
          display: "flex",
          alignItems: "baseline",
          justifyContent: "center",
          gap: 24,
          zIndex: 35,
        }}
      >
        <KineticLine
          frame={frame}
          start={titleStart}
          duration={18}
          style={{
            fontFamily: FONTS.display,
            fontSize: 78,
            fontWeight: 800,
            letterSpacing: "-0.045em",
            color: COLORS.warmBone,
          }}
        >
          One brain.
        </KineticLine>
        <KineticLine
          frame={frame}
          start={titleStart + 10}
          duration={20}
          trackTighten={false}
          style={{
            fontFamily: FONTS.serif,
            fontStyle: "italic",
            fontSize: 96,
            color: COLORS.emeraldCore,
            padding: "0 10px",
          }}
        >
          Every agent.
        </KineticLine>
      </div>

      <CameraRig zoom={zoom} rotX={rotX} rotY={rotY} y={camY}>
        {/* Layer -1: Perspective Orbital Horizon Rings */}
        <DepthLayer z={-140} style={{ pointerEvents: "none" }}>
          <svg width="1920" height="1080" viewBox="0 0 1920 1080">
            <ellipse
              cx="960"
              cy="660"
              rx="820"
              ry="230"
              fill="none"
              stroke="rgba(56, 189, 248, 0.14)"
              strokeWidth="1.5"
              strokeDasharray="6 10"
            />
            <ellipse
              cx="960"
              cy="660"
              rx="560"
              ry="155"
              fill="none"
              stroke="rgba(16, 185, 129, 0.16)"
              strokeWidth="1.5"
            />
          </svg>
        </DepthLayer>

        {/* Layer 0: Luminous Orbital Conduits + Live In-Flight "627 tok" Packets */}
        <DepthLayer z={0} style={{ pointerEvents: "none" }}>
          <svg width="1920" height="1080" viewBox="0 0 1920 1080">
            <defs>
              <linearGradient id="orbitalGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>

            {SATELLITES.map((sat, idx) => {
              const p0: [number, number] = [coreX, coreY + 72];
              const p1: [number, number] = [coreX, coreY + 210];
              const p2: [number, number] = [sat.x, sat.y - 160];
              const p3: [number, number] = [sat.x, sat.y - 54];
              const d = `M ${p0[0]} ${p0[1]} C ${p1[0]} ${p1[1]}, ${p2[0]} ${p2[1]}, ${p3[0]} ${p3[1]}`;

              // Traveling packet normalized progress [0..1] cycling smoothly every 38 frames
              // Extra phase stagger in fastMode + label gate past tight fan-out apex (>=0.26) prevents label collision!
              const stagger = fastMode ? idx * 8 + 4 : idx * 5;
              const rawPhase = ((frame - pulseStart - stagger) % 38) / 38;
              const showPacket = frame >= pulseStart && rawPhase >= 0;
              const tPacket = Math.max(0, Math.min(1, rawPhase));
              const showTag = showPacket && tPacket >= 0.26 && tPacket <= 0.93;
              const [px, py] = evalCubic(p0, p1, p2, p3, tPacket);

              return (
                <g key={sat.name}>
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(245, 242, 235, 0.08)"
                    strokeWidth="2"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke="url(#orbitalGrad)"
                    strokeWidth="2.8"
                    strokeDasharray="1100"
                    strokeDashoffset={interpolate(conduitDraw, [0, 1], [1100, 0])}
                    opacity={0.86}
                  />
                  {showPacket && (
                    <g>
                      <circle
                        cx={px}
                        cy={py}
                        r={12}
                        fill="rgba(52, 211, 153, 0.28)"
                      />
                      <circle
                        cx={px}
                        cy={py}
                        r={5.5}
                        fill="#F5F2EB"
                        stroke="#34D399"
                        strokeWidth="2.5"
                      />
                      {/* Micro "627 tok" Packet Tag */}
                      {showTag && (
                        <>
                          <rect
                            x={px - 34}
                            y={py - 28}
                            width={68}
                            height={20}
                            rx={6}
                            fill="rgba(7, 12, 16, 0.92)"
                            stroke="rgba(52, 211, 153, 0.65)"
                            strokeWidth="1"
                          />
                          <text
                            x={px}
                            y={py - 14.5}
                            textAnchor="middle"
                            fill="#34D399"
                            fontSize="11"
                            fontWeight="800"
                            fontFamily="JetBrains Mono, monospace"
                          >
                            627 tok
                          </text>
                        </>
                      )}
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
        </DepthLayer>

        {/* Layer +1: Central Glowing HyperCortex Core Monolith */}
        <DepthLayer z={50} style={{ pointerEvents: "none" }}>
          <div
            style={{
              position: "absolute",
              left: coreX - 275,
              top: coreY - 82,
              width: 550,
              transform: `scale(${interpolate(coreSpring, [0, 1], [0.88, 1])})`,
              borderRadius: 24,
              backgroundColor: "rgba(11, 15, 24, 0.95)",
              border: `1.5px solid ${COLORS.skyBorder}`,
              boxShadow:
                "0 36px 96px rgba(0,0,0,0.88), 0 0 82px rgba(56, 189, 248, 0.30), 0 0 42px rgba(16, 185, 129, 0.22), inset 0 1px 0 rgba(245,242,235,0.28)",
              padding: "24px 30px",
              display: "flex",
              alignItems: "center",
              gap: 22,
            }}
          >
            <HyperCortexMonolith size={72} glow />
            <div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 32,
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: COLORS.warmBone,
                }}
              >
                HyperCortex Core
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 600,
                  color: COLORS.slateBody,
                  marginTop: 4,
                }}
              >
                Local Git Vault &middot; Stdio &amp; HTTP MCP
              </div>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  marginTop: 10,
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: "rgba(16, 185, 129, 0.16)",
                  border: `1px solid ${COLORS.emeraldBorder}`,
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 800,
                  color: COLORS.emeraldCore,
                }}
              >
                ● 627 tok L0 &middot; Deterministic
              </div>
            </div>
          </div>
        </DepthLayer>

        {/* 5 Staggered 3D Agent Satellite Cards with Individual Z-Depth */}
        {SATELLITES.map((sat) => {
          const satOp = prog(
            frame,
            (fastMode ? 12 : 42) + sat.delay * (fastMode ? 0.3 : 1),
            (fastMode ? 24 : 62) + sat.delay * (fastMode ? 0.3 : 1),
            CAM_DOLLY
          );
          const synced = frame >= pulseStart + 18;
          return (
            <DepthLayer key={sat.name} z={sat.z} style={{ pointerEvents: "none" }}>
              <div
                style={{
                  position: "absolute",
                  left: sat.x - 145,
                  top: sat.y - 52,
                  width: 290,
                  opacity: satOp,
                  transform: `translateY(${interpolate(satOp, [0, 1], [24, 0])}px)`,
                  borderRadius: 18,
                  backgroundColor: "rgba(12, 16, 23, 0.94)",
                  border: `1.5px solid ${
                    synced ? COLORS.emeraldBorder : COLORS.borderHairline
                  }`,
                  boxShadow: synced
                    ? "0 24px 64px rgba(0,0,0,0.78), 0 0 38px rgba(16, 185, 129, 0.22), inset 0 1px 0 rgba(245,242,235,0.22)"
                    : "0 24px 64px rgba(0,0,0,0.75)",
                  padding: "20px 22px",
                  textAlign: "center",
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.display,
                    fontSize: 25,
                    fontWeight: 800,
                    letterSpacing: "-0.025em",
                    color: COLORS.warmBone,
                  }}
                >
                  {sat.name}
                </div>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12.5,
                    color: COLORS.slateBody,
                    marginTop: 4,
                  }}
                >
                  {sat.role}
                </div>
                <div
                  style={{
                    marginTop: 12,
                    fontFamily: FONTS.mono,
                    fontSize: 12.5,
                    fontWeight: 800,
                    color: synced ? COLORS.emeraldCore : COLORS.slateDim,
                  }}
                >
                  {synced ? "● SYNCED · 0.47 ms" : "CONNECTING MCP..."}
                </div>
              </div>
            </DepthLayer>
          );
        })}
      </CameraRig>
    </AbsoluteFill>
  );
};
