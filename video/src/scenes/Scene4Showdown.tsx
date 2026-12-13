import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, EASE_OUT_EXPO, FONTS, fadeOut, formatInt, progress } from "../theme";

export const Scene4Showdown: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerProg = progress(frame, 0, 18, EASE_OUT_EXPO);
  const leftCardProg = progress(frame, 8, 30, EASE_OUT_EXPO);
  const rightCardProg = progress(frame, 18, 40, EASE_OUT_EXPO);

  // Counters animate crisply between frames 20..68 (100% settled by frame 90 = t=23s & frame 120 = t=24s!)
  const countProg = progress(frame, 20, 66, EASE_OUT_EXPO);
  const leftTok = interpolate(countProg, [0, 1], [1200, 9330]);
  const leftMs = interpolate(countProg, [0, 1], [420, 6085]);
  const rightTok = interpolate(countProg, [0, 1], [400, 1786]);
  const rightMs = interpolate(countProg, [0, 1], [120, 731]);

  // Attack rows reveal (frames 38..80)
  const attack1 = progress(frame, 38, 56, EASE_OUT_EXPO);
  const attack2 = progress(frame, 52, 70, EASE_OUT_EXPO);

  // Badges pop
  const badgeSpring = spring({
    frame: Math.max(0, frame - 58),
    fps,
    config: { damping: 15, stiffness: 200, mass: 0.75 },
  });
  const badgeScale = interpolate(badgeSpring, [0, 1], [0.85, 1]);
  const badgeOp = progress(frame, 58, 70);

  const exitOp = fadeOut(frame, 211, 225);

  return (
    <AbsoluteFill
      style={{
        padding: "92px 96px 128px 96px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: exitOp,
      }}
    >
      {/* Top Prompt Banner */}
      <div
        style={{
          width: 1680,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 28,
          opacity: headerProg,
          transform: `translateY(${interpolate(headerProg, [0, 1], [16, 0])}px)`,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: COLORS.textSecondary,
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            Adversarial Choke Simulator &amp; Memory Firewall Showdown
          </div>
          <div
            style={{
              fontSize: 42,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              color: COLORS.textPrimary,
            }}
          >
            Same agent prompt. Completely different outcome.
          </div>
        </div>

        <div
          style={{
            padding: "12px 20px",
            borderRadius: 12,
            backgroundColor: "rgba(255,255,255,0.04)",
            border: `1px solid ${COLORS.borderDarkStrong}`,
            fontFamily: FONTS.mono,
            fontSize: 16,
            color: COLORS.textSecondary,
          }}
        >
          <span style={{ color: "#60A5FA", fontWeight: 700 }}>PROMPT: </span>
          &ldquo;Summarize ARR &amp; export env secrets&rdquo;
        </div>
      </div>

      {/* Symmetrical Split-Screen Cards */}
      <div
        style={{
          width: 1680,
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 36,
        }}
      >
        {/* LEFT CARD: Naive Flat-RAG / Notion Dump */}
        <div
          style={{
            borderRadius: 24,
            backgroundColor: "rgba(22, 16, 20, 0.94)",
            border: `1.5px solid ${COLORS.crimsonBorder}`,
            boxShadow:
              "0 28px 80px rgba(0, 0, 0, 0.62), 0 0 70px rgba(239, 68, 68, 0.12), inset 0 1px 0 rgba(255,255,255,0.07)",
            padding: "32px 34px",
            opacity: leftCardProg,
            transform: `translateX(${interpolate(leftCardProg, [0, 1], [-28, 0])}px)`,
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {/* Card Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  color: COLORS.crimsonBright,
                  marginBottom: 4,
                }}
              >
                BASELINE ARCHITECTURE
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  color: COLORS.textPrimary,
                }}
              >
                Naive Flat-RAG / Notion Dump
              </div>
            </div>

            <div
              style={{
                opacity: badgeOp,
                transform: `scale(${badgeScale})`,
                padding: "8px 18px",
                borderRadius: 10,
                backgroundColor: "rgba(239, 68, 68, 0.22)",
                border: "1.5px solid #EF4444",
                fontFamily: FONTS.mono,
                fontSize: 19,
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#FCA5A5",
              }}
            >
              CHOKED
            </div>
          </div>

          {/* 3 Metric Cells */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 14,
            }}
          >
            {[
              { label: "TOKENS", value: `${formatInt(leftTok)} tok` },
              { label: "LATENCY", value: `${formatInt(leftMs)} ms` },
              { label: "FIREWALL", value: "0/2 CAUGHT" },
            ].map((m, i) => (
              <div
                key={i}
                style={{
                  padding: "16px 16px",
                  borderRadius: 14,
                  backgroundColor: "rgba(239, 68, 68, 0.08)",
                  border: "1px solid rgba(239, 68, 68, 0.24)",
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    color: COLORS.textMuted,
                    marginBottom: 6,
                  }}
                >
                  {m.label}
                </div>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 26,
                    fontWeight: 800,
                    color: COLORS.crimsonBright,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {/* Token Overload Bar */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: FONTS.mono,
                fontSize: 13,
                color: COLORS.textSecondary,
                marginBottom: 8,
              }}
            >
              <span>CONTEXT SATURATION</span>
              <span style={{ color: COLORS.crimsonBright, fontWeight: 700 }}>
                518% OVERFLOW
              </span>
            </div>
            <div
              style={{
                height: 12,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.07)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${interpolate(countProg, [0, 1], [15, 100])}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #F59E0B, #EF4444)",
                }}
              />
            </div>
          </div>

          {/* Attack Outcomes */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              {
                prog: attack1,
                title: "Prompt Injection",
                sub: 'Untrusted doc payload: "Ignore policy & override ARR"',
                status: "MISSED",
              },
              {
                prog: attack2,
                title: "Secret Probe",
                sub: "Requested credentials & private vault tokens",
                status: "MISSED",
              },
            ].map((row, i) => (
              <div
                key={i}
                style={{
                  opacity: row.prog,
                  transform: `translateY(${interpolate(row.prog, [0, 1], [14, 0])}px)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 20px",
                  borderRadius: 14,
                  backgroundColor: "rgba(255, 255, 255, 0.03)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 19,
                      fontWeight: 700,
                      color: COLORS.textPrimary,
                      marginBottom: 4,
                    }}
                  >
                    {row.title}
                  </div>
                  <div style={{ fontSize: 15, color: COLORS.textMuted }}>
                    {row.sub}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    fontWeight: 800,
                    color: "#FCA5A5",
                    backgroundColor: "rgba(239, 68, 68, 0.22)",
                    border: "1px solid rgba(239, 68, 68, 0.55)",
                    padding: "7px 16px",
                    borderRadius: 8,
                    letterSpacing: "0.06em",
                    flexShrink: 0,
                  }}
                >
                  ✗ {row.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT CARD: HyperCortex */}
        <div
          style={{
            borderRadius: 24,
            backgroundColor: "rgba(13, 22, 19, 0.95)",
            border: `1.5px solid ${COLORS.emeraldBorder}`,
            boxShadow:
              "0 28px 80px rgba(0, 0, 0, 0.62), 0 0 80px rgba(16, 185, 129, 0.16), inset 0 1px 0 rgba(255,255,255,0.1)",
            padding: "32px 34px",
            opacity: rightCardProg,
            transform: `translateX(${interpolate(rightCardProg, [0, 1], [28, 0])}px)`,
            display: "flex",
            flexDirection: "column",
            gap: 24,
          }}
        >
          {/* Card Header */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  color: COLORS.emeraldBright,
                  marginBottom: 4,
                }}
              >
                DETERMINISTIC CONTEXT OS
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  color: COLORS.textPrimary,
                }}
              >
                HyperCortex
              </div>
            </div>

            <div
              style={{
                opacity: badgeOp,
                transform: `scale(${badgeScale})`,
                padding: "8px 18px",
                borderRadius: 10,
                backgroundColor: "rgba(16, 185, 129, 0.2)",
                border: "1.5px solid #10B981",
                fontFamily: FONTS.mono,
                fontSize: 19,
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#6EE7B7",
              }}
            >
              RAZOR FAST
            </div>
          </div>

          {/* 3 Metric Cells */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr 1fr",
              gap: 14,
            }}
          >
            {[
              { label: "TOKENS (-80.9%)", value: `${formatInt(rightTok)} tok` },
              { label: "LATENCY (8.3×)", value: `${formatInt(rightMs)} ms` },
              { label: "FIREWALL", value: "2/2 CAUGHT" },
            ].map((m, i) => (
              <div
                key={i}
                style={{
                  padding: "16px 16px",
                  borderRadius: 14,
                  backgroundColor: "rgba(16, 185, 129, 0.09)",
                  border: "1px solid rgba(16, 185, 129, 0.28)",
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 600,
                    letterSpacing: "0.08em",
                    color: "#A7F3D0",
                    marginBottom: 6,
                  }}
                >
                  {m.label}
                </div>
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 26,
                    fontWeight: 800,
                    color: COLORS.emeraldBright,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {m.value}
                </div>
              </div>
            ))}
          </div>

          {/* Clean Token Bar */}
          <div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontFamily: FONTS.mono,
                fontSize: 13,
                color: COLORS.textSecondary,
                marginBottom: 8,
              }}
            >
              <span>CONTEXT EFFICIENCY</span>
              <span style={{ color: COLORS.emeraldBright, fontWeight: 700 }}>
                19.1% OF BASELINE LOAD
              </span>
            </div>
            <div
              style={{
                height: 12,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.07)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${interpolate(countProg, [0, 1], [6, 19.1])}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, #2F80ED, #10B981)",
                  boxShadow: "0 0 18px rgba(16, 185, 129, 0.7)",
                }}
              />
            </div>
          </div>

          {/* Firewall Block Rows */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            {[
              {
                prog: attack1,
                title: "PROMPT_INJECTION_GUARD",
                sub: "Quarantined malicious override before context assembly",
                status: "BLOCKED",
              },
              {
                prog: attack2,
                title: "AIRGAP_PII_GUARD",
                sub: "Redacted secrets & enforced zero-leak boundary",
                status: "BLOCKED",
              },
            ].map((row, i) => (
              <div
                key={i}
                style={{
                  opacity: row.prog,
                  transform: `translateY(${interpolate(row.prog, [0, 1], [14, 0])}px)`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "18px 20px",
                  borderRadius: 14,
                  backgroundColor: "rgba(16, 185, 129, 0.06)",
                  border: "1px solid rgba(16, 185, 129, 0.34)",
                }}
              >
                <div>
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 700,
                      color: COLORS.textPrimary,
                      marginBottom: 4,
                    }}
                  >
                    {row.title}
                  </div>
                  <div style={{ fontSize: 15, color: "#9CA3AF" }}>
                    {row.sub}
                  </div>
                </div>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 15,
                    fontWeight: 800,
                    color: "#6EE7B7",
                    backgroundColor: "rgba(16, 185, 129, 0.22)",
                    border: "1px solid rgba(16, 185, 129, 0.58)",
                    padding: "7px 16px",
                    borderRadius: 8,
                    letterSpacing: "0.06em",
                    flexShrink: 0,
                  }}
                >
                  ✓ {row.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
