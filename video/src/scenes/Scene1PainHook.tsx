import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { COLORS, EASE_OUT_EXPO, FONTS, fadeOut, formatInt, progress } from "../theme";

export const Scene1PainHook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Headline & subline entrance
  const h1Spring = spring({
    frame,
    fps,
    config: { damping: 18, stiffness: 160, mass: 0.85 },
  });
  const h1Y = interpolate(h1Spring, [0, 1], [34, 0]);
  const h1Op = progress(frame, 0, 14);

  const subProg = progress(frame, 14, 32, EASE_OUT_EXPO);
  const subY = interpolate(subProg, [0, 1], [22, 0]);

  // Diagnostic telemetry card
  const cardProg = progress(frame, 24, 44, EASE_OUT_EXPO);
  const cardY = interpolate(cardProg, [0, 1], [36, 0]);

  // Surging token bar (frames 32 -> 84)
  const surge = progress(frame, 32, 84, EASE_OUT_EXPO);
  const currentTokens = interpolate(surge, [0, 1], [420, 9330]);
  const currentPct = interpolate(surge, [0, 1], [23, 518]);
  // Visual bar fills smoothly from 6% to 100% (with budget line at 19.3% = 1800/9330)
  const barFillPct = interpolate(surge, [0, 1], [5, 100]);

  // Failure telemetry chips stagger in (frames 52..78)
  const pill1 = progress(frame, 52, 66);
  const pill2 = progress(frame, 60, 74);
  const pill3 = progress(frame, 68, 82);

  // CHOKED stamp slam (starts frame 70, crisp lock by frame 86)
  const slamSpring = spring({
    frame: Math.max(0, frame - 70),
    fps,
    config: { damping: 13, stiffness: 260, mass: 0.7 },
  });
  const slamOp = progress(frame, 70, 76);
  const slamScale = interpolate(slamSpring, [0, 1], [1.65, 1]);

  // Subtle vibration pulse right on slam impact (frames 74..82)
  const impactShake =
    frame >= 74 && frame <= 83
      ? Math.sin((frame - 74) * 2.4) * interpolate(frame, [74, 83], [5, 0])
      : 0;

  // Exit fade & subtle lift (frames 166..180)
  const exitOp = fadeOut(frame, 166, 180);
  const exitScale = interpolate(frame, [166, 180], [1, 0.975], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        padding: "102px 116px 136px 116px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: exitOp,
        transform: `scale(${exitScale}) translateY(${impactShake}px)`,
      }}
    >
      {/* Hero Headline */}
      <div
        style={{
          textAlign: "center",
          marginBottom: 44,
          maxWidth: 1480,
        }}
      >
        <div
          style={{
            fontSize: 78,
            fontWeight: 800,
            letterSpacing: "-0.04em",
            lineHeight: 1.06,
            color: COLORS.textPrimary,
            opacity: h1Op,
            transform: `translateY(${h1Y}px)`,
          }}
        >
          Notion was built for humans.
        </div>
        <div
          style={{
            marginTop: 18,
            fontSize: 40,
            fontWeight: 600,
            letterSpacing: "-0.025em",
            lineHeight: 1.2,
            color: COLORS.textSecondary,
            opacity: subProg,
            transform: `translateY(${subY}px)`,
          }}
        >
          Your AI agents are choking on{" "}
          <span
            style={{
              color: COLORS.crimsonBright,
              fontWeight: 700,
            }}
          >
            context rot.
          </span>
        </div>
      </div>

      {/* Diagnostic Telemetry Card */}
      <div
        style={{
          width: 1440,
          borderRadius: 24,
          backgroundColor: "rgba(20, 17, 22, 0.92)",
          border: `1px solid ${COLORS.crimsonBorder}`,
          boxShadow:
            "0 30px 90px rgba(0, 0, 0, 0.65), 0 0 80px rgba(239, 68, 68, 0.14), inset 0 1px 0 rgba(255,255,255,0.08)",
          padding: "36px 44px 40px 44px",
          opacity: cardProg,
          transform: `translateY(${cardY}px)`,
          position: "relative",
        }}
      >
        {/* Top Card Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: 28,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 12,
                height: 12,
                borderRadius: 999,
                backgroundColor: COLORS.crimson,
                boxShadow: "0 0 14px rgba(239, 68, 68, 0.9)",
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
              Naive Flat-RAG / Notion Dump · Context Window Telemetry
            </span>
          </div>

          {/* CHOKED Slam Stamp */}
          <div
            style={{
              opacity: slamOp,
              transform: `scale(${slamScale}) rotate(-3deg)`,
              padding: "10px 26px",
              borderRadius: 12,
              backgroundColor: "rgba(239, 68, 68, 0.2)",
              border: "2.5px solid #EF4444",
              boxShadow:
                "0 0 36px rgba(239, 68, 68, 0.45), inset 0 0 16px rgba(239, 68, 68, 0.2)",
              fontFamily: FONTS.mono,
              fontSize: 28,
              fontWeight: 800,
              letterSpacing: "0.14em",
              color: "#FCA5A5",
            }}
          >
            CHOKED
          </div>
        </div>

        {/* Big Numeric Readout */}
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "space-between",
            marginBottom: 20,
          }}
        >
          <div style={{ display: "flex", alignItems: "baseline", gap: 16 }}>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 68,
                fontWeight: 700,
                letterSpacing: "-0.04em",
                color: COLORS.crimsonBright,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatInt(currentTokens)}
            </span>
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 30,
                fontWeight: 500,
                color: COLORS.textMuted,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              / 1,800 tokens
            </span>
          </div>

          <div
            style={{
              fontFamily: FONTS.mono,
              fontSize: 44,
              fontWeight: 800,
              color: COLORS.crimson,
              fontVariantNumeric: "tabular-nums",
              padding: "6px 20px",
              borderRadius: 12,
              backgroundColor: "rgba(239, 68, 68, 0.14)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
            }}
          >
            {Math.round(currentPct)}%
          </div>
        </div>

        {/* Surging Progress Track with 1,800 Token Budget Line */}
        <div style={{ position: "relative", marginBottom: 42 }}>
          <div
            style={{
              height: 36,
              width: "100%",
              borderRadius: 12,
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              border: "1px solid rgba(255, 255, 255, 0.09)",
              overflow: "hidden",
              position: "relative",
            }}
          >
            <div
              style={{
                width: `${barFillPct}%`,
                height: "100%",
                borderRadius: 10,
                background:
                  "linear-gradient(90deg, #F59E0B 0%, #EF4444 30%, #DC2626 100%)",
                boxShadow: "0 0 28px rgba(239, 68, 68, 0.65)",
              }}
            />
          </div>

          {/* 1,800 Budget Threshold Marker at ~19.3% */}
          <div
            style={{
              position: "absolute",
              left: "19.3%",
              top: -8,
              height: 54,
              borderLeft: "2px dashed rgba(248, 250, 252, 0.72)",
              display: "flex",
              alignItems: "flex-end",
            }}
          >
            <span
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 600,
                color: COLORS.textSecondary,
                marginLeft: 8,
                transform: "translateY(22px)",
                whiteSpace: "nowrap",
              }}
            >
              ▲ 1,800 tok healthy ceiling
            </span>
          </div>
        </div>

        {/* Failure Telemetry Pills */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr 1fr",
            gap: 20,
            marginTop: 14,
          }}
        >
          {[
            {
              prog: pill1,
              label: "STALE CONTRADICTIONS",
              value: "7 stale rows leaked",
              accent: COLORS.amber,
              bg: COLORS.amberSoft,
              border: COLORS.amberBorder,
            },
            {
              prog: pill2,
              label: "MEMORY FIREWALL",
              value: "0/2 prompt injections blocked",
              accent: COLORS.crimsonBright,
              bg: COLORS.crimsonSoft,
              border: COLORS.crimsonBorder,
            },
            {
              prog: pill3,
              label: "CONTEXT LATENCY",
              value: "6,085 ms cold boot",
              accent: COLORS.crimsonBright,
              bg: "rgba(255, 255, 255, 0.04)",
              border: COLORS.borderDarkStrong,
            },
          ].map((item, idx) => (
            <div
              key={idx}
              style={{
                opacity: item.prog,
                transform: `translateY(${interpolate(item.prog, [0, 1], [18, 0])}px)`,
                padding: "18px 22px",
                borderRadius: 14,
                backgroundColor: item.bg,
                border: `1px solid ${item.border}`,
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  color: COLORS.textSecondary,
                  marginBottom: 8,
                }}
              >
                {item.label}
              </div>
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 22,
                  fontWeight: 700,
                  color: item.accent,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {item.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};
