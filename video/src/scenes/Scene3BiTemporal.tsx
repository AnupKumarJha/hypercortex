import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, EASE_OUT_EXPO, FONTS, fadeOut, progress } from "../theme";

export const Scene3BiTemporal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Warm Paper UI card rises smoothly onto dark obsidian studio stage
  const cardProg = progress(frame, 0, 22, EASE_OUT_EXPO);
  const cardY = interpolate(cardProg, [0, 1], [30, 0]);

  // Commit pulse sweeps across card at frames 44..72
  const pulseX = interpolate(frame, [44, 74], [-25, 125], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT_EXPO,
  });
  const pulseOp =
    frame >= 44 && frame <= 74
      ? interpolate(frame, [44, 54, 66, 74], [0, 1, 1, 0])
      : 0;

  // F-12 new row inserts smoothly at frames 52..78
  const insertSpring = spring({
    frame: Math.max(0, frame - 52),
    fps,
    config: { damping: 18, stiffness: 170, mass: 0.8 },
  });
  const f12Height = interpolate(insertSpring, [0, 1], [0, 88]);
  const f12Op = progress(frame, 54, 72);

  // F-01 supersedes smoothly right after F-12 lands (frames 68..96)
  const supersede = progress(frame, 68, 96, EASE_OUT_EXPO);
  const strikeWidth = interpolate(supersede, [0, 1], [0, 100]);
  const isSuperseded = supersede > 0.45;

  // Git commit terminal toast slides up cleanly (frames 92..114)
  // Fully locked before local frame 120 (global 480 = t=16s) and local frame 150 (global 510 = t=17s)!
  const toastProg = progress(frame, 92, 114, EASE_OUT_EXPO);
  const toastY = interpolate(toastProg, [0, 1], [28, 0]);

  // Subtle badge pulse when 0 contradictions stays locked
  const shieldPulse =
    frame >= 74 && frame <= 104
      ? 1 + Math.sin(interpolate(frame, [74, 104], [0, Math.PI])) * 0.045
      : 1;

  const exitOp = fadeOut(frame, 226, 240);

  return (
    <AbsoluteFill
      style={{
        padding: "94px 104px 128px 104px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: exitOp,
      }}
    >
      {/* Section Header */}
      <div
        style={{
          width: 1520,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
          marginBottom: 22,
          opacity: cardProg,
        }}
      >
        <div>
          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: "0.1em",
              color: "#60A5FA",
              textTransform: "uppercase",
              marginBottom: 6,
            }}
          >
            Bi-Temporal Truth Engine · Git-Versioned Fact Graph
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              color: COLORS.textPrimary,
              lineHeight: 1.1,
            }}
          >
            New truth supersedes stale facts automatically.
          </div>
        </div>

        {/* Locked Zero Contradictions Counter */}
        <div
          style={{
            transform: `scale(${shieldPulse})`,
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "12px 22px",
            borderRadius: 14,
            backgroundColor: "rgba(16, 185, 129, 0.14)",
            border: `1.5px solid ${COLORS.emeraldBorder}`,
            boxShadow: "0 0 36px rgba(16, 185, 129, 0.22)",
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: 999,
              backgroundColor: COLORS.emerald,
              boxShadow: "0 0 12px #10B981",
            }}
          />
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 22,
              fontWeight: 800,
              color: COLORS.emeraldBright,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            0 Active Contradictions
          </span>
        </div>
      </div>

      {/* Tactile Elevated Warm-Paper Editorial UI Card */}
      <div
        style={{
          width: 1520,
          borderRadius: 22,
          backgroundColor: COLORS.surfacePaper,
          border: `1px solid ${COLORS.borderPaper}`,
          boxShadow:
            "0 34px 100px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255,255,255,0.12)",
          overflow: "hidden",
          position: "relative",
          opacity: cardProg,
          transform: `translateY(${cardY}px)`,
        }}
      >
        {/* Animated Cobalt Commit Pulse Sweep */}
        <div
          style={{
            position: "absolute",
            top: 0,
            bottom: 0,
            left: `${pulseX}%`,
            width: 240,
            background:
              "linear-gradient(90deg, transparent 0%, rgba(47, 128, 237, 0.22) 50%, transparent 100%)",
            opacity: pulseOp,
            pointerEvents: "none",
            zIndex: 10,
          }}
        />

        {/* Warm Paper Card Window Topbar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "18px 32px",
            backgroundColor: COLORS.surfacePaperSubtle,
            borderBottom: `1px solid ${COLORS.borderPaper}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", gap: 8 }}>
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: "#DFDDD5",
                }}
              />
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: "#DFDDD5",
                }}
              />
              <span
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 999,
                  backgroundColor: "#DFDDD5",
                }}
              />
            </div>
            <span
              style={{
                fontSize: 19,
                fontWeight: 700,
                letterSpacing: "-0.015em",
                color: COLORS.inkPrimary,
              }}
            >
              Semantic Fact Graph
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 600,
                color: COLORS.inkMuted,
                padding: "4px 10px",
                borderRadius: 6,
                backgroundColor: "#EAE7DE",
              }}
            >
              velagrid / facts.ledger.md
            </span>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 600,
              color: "#1D4ED8",
              padding: "5px 14px",
              borderRadius: 999,
              backgroundColor: "rgba(47, 128, 237, 0.11)",
              border: "1px solid rgba(47, 128, 237, 0.28)",
            }}
          >
            {frame >= 52 ? "COMMITTED · F-12 ACTIVE" : "WATCHING VAULT HEAD"}
          </div>
        </div>

        {/* Column Headers */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "110px 185px 225px 275px 1fr",
            padding: "14px 32px",
            borderBottom: `1px solid ${COLORS.borderPaper}`,
            fontFamily: FONTS.mono,
            fontSize: 13,
            fontWeight: 700,
            letterSpacing: "0.08em",
            color: COLORS.inkMuted,
            textTransform: "uppercase",
          }}
        >
          <span>Fact ID</span>
          <span>Attribute</span>
          <span>Claim Value</span>
          <span>Valid Window</span>
          <span>Bi-Temporal Status</span>
        </div>

        {/* Animated Inserted Row: F-12 · ARR · $2.40M · ACTIVE */}
        <div
          style={{
            height: f12Height,
            overflow: "hidden",
            opacity: f12Op,
            backgroundColor: "rgba(16, 185, 129, 0.08)",
            borderBottom: f12Height > 4 ? "1px solid rgba(16, 185, 129, 0.28)" : "none",
          }}
        >
          <div
            style={{
              height: 88,
              display: "grid",
              gridTemplateColumns: "110px 185px 225px 275px 1fr",
              alignItems: "center",
              padding: "0 32px",
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 800,
                color: "#047857",
              }}
            >
              F-12
            </span>
            <span
              style={{
                fontSize: 21,
                fontWeight: 700,
                color: COLORS.inkPrimary,
              }}
            >
              ARR
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 28,
                fontWeight: 800,
                color: "#059669",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              $2.40M
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 600,
                color: COLORS.inkSecondary,
              }}
            >
              2026-12-13 → ∞
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: "#065F46",
                  backgroundColor: "rgba(16, 185, 129, 0.2)",
                  border: "1px solid rgba(16, 185, 129, 0.5)",
                  padding: "6px 14px",
                  borderRadius: 8,
                }}
              >
                ● ACTIVE
              </span>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 600,
                  color: "#1D4ED8",
                  backgroundColor: "rgba(47, 128, 237, 0.12)",
                  padding: "5px 12px",
                  borderRadius: 8,
                }}
              >
                Supersedes F-01
              </span>
            </div>
          </div>
        </div>

        {/* Row F-01: ARR · $1.82M -> Strikes through & flips amber SUPERSEDED */}
        <div
          style={{
            height: 92,
            display: "grid",
            gridTemplateColumns: "110px 185px 225px 275px 1fr",
            alignItems: "center",
            padding: "0 32px",
            backgroundColor: isSuperseded
              ? "rgba(245, 158, 11, 0.085)"
              : "transparent",
            borderBottom: `1px solid ${COLORS.borderPaper}`,
          }}
        >
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              color: isSuperseded ? "#B45309" : COLORS.inkPrimary,
            }}
          >
            F-01
          </span>
          <span
            style={{
              fontSize: 21,
              fontWeight: 600,
              color: isSuperseded ? COLORS.inkMuted : COLORS.inkPrimary,
            }}
          >
            ARR
          </span>
          <div style={{ position: "relative", display: "inline-flex", width: "fit-content" }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 27,
                fontWeight: 700,
                color: isSuperseded ? "#9A9DA8" : COLORS.inkPrimary,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              $1.82M
            </span>
            {/* Animated Strikethrough Line */}
            <div
              style={{
                position: "absolute",
                left: -4,
                top: "52%",
                height: 3.5,
                width: `calc(${strikeWidth}% + 8px)`,
                backgroundColor: "#D97706",
                borderRadius: 2,
              }}
            />
          </div>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 16,
              fontWeight: 500,
              color: COLORS.inkMuted,
              whiteSpace: "nowrap",
            }}
          >
            2026-03-01 → {isSuperseded ? "2026-12-13" : "∞"}
          </span>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {isSuperseded ? (
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: "#92400E",
                  backgroundColor: "rgba(245, 158, 11, 0.22)",
                  border: "1px solid rgba(217, 119, 6, 0.55)",
                  padding: "7px 14px",
                  borderRadius: 8,
                  whiteSpace: "nowrap",
                }}
              >
                SUPERSEDED (Invalid_At: 2026-12-13)
              </span>
            ) : (
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 800,
                  color: "#065F46",
                  backgroundColor: "rgba(16, 185, 129, 0.16)",
                  border: "1px solid rgba(16, 185, 129, 0.4)",
                  padding: "6px 14px",
                  borderRadius: 8,
                }}
              >
                ● ACTIVE
              </span>
            )}
          </div>
        </div>

        {/* Supporting Static Active Facts for Realistic Graph Density */}
        {[
          {
            id: "F-04",
            attr: "Primary Store",
            val: "Local Git + L0",
            win: "2026-01-12 → ∞",
          },
          {
            id: "F-09",
            attr: "Firewall Policy",
            val: "Air-Gap Strict",
            win: "2026-06-03 → ∞",
          },
        ].map((row, idx) => (
          <div
            key={row.id}
            style={{
              height: 76,
              display: "grid",
              gridTemplateColumns: "110px 185px 225px 275px 1fr",
              alignItems: "center",
              padding: "0 32px",
              borderBottom: idx === 0 ? `1px solid ${COLORS.borderPaper}` : "none",
              opacity: 0.84,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                color: COLORS.inkSecondary,
              }}
            >
              {row.id}
            </span>
            <span
              style={{
                fontSize: 19,
                fontWeight: 600,
                color: COLORS.inkPrimary,
              }}
            >
              {row.attr}
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 600,
                color: COLORS.inkPrimary,
              }}
            >
              {row.val}
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 15,
                fontWeight: 500,
                color: COLORS.inkMuted,
              }}
            >
              {row.win}
            </span>
            <div>
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#065F46",
                  backgroundColor: "rgba(16, 185, 129, 0.14)",
                  border: "1px solid rgba(16, 185, 129, 0.32)",
                  padding: "5px 12px",
                  borderRadius: 8,
                }}
              >
                ● ACTIVE
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* Git Commit Terminal Toast */}
      <div
        style={{
          marginTop: 26,
          width: 1520,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "18px 30px",
          borderRadius: 16,
          backgroundColor: "rgba(18, 21, 29, 0.96)",
          border: `1px solid ${COLORS.cobaltBorder}`,
          boxShadow: "0 20px 50px rgba(0, 0, 0, 0.55)",
          opacity: toastProg,
          transform: `translateY(${toastY}px)`,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 14,
              fontWeight: 700,
              color: "#93C5FD",
              padding: "5px 12px",
              borderRadius: 8,
              backgroundColor: COLORS.cobaltSoft,
              border: `1px solid ${COLORS.cobaltBorder}`,
            }}
          >
            GIT SNAPSHOT
          </span>
          <span
            style={{
              fontFamily: FONTS.mono,
              fontSize: 22,
              fontWeight: 700,
              color: COLORS.textPrimary,
            }}
          >
            git commit cb45473 · 0 conflicts
          </span>
        </div>
        <span
          style={{
            fontFamily: FONTS.mono,
            fontSize: 17,
            fontWeight: 600,
            color: COLORS.emeraldBright,
          }}
        >
          ✓ L0 Core RAM rebuilt (627 tok) · audit trail intact
        </span>
      </div>
    </AbsoluteFill>
  );
};
