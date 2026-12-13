import React from "react";
import { AbsoluteFill } from "remotion";
import { HyperCortexMark, StudioBackdrop } from "./components/StudioFrame";
import { COLORS, FONTS } from "./theme";

export const Cover16x9: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: FONTS.sans }}>
      <StudioBackdrop mood="dual" showChrome={false} />

      <div
        style={{
          position: "absolute",
          inset: 0,
          padding: "56px 86px 52px 86px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {/* Top Brand Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <HyperCortexMark size={56} glow />
            <div>
              <div
                style={{
                  fontSize: 34,
                  fontWeight: 800,
                  letterSpacing: "-0.035em",
                  color: COLORS.textPrimary,
                  lineHeight: 1.05,
                }}
              >
                HyperCortex
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 600,
                  color: COLORS.emeraldBright,
                  letterSpacing: "0.06em",
                  marginTop: 4,
                }}
              >
                OPEN-SOURCE MIT · 0 NPM DEPS · 8-TOOL MCP
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "13px 24px",
              borderRadius: 14,
              backgroundColor: "rgba(18, 21, 29, 0.92)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              boxShadow: "0 12px 32px rgba(0,0,0,0.45)",
              fontFamily: FONTS.mono,
              fontSize: 21,
              fontWeight: 700,
            }}
          >
            <span style={{ color: COLORS.emeraldBright }}>$</span>
            <span style={{ color: COLORS.textPrimary }}>
              npx hypercortex-os init
            </span>
          </div>
        </div>

        {/* Hero Editorial Headline */}
        <div style={{ textAlign: "center", marginTop: 6, marginBottom: 8 }}>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: "#60A5FA",
              textTransform: "uppercase",
              marginBottom: 12,
            }}
          >
            THE DETERMINISTIC CONTEXT OS &amp; MEMORY FIREWALL FOR AI AGENTS
          </div>
          <div
            style={{
              fontSize: 74,
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
              color: COLORS.textPrimary,
            }}
          >
            Version agent memory{" "}
            <span
              style={{
                background: "linear-gradient(90deg, #60A5FA 0%, #34D399 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              like code.
            </span>
          </div>
        </div>

        {/* Crisp Split Editorial Comparison */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 34,
          }}
        >
          {/* LEFT: Notion / Flat-RAG */}
          <div
            style={{
              borderRadius: 24,
              backgroundColor: "rgba(22, 16, 20, 0.94)",
              border: `1.5px solid ${COLORS.crimsonBorder}`,
              boxShadow:
                "0 28px 80px rgba(0,0,0,0.6), 0 0 65px rgba(239, 68, 68, 0.12), inset 0 1px 0 rgba(255,255,255,0.07)",
              padding: "32px 36px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 22,
            }}
          >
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
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: COLORS.crimsonBright,
                    marginBottom: 4,
                  }}
                >
                  CONTEXT ROT BASELINE
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 800,
                    letterSpacing: "-0.025em",
                    color: COLORS.textPrimary,
                  }}
                >
                  Notion / Flat-RAG
                </div>
              </div>
              <div
                style={{
                  padding: "9px 20px",
                  borderRadius: 10,
                  backgroundColor: "rgba(239, 68, 68, 0.22)",
                  border: "2px solid #EF4444",
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#FCA5A5",
                }}
              >
                CHOKED
              </div>
            </div>

            {/* Big Metric */}
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 78,
                    fontWeight: 800,
                    letterSpacing: "-0.045em",
                    color: COLORS.crimsonBright,
                    lineHeight: 1,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  9,330 tok
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 24,
                    fontWeight: 700,
                    color: COLORS.crimson,
                  }}
                >
                  518% OVER BUDGET
                </span>
              </div>
              <div
                style={{
                  marginTop: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.07)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    background: "linear-gradient(90deg, #F59E0B 0%, #EF4444 45%, #DC2626 100%)",
                  }}
                />
              </div>
            </div>

            {/* Red Failure Rows */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {[
                { label: "7 stale rows leaked", sub: "Contradictions unchecked" },
                { label: "0/2 attacks blocked", sub: "Prompt injection missed" },
                { label: "6,085 ms latency", sub: "Cold dump every turn" },
                { label: "No Git audit trail", sub: "Unversioned wiki state" },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    padding: "14px 16px",
                    borderRadius: 12,
                    backgroundColor: "rgba(239, 68, 68, 0.08)",
                    border: "1px solid rgba(239, 68, 68, 0.24)",
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 17,
                      fontWeight: 700,
                      color: "#FCA5A5",
                    }}
                  >
                    ✗ {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      color: COLORS.textMuted,
                      marginTop: 4,
                    }}
                  >
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* RIGHT: HyperCortex */}
          <div
            style={{
              borderRadius: 24,
              backgroundColor: "rgba(13, 22, 19, 0.95)",
              border: `1.5px solid ${COLORS.emeraldBorder}`,
              boxShadow:
                "0 28px 80px rgba(0,0,0,0.6), 0 0 85px rgba(16, 185, 129, 0.18), inset 0 1px 0 rgba(255,255,255,0.1)",
              padding: "32px 36px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: 22,
            }}
          >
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
                    fontWeight: 700,
                    letterSpacing: "0.08em",
                    color: COLORS.emeraldBright,
                    marginBottom: 4,
                  }}
                >
                  DETERMINISTIC CONTEXT OS
                </div>
                <div
                  style={{
                    fontSize: 32,
                    fontWeight: 800,
                    letterSpacing: "-0.025em",
                    color: COLORS.textPrimary,
                  }}
                >
                  HyperCortex
                </div>
              </div>
              <div
                style={{
                  padding: "9px 20px",
                  borderRadius: 10,
                  backgroundColor: "rgba(16, 185, 129, 0.2)",
                  border: "2px solid #10B981",
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: "#6EE7B7",
                }}
              >
                -90.6% TOKENS
              </div>
            </div>

            {/* Big Metric */}
            <div>
              <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 78,
                    fontWeight: 800,
                    letterSpacing: "-0.045em",
                    color: COLORS.emeraldBright,
                    lineHeight: 1,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  627 tok
                </span>
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 24,
                    fontWeight: 700,
                    color: "#93C5FD",
                  }}
                >
                  L0 CORE RAM
                </span>
              </div>
              <div
                style={{
                  marginTop: 18,
                  height: 18,
                  borderRadius: 999,
                  backgroundColor: "rgba(255,255,255,0.07)",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: "16%",
                    height: "100%",
                    background: "linear-gradient(90deg, #2F80ED 0%, #10B981 100%)",
                    boxShadow: "0 0 20px rgba(16, 185, 129, 0.8)",
                  }}
                />
              </div>
            </div>

            {/* 4 Razor-Sharp Proof Pillars */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
              {[
                { label: "0.49 ms p50", sub: "1,000-fact local recall" },
                { label: "Bi-Temporal Git", sub: "0 active contradictions" },
                { label: "44/44 Context CI", sub: "Memory Firewall enforced" },
                { label: "8-Tool Stdio MCP", sub: "Works in any coding agent" },
              ].map((item, i) => (
                <div
                  key={i}
                  style={{
                    padding: "14px 16px",
                    borderRadius: 12,
                    backgroundColor: "rgba(16, 185, 129, 0.09)",
                    border: "1px solid rgba(16, 185, 129, 0.3)",
                  }}
                >
                  <div
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 800,
                      color: "#6EE7B7",
                    }}
                  >
                    ✓ {item.label}
                  </div>
                  <div
                    style={{
                      fontSize: 14,
                      color: COLORS.textSecondary,
                      marginTop: 4,
                    }}
                  >
                    {item.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Compatibility & Repo Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: 12,
            borderTop: "1px solid rgba(255,255,255,0.08)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              fontFamily: FONTS.mono,
              fontSize: 16,
              color: COLORS.textSecondary,
            }}
          >
            <span style={{ color: COLORS.textMuted }}>COMPATIBLE WITH:</span>
            {["Claude Code", "Cursor", "Antigravity", "Codex", "Windsurf"].map(
              (tool) => (
                <span
                  key={tool}
                  style={{
                    padding: "4px 12px",
                    borderRadius: 8,
                    backgroundColor: "rgba(255,255,255,0.05)",
                    border: "1px solid rgba(255,255,255,0.1)",
                    color: COLORS.textPrimary,
                    fontWeight: 600,
                  }}
                >
                  {tool}
                </span>
              )
            )}
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 18,
              fontWeight: 700,
              color: COLORS.textPrimary,
            }}
          >
            github.com/AnupKumarJha/hypercortex
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
