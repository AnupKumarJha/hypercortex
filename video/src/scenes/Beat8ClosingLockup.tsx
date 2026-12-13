import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig } from "../components/CameraRig";
import { FilmAtmosphere, HyperCortexMonolith } from "../components/FilmAtmosphere";
import { KeystrokePill } from "../components/KeystrokePill";
import { KineticLine } from "../components/KineticType";
import { CAM_DOLLY, COLORS, FONTS, SNAP_SPRING, prog } from "../theme";

const INIT_CMD = "npx -y hypercortex-os init";

export const Beat8ClosingLockup: React.FC<{
  durationInFrames?: number;
  fastMode?: boolean;
}> = ({ durationInFrames = 240, fastMode = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timeline supports both 240f Quiet Close (60s film) and 165f X Teaser lockup
  const typeStart = fastMode ? 4 : 6;
  const typeEnd = fastMode ? 44 : 60;
  const enterFrame = fastMode ? 46 : 64;
  const lockupStart = fastMode ? 60 : 98;

  // Part A: Quiet Terminal Capsule (types command -> Enter -> instant 38 ms boot check)
  const termIn = prog(frame, 0, 14, CAM_DOLLY);
  const termOut = prog(frame, lockupStart - 8, lockupStart + 10, CAM_DOLLY);
  const termOp = Math.min(termIn, 1 - termOut);
  const termZoom = interpolate(frame, [0, lockupStart], [1.06, 0.99], {
    extrapolateRight: "clamp",
  });

  const typedChars = Math.floor(
    interpolate(frame, [typeStart, typeEnd], [0, INIT_CMD.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const showCursor = frame < enterFrame && Math.floor(frame / 7) % 2 === 0;
  const confirmOp = prog(frame, enterFrame + 2, enterFrame + 12, CAM_DOLLY);

  // Part B: Museum Brand Lockup Finale (verified cleanly at global f1765 = local f205!)
  const lockSpring = spring({
    frame: Math.max(0, frame - lockupStart),
    fps,
    config: SNAP_SPRING,
  });
  const lockOp = prog(frame, lockupStart, lockupStart + 18, CAM_DOLLY);
  const lockScale = interpolate(lockSpring, [0, 1], [0.93, 1]);
  const sheen = prog(frame, lockupStart + 14, lockupStart + 72, CAM_DOLLY);
  const domainOp = prog(frame, lockupStart + 18, lockupStart + 36, CAM_DOLLY);
  const punchStart = lockupStart + 30;

  // Subtle loop-friendly micro-fade only in fastMode (X autoplay loop) on final 5 frames
  const loopTail = fastMode
    ? interpolate(frame, [durationInFrames - 6, durationInFrames], [1, 0.85], {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
      })
    : 1;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, opacity: loopTail }}>
      {/* 35mm Emerald Horizon Gallery Plate */}
      <FilmAtmosphere
        plate="emerald"
        plateOpacity={0.78}
        darkGlaze={0.30}
        accentTint="emerald"
        durationInFrames={durationInFrames}
        plateScaleFrom={1.04}
        plateScaleTo={1.09}
        vignetteStrength={0.62}
      />

      {/* PART A: Minimalist Obsidian Terminal Capsule */}
      {frame <= lockupStart + 12 && (
        <CameraRig zoom={termZoom} rotX={interpolate(termIn, [0, 1], [5, 0])}>
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              opacity: termOp,
            }}
          >
            <div
              style={{
                width: 1120,
                borderRadius: 22,
                backgroundColor: "rgba(9, 12, 18, 0.92)",
                border: `1px solid ${COLORS.borderStrong}`,
                boxShadow:
                  "0 44px 120px rgba(0,0,0,0.88), 0 0 70px rgba(16, 185, 129, 0.16), inset 0 1px 0 rgba(245,242,235,0.28)",
                padding: "36px 42px",
                position: "relative",
              }}
            >
              {/* 1px Top Specular Rim */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 36,
                  right: 36,
                  height: 1.5,
                  background: COLORS.glassRimTop,
                }}
              />

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 38,
                    fontWeight: 700,
                    letterSpacing: "-0.02em",
                    color: COLORS.warmBone,
                  }}
                >
                  <span style={{ color: COLORS.emeraldCore, marginRight: 16 }}>$</span>
                  {INIT_CMD.slice(0, typedChars)}
                  {showCursor && (
                    <span
                      style={{
                        display: "inline-block",
                        width: 18,
                        height: 36,
                        backgroundColor: COLORS.electricSky,
                        marginLeft: 6,
                        verticalAlign: "middle",
                        borderRadius: 2,
                      }}
                    />
                  )}
                </div>

                <KeystrokePill
                  label="↵"
                  pressAge={frame - enterFrame}
                  accent="emerald"
                  opacity={prog(frame, typeEnd - 6, typeEnd + 2)}
                />
              </div>

              {/* Instant Single-Line Emerald Boot Confirmation */}
              <div
                style={{
                  marginTop: 26,
                  paddingTop: 22,
                  borderTop: "1px solid rgba(245, 242, 235, 0.08)",
                  opacity: confirmOp,
                  transform: `translateY(${interpolate(confirmOp, [0, 1], [10, 0])}px)`,
                  fontFamily: FONTS.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: COLORS.emeraldCore,
                }}
              >
                ✓ Cortex initialized &middot; 627 tok L0 &middot; Git vault + MCP ready (38 ms)
              </div>
            </div>
          </AbsoluteFill>
        </CameraRig>
      )}

      {/* PART B: Iconic Museum-Grade Brand Lockup */}
      {frame >= lockupStart && (
        <CameraRig zoom={lockScale}>
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              opacity: lockOp,
              padding: "60px 120px",
            }}
          >
            {/* Glowing H• Monolith */}
            <HyperCortexMonolith size={106} glow sheenProgress={sheen} />

            {/* Hero Wordmark */}
            <div
              style={{
                marginTop: 28,
                fontFamily: FONTS.display,
                fontSize: 102,
                fontWeight: 800,
                letterSpacing: "-0.048em",
                lineHeight: 1.0,
                color: COLORS.warmBone,
                textShadow: "0 18px 64px rgba(0, 0, 0, 0.78)",
              }}
            >
              HyperCortex
            </div>

            {/* Sleek Glass CLI Command Capsule */}
            <div
              style={{
                marginTop: 34,
                opacity: domainOp,
                transform: `translateY(${interpolate(domainOp, [0, 1], [14, 0])}px)`,
                padding: "16px 34px",
                borderRadius: 16,
                backgroundColor: "rgba(9, 13, 18, 0.88)",
                border: `1px solid ${COLORS.borderStrong}`,
                boxShadow:
                  "0 24px 64px rgba(0,0,0,0.72), inset 0 1px 0 rgba(245,242,235,0.26)",
                fontFamily: FONTS.mono,
                fontSize: 26,
                fontWeight: 700,
                color: COLORS.warmBone,
              }}
            >
              <span style={{ color: COLORS.emeraldCore, marginRight: 12 }}>$</span>
              npx -y hypercortex-os init
            </div>

            {/* Clean Product Domain (Zero Personal Handles!) */}
            <div
              style={{
                marginTop: 24,
                opacity: domainOp,
                display: "inline-flex",
                alignItems: "center",
                gap: 12,
                fontFamily: FONTS.mono,
                fontSize: 27,
                fontWeight: 600,
                letterSpacing: "-0.01em",
                color: COLORS.warmBone,
              }}
            >
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: 999,
                  backgroundColor: COLORS.emeraldCore,
                  boxShadow: "0 0 14px #34D399",
                }}
              />
              hypercortex-peach.vercel.app
            </div>

            {/* Final Editorial Tagline */}
            <div style={{ marginTop: 30 }}>
              <KineticLine
                frame={frame}
                start={punchStart}
                duration={20}
                trackTighten={false}
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: "italic",
                  fontSize: 54,
                  fontWeight: 400,
                  color: COLORS.warmBoneSub,
                  padding: "0 14px",
                }}
              >
                Stop choking your agents.
              </KineticLine>
            </div>
          </AbsoluteFill>
        </CameraRig>
      )}
    </AbsoluteFill>
  );
};
