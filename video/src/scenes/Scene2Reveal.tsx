import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { HyperCortexMark } from "../components/StudioFrame";
import { COLORS, EASE_IN_OUT, EASE_OUT_EXPO, FONTS, fadeOut, formatInt, progress } from "../theme";

export const Scene2Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Architectural vertical wipe-in sweep line (frames 0..22)
  const wipe = progress(frame, 0, 22, EASE_OUT_EXPO);
  const clipRight = interpolate(wipe, [0, 1], [100, 0]);

  // Brand lockup entrance
  const markSpring = spring({
    frame: Math.max(0, frame - 6),
    fps,
    config: { damping: 16, stiffness: 150, mass: 0.8 },
  });
  const markScale = interpolate(markSpring, [0, 1], [0.82, 1]);
  const titleOp = progress(frame, 6, 24);
  const subOp = progress(frame, 18, 36);

  // Compression Chamber card
  const cardProg = progress(frame, 26, 46, EASE_OUT_EXPO);
  const cardY = interpolate(cardProg, [0, 1], [32, 0]);

  // Smooth Compression Animation: 9,330 tok -> 627 tok (frames 46..106)
  const compress = progress(frame, 46, 106, EASE_IN_OUT);
  const currentTokens = interpolate(compress, [0, 1], [9330, 627]);
  const currentBarWidth = interpolate(compress, [0, 1], [100, 34.8]); // 627 / 1800 = 34.8% of healthy budget bar!
  const reductionPct = interpolate(compress, [0, 1], [0, 90.6]);

  // Color transition from crimson to emerald lock
  const isLocked = compress > 0.72;
  const emeraldReveal = progress(frame, 88, 110, EASE_OUT_EXPO);

  // Tagline & tier chips
  const tierProg = progress(frame, 92, 114, EASE_OUT_EXPO);
  const taglineProg = progress(frame, 100, 120, EASE_OUT_EXPO);

  // Clean exit (frames 166..180)
  const exitOp = fadeOut(frame, 166, 180);

  return (
    <AbsoluteFill
      style={{
        padding: "100px 116px 134px 116px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        clipPath: `inset(0 ${clipRight}% 0 0)`,
        opacity: exitOp,
      }}
    >
      {/* Iconic Badge + Brand Title */}
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          textAlign: "center",
          marginBottom: 42,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            opacity: titleOp,
            transform: `scale(${markScale})`,
          }}
        >
          <HyperCortexMark size={76} glow />
          <span
            style={{
              fontSize: 82,
              fontWeight: 800,
              letterSpacing: "-0.045em",
              lineHeight: 1,
              color: COLORS.textPrimary,
            }}
          >
            HyperCortex
          </span>
        </div>

        <div
          style={{
            marginTop: 20,
            fontSize: 34,
            fontWeight: 500,
            letterSpacing: "-0.02em",
            color: COLORS.textSecondary,
            opacity: subOp,
            transform: `translateY(${interpolate(subOp, [0, 1], [14, 0])}px)`,
          }}
        >
          The{" "}
          <span style={{ color: "#60A5FA", fontWeight: 700 }}>
            Deterministic Context OS
          </span>{" "}
          &amp;{" "}
          <span style={{ color: COLORS.emeraldBright, fontWeight: 700 }}>
            Memory Firewall
          </span>
        </div>
      </div>

      {/* Token Compression Chamber */}
      <div
        style={{
          width: 1440,
          borderRadius: 24,
          backgroundColor: "rgba(18, 20, 27, 0.94)",
          border: `1px solid ${
            isLocked ? COLORS.emeraldBorder : COLORS.cobaltBorder
          }`,
          boxShadow: isLocked
            ? "0 30px 90px rgba(0,0,0,0.6), 0 0 90px rgba(16, 185, 129, 0.16), inset 0 1px 0 rgba(255,255,255,0.09)"
            : "0 30px 90px rgba(0,0,0,0.6), 0 0 80px rgba(47, 128, 237, 0.14), inset 0 1px 0 rgba(255,255,255,0.09)",
          padding: "36px 44px",
          opacity: cardProg,
          transform: `translateY(${cardY}px)`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 24,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 11,
                height: 11,
                borderRadius: 999,
                backgroundColor: isLocked ? COLORS.emerald : COLORS.cobalt,
                boxShadow: isLocked
                  ? "0 0 14px rgba(16, 185, 129, 0.9)"
                  : "0 0 14px rgba(47, 128, 237, 0.9)",
              }}
            />
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 16,
                fontWeight: 600,
                letterSpacing: "0.08em",
                color: COLORS.textSecondary,
                textTransform: "uppercase",
              }}
            >
              L0 Core RAM Compiler · Deterministic Budget Lock
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              padding: "8px 20px",
              borderRadius: 999,
              backgroundColor: COLORS.emeraldSoft,
              border: `1px solid ${COLORS.emeraldBorder}`,
              opacity: emeraldReveal,
              transform: `scale(${interpolate(emeraldReveal, [0, 1], [0.9, 1])})`,
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 22,
                fontWeight: 800,
                color: COLORS.emeraldBright,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              -{reductionPct.toFixed(1)}%
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 14,
                fontWeight: 600,
                letterSpacing: "0.06em",
                color: "#A7F3D0",
              }}
            >
              L0 LOCKED
            </span>
          </div>
        </div>

        {/* Animated Token Counter */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 18 }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 72,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: isLocked ? COLORS.emeraldBright : "#F8FAFC",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatInt(currentTokens)} tok
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 500,
                color: COLORS.textMuted,
                textDecoration: compress > 0.35 ? "line-through" : "none",
                opacity: compress > 0.15 ? 0.8 : 0.35,
              }}
            >
              from 9,330 tok
            </span>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 24,
              fontWeight: 600,
              color: isLocked ? COLORS.emeraldBright : COLORS.textSecondary,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {isLocked ? "34.8% of 1,800 budget" : "Compressing context…"}
          </div>
        </div>

        {/* Compression Progress Bar */}
        <div
          style={{
            height: 36,
            width: "100%",
            borderRadius: 12,
            backgroundColor: "rgba(255, 255, 255, 0.06)",
            border: "1px solid rgba(255, 255, 255, 0.09)",
            overflow: "hidden",
            marginBottom: 28,
          }}
        >
          <div
            style={{
              width: `${currentBarWidth}%`,
              height: "100%",
              borderRadius: 10,
              background: isLocked
                ? "linear-gradient(90deg, #2F80ED 0%, #10B981 100%)"
                : "linear-gradient(90deg, #EF4444 0%, #F59E0B 50%, #2F80ED 100%)",
              boxShadow: isLocked
                ? "0 0 28px rgba(16, 185, 129, 0.55)"
                : "0 0 24px rgba(47, 128, 237, 0.45)",
            }}
          />
        </div>

        {/* 3 Memory Tier Pills */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 18,
            opacity: tierProg,
            transform: `translateY(${interpolate(tierProg, [0, 1], [16, 0])}px)`,
          }}
        >
          {[
            {
              tier: "L0 CORE RAM",
              detail: "627 tok · Instant agent boot",
              color: COLORS.emeraldBright,
            },
            {
              tier: "L1 FACT GRAPH",
              detail: "Bi-temporal active truth only",
              color: "#60A5FA",
            },
            {
              tier: "L2 GIT ARCHIVE",
              detail: "Full auditable history on demand",
              color: COLORS.textSecondary,
            },
          ].map((t, i) => (
            <div
              key={i}
              style={{
                padding: "14px 20px",
                borderRadius: 12,
                backgroundColor: "rgba(255, 255, 255, 0.035)",
                border: `1px solid ${COLORS.borderDark}`,
                display: "flex",
                flexDirection: "column",
                gap: 6,
              }}
            >
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: t.color,
                }}
              >
                {t.tier}
              </span>
              <span
                style={{
                  fontSize: 18,
                  fontWeight: 500,
                  color: COLORS.textPrimary,
                }}
              >
                {t.detail}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Iconic Tagline */}
      <div
        style={{
          marginTop: 34,
          fontSize: 38,
          fontWeight: 700,
          letterSpacing: "-0.025em",
          color: COLORS.textPrimary,
          opacity: taglineProg,
          transform: `translateY(${interpolate(taglineProg, [0, 1], [16, 0])}px)`,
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
    </AbsoluteFill>
  );
};
