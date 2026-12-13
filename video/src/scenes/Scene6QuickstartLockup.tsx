import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HyperCortexMark } from "../components/StudioFrame";
import { COLORS, EASE_OUT_EXPO, FONTS, progress } from "../theme";

const COMMAND = "npx hypercortex-os init";

const CHECKS = [
  {
    label: "L0 Core RAM (627 tok)",
    meta: "compiled deterministic agent boot context (-90.6%)",
    start: 42,
  },
  {
    label: "Git Vault",
    meta: "bi-temporal ledger initialized · commit cb45473",
    start: 50,
  },
  {
    label: "8-Tool Stdio MCP",
    meta: "ready for Claude Code · Cursor · Antigravity · Codex · Windsurf",
    start: 58,
  },
];

export const Scene6QuickstartLockup: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Part A: Terminal Quickstart (frames 0..98)
  const termIn = progress(frame, 0, 16, EASE_OUT_EXPO);
  const termOut = interpolate(frame, [84, 102], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const termOp = Math.min(termIn, termOut);
  const termScale = interpolate(frame, [84, 102], [1, 0.95], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Strict string-slicing typewriter (frames 8..42)
  const typedCount = Math.floor(
    interpolate(frame, [8, 42], [0, COMMAND.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const typedText = COMMAND.slice(0, typedCount);
  const showCursor = frame < 46 && Math.floor(frame / 7) % 2 === 0;

  // Part B: Iconic Brand Lockup End Slate (frames 90..180)
  const slateProg = progress(frame, 90, 118, EASE_OUT_EXPO);
  const slateSpring = spring({
    frame: Math.max(0, frame - 90),
    fps,
    config: { damping: 18, stiffness: 120, mass: 0.9 },
  });
  const slateScale = interpolate(slateSpring, [0, 1], [0.9, 1]);
  const repoProg = progress(frame, 112, 134, EASE_OUT_EXPO);

  return (
    <AbsoluteFill>
      {/* PART A: macOS Terminal Quickstart */}
      {frame <= 104 && (
        <AbsoluteFill
          style={{
            padding: "110px 140px 136px 140px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: termOp,
            transform: `scale(${termScale})`,
          }}
        >
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 15,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: COLORS.emeraldBright,
              textTransform: "uppercase",
              marginBottom: 14,
            }}
          >
            60-Second Zero-Config Quickstart
          </div>

          <div
            style={{
              width: 1280,
              borderRadius: 22,
              backgroundColor: "#0D0F15",
              border: "1px solid rgba(255, 255, 255, 0.14)",
              boxShadow:
                "0 36px 100px rgba(0, 0, 0, 0.72), 0 0 80px rgba(47, 128, 237, 0.16), inset 0 1px 0 rgba(255,255,255,0.1)",
              overflow: "hidden",
            }}
          >
            {/* macOS Window Titlebar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "16px 24px",
                backgroundColor: "#151822",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div style={{ display: "flex", gap: 10 }}>
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 999,
                    backgroundColor: "#FF5F56",
                  }}
                />
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 999,
                    backgroundColor: "#FFBD2E",
                  }}
                />
                <span
                  style={{
                    width: 14,
                    height: 14,
                    borderRadius: 999,
                    backgroundColor: "#27C93F",
                  }}
                />
              </div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 500,
                  color: COLORS.textMuted,
                }}
              >
                zsh — ~/velagrid-agent-vault
              </span>
              <span style={{ width: 54 }} />
            </div>

            {/* Terminal Body */}
            <div style={{ padding: "36px 40px 42px 40px" }}>
              {/* Typed Command Line */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  fontFamily: FONTS.mono,
                  fontSize: 38,
                  fontWeight: 700,
                  letterSpacing: "-0.02em",
                  marginBottom: 34,
                }}
              >
                <span style={{ color: COLORS.emeraldBright, marginRight: 18 }}>
                  $
                </span>
                <span style={{ color: COLORS.textPrimary }}>{typedText}</span>
                {showCursor && (
                  <span
                    style={{
                      display: "inline-block",
                      width: 18,
                      height: 38,
                      backgroundColor: "#60A5FA",
                      marginLeft: 6,
                      borderRadius: 2,
                    }}
                  />
                )}
              </div>

              {/* Instant Checkmarks */}
              <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                {CHECKS.map((item, idx) => {
                  const p = progress(frame, item.start, item.start + 12, EASE_OUT_EXPO);
                  return (
                    <div
                      key={idx}
                      style={{
                        opacity: p,
                        transform: `translateX(${interpolate(p, [0, 1], [-18, 0])}px)`,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "16px 22px",
                        borderRadius: 14,
                        backgroundColor: "rgba(16, 185, 129, 0.08)",
                        border: "1px solid rgba(16, 185, 129, 0.28)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 24,
                            fontWeight: 800,
                            color: COLORS.emeraldBright,
                          }}
                        >
                          ✓
                        </span>
                        <span
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 23,
                            fontWeight: 700,
                            color: COLORS.textPrimary,
                          }}
                        >
                          {item.label}
                        </span>
                      </div>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 16,
                          fontWeight: 500,
                          color: COLORS.textSecondary,
                        }}
                      >
                        {item.meta}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </AbsoluteFill>
      )}

      {/* PART B: Iconic HyperCortex End Slate */}
      {frame >= 88 && (
        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            opacity: slateProg,
            transform: `scale(${slateScale})`,
            padding: "80px 120px",
          }}
        >
          {/* Subtle Aura behind Hero Badge */}
          <div
            style={{
              position: "relative",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            <div
              style={{
                position: "absolute",
                width: 680,
                height: 440,
                top: -110,
                borderRadius: 999,
                background:
                  "radial-gradient(ellipse at center, rgba(47, 128, 237, 0.22) 0%, rgba(16, 185, 129, 0.14) 42%, transparent 70%)",
                filter: "blur(32px)",
                pointerEvents: "none",
              }}
            />

            <HyperCortexMark size={116} glow />

            <div
              style={{
                marginTop: 30,
                fontSize: 94,
                fontWeight: 800,
                letterSpacing: "-0.045em",
                lineHeight: 1.02,
                color: COLORS.textPrimary,
              }}
            >
              HyperCortex
            </div>

            <div
              style={{
                marginTop: 20,
                fontSize: 34,
                fontWeight: 600,
                letterSpacing: "-0.02em",
                color: COLORS.textSecondary,
              }}
            >
              HyperCortex ·{" "}
              <span style={{ color: COLORS.emeraldBright, fontWeight: 700 }}>
                Open-Source MIT
              </span>
            </div>

            {/* GitHub Repo Pill */}
            <div
              style={{
                marginTop: 40,
                opacity: repoProg,
                transform: `translateY(${interpolate(repoProg, [0, 1], [16, 0])}px)`,
                display: "flex",
                alignItems: "center",
                gap: 16,
                padding: "18px 36px",
                borderRadius: 16,
                backgroundColor: "rgba(255, 255, 255, 0.05)",
                border: "1px solid rgba(255, 255, 255, 0.18)",
                boxShadow: "0 20px 60px rgba(0, 0, 0, 0.55)",
              }}
            >
              <span
                style={{
                  width: 11,
                  height: 11,
                  borderRadius: 999,
                  backgroundColor: COLORS.emerald,
                  boxShadow: "0 0 12px #10B981",
                }}
              />
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 30,
                  fontWeight: 700,
                  letterSpacing: "-0.015em",
                  color: COLORS.textPrimary,
                }}
              >
                github.com/AnupKumarJha/hypercortex
              </span>
            </div>

            <div
              style={{
                marginTop: 24,
                opacity: repoProg,
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 600,
                color: COLORS.textMuted,
              }}
            >
              $ npx hypercortex-os init · 627 tok L0 · 0.49 ms p50 · 0 npm deps
            </div>
          </div>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};
