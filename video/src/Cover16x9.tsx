import React from "react";
import { AbsoluteFill } from "remotion";
import { FilmAtmosphere, HyperCortexMonolith } from "./components/FilmAtmosphere";
import { GlassWindow } from "./components/GlassWindow";
import { COLORS, FONTS } from "./theme";

/**
 * Asymmetric 16:9 Apple / Linear Keynote Poster (1920x1080)
 * Composited over 35mm architectural studio plate (plate-emerald-horizon.jpg).
 * Left 44%: Generous museum editorial typography, 3 hairline-separated proof metrics, CLI pill.
 * Right 56%: Single 3D-tilted bleeding Glass Studio Bi-Temporal Fact Graph + 2 floating Z-chips.
 * 100% X summary_large_image (2:1) crop safe; zero flat comparison grids; zero personal handles.
 */
export const Cover16x9: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgObsidian,
        fontFamily: FONTS.display,
        overflow: "hidden",
      }}
    >
      {/* 35mm Emerald Horizon Architectural Lighting Plate */}
      <FilmAtmosphere
        plate="emerald"
        plateOpacity={0.82}
        darkGlaze={0.28}
        accentTint="emerald"
        plateScaleFrom={1.04}
        plateScaleTo={1.04}
        panX={[0, 0]}
        panY={[0, 0]}
        vignetteStrength={0.62}
        grainOpacity={0.028}
      />

      {/* Asymmetric Diagonal Volumetric Key Shaft Illuminating 3D Right Stage */}
      <div
        style={{
          position: "absolute",
          top: -220,
          right: 120,
          width: 680,
          height: 1520,
          transform: "rotate(-18deg)",
          background:
            "linear-gradient(90deg, transparent, rgba(56,189,248,0.12), rgba(16,185,129,0.16), transparent)",
          filter: "blur(52px)",
          pointerEvents: "none",
        }}
      />

      {/* LEFT EDITORIAL COLUMN (x: 96..850, strictly within 2:1 X card crop y: 92..988) */}
      <div
        style={{
          position: "absolute",
          left: 96,
          top: 94,
          bottom: 94,
          width: 756,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          zIndex: 20,
        }}
      >
        {/* 1. Brand Pill */}
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <HyperCortexMonolith size={52} glow />
          <div>
            <div
              style={{
                fontFamily: FONTS.display,
                fontSize: 30,
                fontWeight: 800,
                letterSpacing: "-0.035em",
                color: COLORS.warmBone,
                lineHeight: 1.05,
              }}
            >
              HyperCortex
            </div>
            <div
              style={{
                fontFamily: FONTS.mono,
                fontSize: 13,
                fontWeight: 700,
                letterSpacing: "0.12em",
                color: COLORS.emeraldCore,
                marginTop: 5,
              }}
            >
              MIT OPEN SOURCE &middot; 0 NPM DEPS
            </div>
          </div>
        </div>

        {/* 2. Monumental 3-Line Editorial Headline */}
        <div>
          <div
            style={{
              fontFamily: FONTS.display,
              fontSize: 88,
              fontWeight: 800,
              letterSpacing: "-0.048em",
              lineHeight: 0.99,
              color: COLORS.warmBone,
            }}
          >
            Agent memory
            <br />
            that versions
          </div>
          <div
            style={{
              fontFamily: FONTS.serif,
              fontStyle: "italic",
              fontSize: 112,
              fontWeight: 400,
              lineHeight: 0.96,
              color: COLORS.emeraldCore,
              marginTop: 4,
              textShadow: "0 0 44px rgba(52, 211, 153, 0.28)",
            }}
          >
            like code.
          </div>

          {/* 3. Three Surgical Single-Line Proof Metrics (Hairline Separated — Zero Nested Boxes!) */}
          <div
            style={{
              marginTop: 40,
              display: "flex",
              alignItems: "center",
              gap: 28,
              fontFamily: FONTS.mono,
            }}
          >
            {[
              { val: "627 tok", sub: "L0 (-93.3%)", c: COLORS.emeraldCore },
              { val: "0.47 ms", sub: "1k-Fact p50", c: COLORS.electricSky },
              { val: "44/44", sub: "Firewall CI", c: COLORS.warmBone },
            ].map((m, idx) => (
              <React.Fragment key={m.val}>
                {idx > 0 && (
                  <div
                    style={{
                      width: 1,
                      height: 44,
                      backgroundColor: "rgba(245, 242, 235, 0.16)",
                    }}
                  />
                )}
                <div>
                  <div
                    style={{
                      fontSize: 32,
                      fontWeight: 800,
                      letterSpacing: "-0.03em",
                      color: m.c,
                      lineHeight: 1.05,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {m.val}
                  </div>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: COLORS.slateBody,
                      marginTop: 5,
                    }}
                  >
                    {m.sub}
                  </div>
                </div>
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 4 & 5. Hero CLI Glass Capsule + Clean Domain Footer */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              alignSelf: "flex-start",
              padding: "16px 28px",
              borderRadius: 15,
              backgroundColor: "rgba(9, 13, 18, 0.90)",
              border: `1px solid ${COLORS.borderStrong}`,
              boxShadow:
                "0 20px 56px rgba(0,0,0,0.72), inset 0 1px 0 rgba(245,242,235,0.28)",
              fontFamily: FONTS.mono,
              fontSize: 23,
              fontWeight: 700,
              color: COLORS.warmBone,
            }}
          >
            <span style={{ color: COLORS.emeraldCore, marginRight: 12 }}>$</span>
            npx -y hypercortex-os init
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 600,
              color: COLORS.warmBoneSub,
            }}
          >
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: 999,
                backgroundColor: COLORS.emeraldCore,
                boxShadow: "0 0 12px #34D399",
              }}
            />
            hypercortex-peach.vercel.app
          </div>
        </div>
      </div>

      {/* RIGHT 3D PRODUCT STAGE (x: 880..1990 — Intentionally Bleeds Past Right Edge!) */}
      <div
        style={{
          position: "absolute",
          left: 876,
          top: 0,
          bottom: 0,
          width: 1120,
          perspective: 1400,
          perspectiveOrigin: "30% 50%",
          display: "flex",
          alignItems: "center",
        }}
      >
        <div
          style={{
            position: "relative",
            transformStyle: "preserve-3d",
            transform: "rotateX(8deg) rotateY(-15deg) rotateZ(-1deg)",
          }}
        >
          {/* Ambient Floor Shadow under 3D Window */}
          <div
            style={{
              position: "absolute",
              left: 40,
              right: 40,
              bottom: -56,
              height: 90,
              borderRadius: 999,
              backgroundColor: "rgba(0, 0, 0, 0.85)",
              filter: "blur(36px)",
              transform: "translateZ(-60px)",
            }}
          />

          {/* Main 3D-Tilted Glass Studio Bi-Temporal Fact Graph Window */}
          <GlassWindow
            width={1040}
            height={525}
            title="HyperCortex Studio — semantic-facts.md  ·  commit a9f3c21"
            accent="emerald"
            sheenProgress={0.42}
          >
            <div style={{ padding: "26px 32px", fontFamily: FONTS.mono, flex: 1 }}>
              {/* Column Header */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "88px 110px 168px 1fr",
                  paddingBottom: 14,
                  borderBottom: "1px solid rgba(245,242,235,0.09)",
                  fontSize: 12,
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  color: COLORS.slateDim,
                }}
              >
                <span>ID</span>
                <span>ENTITY</span>
                <span>CLAIM</span>
                <span>BI-TEMPORAL STATUS</span>
              </div>

              {/* Active F-12 Row */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "88px 110px 168px 1fr",
                  alignItems: "center",
                  padding: "24px 16px",
                  margin: "12px -16px 0 -16px",
                  borderRadius: 14,
                  backgroundColor: "rgba(16, 185, 129, 0.11)",
                  border: "1px solid rgba(16, 185, 129, 0.36)",
                }}
              >
                <span style={{ fontSize: 22, fontWeight: 800, color: COLORS.emeraldCore }}>
                  F-12
                </span>
                <span style={{ fontSize: 21, fontWeight: 700, color: COLORS.warmBone }}>
                  ARR
                </span>
                <span style={{ fontSize: 30, fontWeight: 800, color: COLORS.emeraldCore }}>
                  $2.40M
                </span>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span
                    style={{
                      padding: "6px 12px",
                      borderRadius: 7,
                      backgroundColor: "rgba(16,185,129,0.22)",
                      border: "1px solid rgba(16,185,129,0.55)",
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: COLORS.emeraldCore,
                    }}
                  >
                    ● ACTIVE
                  </span>
                  <span
                    style={{
                      padding: "6px 12px",
                      borderRadius: 7,
                      backgroundColor: "rgba(56,189,248,0.16)",
                      border: "1px solid rgba(56,189,248,0.42)",
                      fontSize: 13.5,
                      fontWeight: 800,
                      color: COLORS.electricSky,
                    }}
                  >
                    git a9f3c21
                  </span>
                </div>
              </div>

              {/* Superseded F-01 Row */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "88px 110px 168px 1fr",
                  alignItems: "center",
                  padding: "24px 16px",
                  margin: "10px -16px 0 -16px",
                  borderRadius: 14,
                  backgroundColor: "rgba(245, 158, 11, 0.08)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                }}
              >
                <span style={{ fontSize: 21, fontWeight: 800, color: COLORS.amberSupersede }}>
                  F-01
                </span>
                <span style={{ fontSize: 20, fontWeight: 600, color: COLORS.slateBody }}>
                  ARR
                </span>
                <div style={{ position: "relative", width: "fit-content" }}>
                  <span style={{ fontSize: 28, fontWeight: 700, color: COLORS.slateDim }}>
                    $1.82M
                  </span>
                  <div
                    style={{
                      position: "absolute",
                      left: -4,
                      top: "52%",
                      right: -4,
                      height: 3.5,
                      backgroundColor: COLORS.amberSupersede,
                      boxShadow: "0 0 12px rgba(245, 158, 11, 0.8)",
                    }}
                  />
                </div>
                <span
                  style={{
                    width: "fit-content",
                    padding: "6px 12px",
                    borderRadius: 7,
                    backgroundColor: "rgba(245, 158, 11, 0.2)",
                    border: `1px solid ${COLORS.amberBorder}`,
                    fontSize: 13.5,
                    fontWeight: 800,
                    color: "#FCD34D",
                  }}
                >
                  SUPERSEDED &middot; Invalid_At: 2026-12-13
                </span>
              </div>

              {/* Supporting Active Rows */}
              {[
                { id: "F-04", ent: "Store", val: "Local Git + L0", st: "● ACTIVE" },
                { id: "F-09", ent: "Policy", val: "Air-Gap Strict", st: "● ACTIVE" },
              ].map((r) => (
                <div
                  key={r.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "88px 110px 168px 1fr",
                    alignItems: "center",
                    padding: "20px 0",
                    borderBottom: "1px solid rgba(245,242,235,0.06)",
                    opacity: 0.72,
                  }}
                >
                  <span style={{ fontSize: 17, color: COLORS.slateBody }}>{r.id}</span>
                  <span style={{ fontSize: 17, color: COLORS.warmBoneSub }}>{r.ent}</span>
                  <span style={{ fontSize: 17, color: COLORS.warmBoneSub }}>{r.val}</span>
                  <span style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.emeraldCore }}>
                    {r.st}
                  </span>
                </div>
              ))}
            </div>
          </GlassWindow>

          {/* Z-Floating Chip #1 (Top-Left Corner): Notion Migration Compression */}
          <div
            style={{
              position: "absolute",
              top: -48,
              left: 16,
              transform: "translateZ(65px)",
              padding: "14px 22px",
              borderRadius: 14,
              backgroundColor: "rgba(8, 16, 15, 0.96)",
              border: `1.5px solid ${COLORS.emeraldCore}`,
              boxShadow:
                "0 24px 64px rgba(0,0,0,0.85), 0 0 42px rgba(16, 185, 129, 0.34)",
              fontFamily: FONTS.mono,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: COLORS.slateBody,
              }}
            >
              NOTION MIGRATION
            </span>
            <span style={{ fontSize: 18, fontWeight: 800, color: COLORS.warmBone }}>
              <span style={{ color: COLORS.vermilion, textDecoration: "line-through", opacity: 0.7 }}>
                9,400
              </span>{" "}
              &rarr; <span style={{ color: COLORS.emeraldCore }}>627 tok (-93.3%)</span>
            </span>
          </div>

          {/* Z-Floating Chip #2 (Bottom-Left Corner): Deterministic Memory Firewall */}
          <div
            style={{
              position: "absolute",
              bottom: -32,
              left: -22,
              transform: "translateZ(75px)",
              padding: "15px 24px",
              borderRadius: 14,
              backgroundColor: "rgba(14, 11, 16, 0.97)",
              border: `1.5px solid ${COLORS.vermilionBorder}`,
              boxShadow:
                "0 28px 72px rgba(0,0,0,0.88), 0 0 44px rgba(255, 69, 58, 0.28)",
              fontFamily: FONTS.mono,
              display: "flex",
              alignItems: "center",
              gap: 14,
            }}
          >
            <span
              style={{
                fontSize: 12,
                fontWeight: 800,
                letterSpacing: "0.1em",
                color: "#FCA5A5",
              }}
            >
              FIREWALL
            </span>
            <span style={{ fontSize: 18, fontWeight: 800, color: COLORS.warmBone }}>
              HTTP -32003 BLOCKED
            </span>
            <span
              style={{
                fontSize: 15,
                fontWeight: 800,
                color: COLORS.emeraldCore,
                padding: "3px 10px",
                borderRadius: 6,
                backgroundColor: "rgba(16, 185, 129, 0.16)",
              }}
            >
              0.47 ms
            </span>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
