import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, DepthLayer } from "../components/CameraRig";
import { FilmAtmosphere } from "../components/FilmAtmosphere";
import { GlassWindow } from "../components/GlassWindow";
import { KeystrokePill } from "../components/KeystrokePill";
import { KineticLine } from "../components/KineticType";
import { CAM_DOLLY, COLORS, FONTS, SNAP_SPRING, WHIP_CUT, prog } from "../theme";

const CLI_CMD = 'hypercortex fact add ARR "$2.40M" --verified';

export const Beat4BiTemporalGit: React.FC<{
  durationInFrames?: number;
  fastMode?: boolean;
}> = ({ durationInFrames = 270, fastMode = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const cmdStart = fastMode ? 0 : 45;
  const enterFrame = fastMode ? 12 : 98;
  const mutateStart = fastMode ? 14 : 100;
  const strikeStart = fastMode ? 24 : 116;
  const pullBackStart = fastMode ? 48 : 180;

  // Camera Choreography: Macro angled arrival -> subtle pan right -> level pull-back revealing thesis!
  const arrive = prog(frame, 0, fastMode ? 12 : 36, CAM_DOLLY);
  const trackRight = prog(frame, mutateStart, mutateStart + 64, CAM_DOLLY);
  const pullBack = prog(frame, pullBackStart, Math.min(durationInFrames - 18, pullBackStart + 58), CAM_DOLLY);
  const whipOut = prog(frame, durationInFrames - 14, durationInFrames, WHIP_CUT);

  const zoom =
    interpolate(arrive, [0, 1], [1.28, 1.15]) -
    interpolate(pullBack, [0, 1], [0, 0.17]);
  const rotX =
    interpolate(arrive, [0, 1], [8.5, 6.5]) -
    interpolate(pullBack, [0, 1], [0, 3.8]);
  const rotY =
    interpolate(arrive, [0, 1], [-10.5, -7.5]) +
    interpolate(pullBack, [0, 1], [0, 7.5]);
  const camX =
    interpolate(trackRight, [0, 1], [26, -16]) -
    interpolate(whipOut, [0, 1], [0, 420]);
  const camY = interpolate(pullBack, [0, 1], [10, 42]);
  const camOp = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Command Drawer typing
  const drawerIn = prog(frame, cmdStart, cmdStart + 14, CAM_DOLLY);
  const drawerOut = prog(frame, pullBackStart - 8, pullBackStart + 10, CAM_DOLLY);
  const drawerOp = fastMode ? 0 : Math.min(drawerIn, 1 - drawerOut);
  const typedLen = Math.floor(
    interpolate(frame, [cmdStart + 6, enterFrame - 4], [0, CLI_CMD.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );

  // Atomic Bi-Temporal Mutation (F-12 inserts, F-01 strikes through -> SUPERSEDED, Git SHA a9f3c21 spawns!)
  const scanX = interpolate(frame, [mutateStart, mutateStart + 26], [-240, 1560], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: CAM_DOLLY,
  });
  const scanOp =
    frame >= mutateStart && frame <= mutateStart + 26
      ? interpolate(frame, [mutateStart, mutateStart + 8, mutateStart + 26], [0, 1, 0])
      : 0;

  const f12Spring = spring({
    frame: Math.max(0, frame - (mutateStart + 4)),
    fps,
    config: SNAP_SPRING,
  });
  const f12Height = interpolate(f12Spring, [0, 1], [0, 86]);
  const f12Op = prog(frame, mutateStart + 5, mutateStart + 18);

  const strikeProg = prog(frame, strikeStart, strikeStart + 28, CAM_DOLLY);
  const isSuperseded = strikeProg > 0.35;

  const gitNodeSpring = spring({
    frame: Math.max(0, frame - (mutateStart + 12)),
    fps,
    config: SNAP_SPRING,
  });
  const gitNodeOp = prog(frame, mutateStart + 12, mutateStart + 24);
  const gitLinkDraw = prog(frame, mutateStart + 14, mutateStart + 36, CAM_DOLLY);

  // Top editorial thesis glides cleanly into sky above leveled glass window
  const thesisOp = prog(frame, pullBackStart + 6, pullBackStart + 24, CAM_DOLLY);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, opacity: camOp }}>
      <FilmAtmosphere
        plate="obsidian"
        plateOpacity={0.68}
        darkGlaze={0.32}
        accentTint="sky"
        durationInFrames={durationInFrames}
      />

      {/* Upper Monumental Editorial Thesis (reveals cleanly on pull-back) */}
      {thesisOp > 0.01 && (
        <div
          style={{
            position: "absolute",
            top: 62,
            left: 0,
            right: 0,
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            gap: 20,
            zIndex: 30,
            opacity: thesisOp,
          }}
        >
          <KineticLine
            frame={frame}
            start={pullBackStart + 6}
            duration={16}
            style={{
              fontFamily: FONTS.display,
              fontSize: 58,
              fontWeight: 800,
              letterSpacing: "-0.04em",
              color: COLORS.warmBone,
            }}
          >
            Agent memory that
          </KineticLine>
          <KineticLine
            frame={frame}
            start={pullBackStart + 14}
            duration={18}
            trackTighten={false}
            style={{
              fontFamily: FONTS.serif,
              fontStyle: "italic",
              fontSize: 74,
              fontWeight: 400,
              background: "linear-gradient(90deg, #38BDF8 0%, #34D399 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              padding: "0 10px",
            }}
          >
            versions like code.
          </KineticLine>
        </div>
      )}

      <CameraRig zoom={zoom} rotX={rotX} rotY={rotY} x={camX} y={camY}>
        {/* Layer 0: Obsidian Glass Bi-Temporal Fact Ledger + Live Git Spine */}
        <DepthLayer
          z={0}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <GlassWindow
            width={1580}
            height={660}
            title="HyperCortex — semantic-facts.md  ·  Bi-Temporal Git Graph"
            accent="sky"
            sheenProgress={prog(frame, 20, 140)}
            rightSlot={
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "4px 12px",
                  borderRadius: 999,
                  backgroundColor: "rgba(16, 185, 129, 0.16)",
                  border: `1px solid ${COLORS.emeraldBorder}`,
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 800,
                  color: COLORS.emeraldCore,
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 999,
                    backgroundColor: COLORS.emeraldCore,
                    boxShadow: "0 0 8px #34D399",
                  }}
                />
                0 ACTIVE CONTRADICTIONS
              </div>
            }
          >
            {/* Electric-Sky Specular Commit Scan Beam */}
            {scanOp > 0.01 && (
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  bottom: 0,
                  left: scanX,
                  width: 240,
                  background:
                    "linear-gradient(90deg, transparent, rgba(56, 189, 248, 0.24), transparent)",
                  opacity: scanOp,
                  pointerEvents: "none",
                  zIndex: 25,
                }}
              />
            )}

            <div style={{ display: "flex", flex: 1, position: "relative" }}>
              {/* LEFT 72%: Semantic Fact Ledger */}
              <div
                style={{
                  width: "72%",
                  borderRight: "1px solid rgba(245, 242, 235, 0.09)",
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                {/* Column Header */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "94px 140px 180px 236px 1fr",
                    padding: "16px 28px",
                    borderBottom: "1px solid rgba(245, 242, 235, 0.08)",
                    fontFamily: FONTS.mono,
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    color: COLORS.slateDim,
                  }}
                >
                  <span>FACT ID</span>
                  <span>ENTITY</span>
                  <span>CLAIM</span>
                  <span>VALID WINDOW</span>
                  <span>BI-TEMPORAL STATUS</span>
                </div>

                {/* Newly Inserted F-12 Row */}
                <div
                  style={{
                    height: f12Height,
                    overflow: "hidden",
                    opacity: f12Op,
                    backgroundColor: "rgba(16, 185, 129, 0.09)",
                    borderBottom:
                      f12Height > 4
                        ? "1px solid rgba(16, 185, 129, 0.34)"
                        : "none",
                  }}
                >
                  <div
                    style={{
                      height: 86,
                      display: "grid",
                      gridTemplateColumns: "94px 140px 180px 236px 1fr",
                      alignItems: "center",
                      padding: "0 28px",
                    }}
                  >
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 21,
                        fontWeight: 800,
                        color: COLORS.emeraldCore,
                      }}
                    >
                      F-12
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 21,
                        fontWeight: 700,
                        color: COLORS.warmBone,
                      }}
                    >
                      ARR
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 28,
                        fontWeight: 800,
                        color: COLORS.emeraldCore,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      $2.40M
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 14.5,
                        color: COLORS.warmBoneSub,
                        whiteSpace: "nowrap",
                      }}
                    >
                      2026-12-13 &rarr; &infin;
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: COLORS.emeraldCore,
                          backgroundColor: "rgba(16, 185, 129, 0.18)",
                          border: "1px solid rgba(16, 185, 129, 0.55)",
                          padding: "5px 12px",
                          borderRadius: 7,
                        }}
                      >
                        ● ACTIVE
                      </span>
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 12.5,
                          fontWeight: 700,
                          color: COLORS.electricSky,
                          backgroundColor: "rgba(56, 189, 248, 0.14)",
                          border: "1px solid rgba(56, 189, 248, 0.34)",
                          padding: "5px 10px",
                          borderRadius: 7,
                          whiteSpace: "nowrap",
                        }}
                      >
                        Supersedes F-01
                      </span>
                    </div>
                  </div>
                </div>

                {/* Row F-01: Strikes through & flips amber SUPERSEDED · Invalid_At */}
                <div
                  style={{
                    height: 92,
                    display: "grid",
                    gridTemplateColumns: "94px 140px 180px 236px 1fr",
                    alignItems: "center",
                    padding: "0 28px",
                    backgroundColor: isSuperseded
                      ? "rgba(245, 158, 11, 0.09)"
                      : "transparent",
                    borderBottom: "1px solid rgba(245, 242, 235, 0.08)",
                  }}
                >
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 20,
                      fontWeight: 800,
                      color: isSuperseded ? COLORS.amberSupersede : COLORS.warmBone,
                    }}
                  >
                    F-01
                  </span>
                  <span
                    style={{
                      fontFamily: FONTS.display,
                      fontSize: 20,
                      fontWeight: 600,
                      color: isSuperseded ? COLORS.slateBody : COLORS.warmBone,
                    }}
                  >
                    ARR
                  </span>
                  <div style={{ position: "relative", width: "fit-content" }}>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 27,
                        fontWeight: 700,
                        color: isSuperseded ? COLORS.slateDim : COLORS.warmBone,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      $1.82M
                    </span>
                    {/* Animated Amber Strikethrough Bar */}
                    <div
                      style={{
                        position: "absolute",
                        left: -4,
                        top: "52%",
                        height: 3.5,
                        width: `calc(${strikeProg * 100}% + 8px)`,
                        backgroundColor: COLORS.amberSupersede,
                        boxShadow: "0 0 14px rgba(245, 158, 11, 0.8)",
                        borderRadius: 2,
                      }}
                    />
                  </div>
                  <span
                    style={{
                      fontFamily: FONTS.mono,
                      fontSize: 14.5,
                      color: COLORS.slateBody,
                      whiteSpace: "nowrap",
                    }}
                  >
                    2026-03-01 &rarr; {isSuperseded ? "2026-12-13" : "∞"}
                  </span>
                  <div>
                    {isSuperseded ? (
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: "#FCD34D",
                          backgroundColor: "rgba(245, 158, 11, 0.18)",
                          border: `1px solid ${COLORS.amberBorder}`,
                          padding: "6px 12px",
                          borderRadius: 7,
                          whiteSpace: "nowrap",
                        }}
                      >
                        SUPERSEDED &middot; Invalid_At: 2026-12-13
                      </span>
                    ) : (
                      <span
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 13.5,
                          fontWeight: 800,
                          color: COLORS.emeraldCore,
                          backgroundColor: "rgba(16, 185, 129, 0.14)",
                          border: "1px solid rgba(16, 185, 129, 0.42)",
                          padding: "5px 12px",
                          borderRadius: 7,
                        }}
                      >
                        ● ACTIVE
                      </span>
                    )}
                  </div>
                </div>

                {/* Supporting Static Active Facts */}
                {[
                  { id: "F-04", ent: "Primary Store", val: "Local Git + L0", win: "2026-01-12 → ∞" },
                  { id: "F-09", ent: "Firewall", val: "Air-Gap Strict", win: "2026-06-03 → ∞" },
                ].map((r) => (
                  <div
                    key={r.id}
                    style={{
                      height: 76,
                      display: "grid",
                      gridTemplateColumns: "94px 140px 180px 236px 1fr",
                      alignItems: "center",
                      padding: "0 28px",
                      borderBottom: "1px solid rgba(245, 242, 235, 0.05)",
                      opacity: 0.72,
                    }}
                  >
                    <span style={{ fontFamily: FONTS.mono, fontSize: 17, color: COLORS.slateBody }}>
                      {r.id}
                    </span>
                    <span style={{ fontSize: 17, fontWeight: 600, color: COLORS.warmBoneSub }}>
                      {r.ent}
                    </span>
                    <span style={{ fontFamily: FONTS.mono, fontSize: 17, color: COLORS.warmBoneSub }}>
                      {r.val}
                    </span>
                    <span style={{ fontFamily: FONTS.mono, fontSize: 14, color: COLORS.slateDim }}>
                      {r.win}
                    </span>
                    <span
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 12.5,
                        fontWeight: 700,
                        color: COLORS.emeraldCore,
                      }}
                    >
                      ● ACTIVE
                    </span>
                  </div>
                ))}
              </div>

              {/* RIGHT 28%: Live Git Branch Spine */}
              <div
                style={{
                  width: "28%",
                  backgroundColor: "rgba(7, 10, 16, 0.72)",
                  padding: "20px 24px",
                  position: "relative",
                  fontFamily: FONTS.mono,
                }}
              >
                <div
                  style={{
                    fontSize: 12,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    color: COLORS.electricSky,
                    marginBottom: 24,
                  }}
                >
                  GIT BRANCH SPINE &middot; main
                </div>

                {/* Vertical Electric-Sky Branch Rail */}
                <div
                  style={{
                    position: "absolute",
                    left: 38,
                    top: 72,
                    bottom: 42,
                    width: 2.5,
                    background:
                      "linear-gradient(180deg, #38BDF8 0%, rgba(56, 189, 248, 0.25) 100%)",
                  }}
                />

                {/* Spawned Top Commit Node: a9f3c21 */}
                <div
                  style={{
                    opacity: gitNodeOp,
                    transform: `scale(${interpolate(gitNodeSpring, [0, 1], [0.85, 1])})`,
                    marginLeft: 32,
                    marginBottom: 26,
                    padding: "16px 18px",
                    borderRadius: 14,
                    backgroundColor: "rgba(56, 189, 248, 0.14)",
                    border: `1.5px solid ${COLORS.skyBorder}`,
                    boxShadow: "0 0 38px rgba(56, 189, 248, 0.28)",
                    position: "relative",
                  }}
                >
                  {/* Glowing Node Dot */}
                  <div
                    style={{
                      position: "absolute",
                      left: -25,
                      top: 22,
                      width: 15,
                      height: 15,
                      borderRadius: 999,
                      backgroundColor: COLORS.electricSky,
                      boxShadow: "0 0 18px #38BDF8",
                      border: "2.5px solid #050608",
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <span style={{ fontSize: 20, fontWeight: 800, color: COLORS.electricSky }}>
                      a9f3c21
                    </span>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 800,
                        color: COLORS.emeraldCore,
                        padding: "2px 8px",
                        borderRadius: 5,
                        backgroundColor: "rgba(16,185,129,0.18)",
                      }}
                    >
                      HEAD
                    </span>
                  </div>
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: COLORS.warmBone, marginTop: 6 }}>
                    +F-12 ARR $2.40M
                  </div>
                  <div style={{ fontSize: 12, color: "#FCD34D", marginTop: 3 }}>
                    ~F-01 SUPERSEDED &middot; 0 conflicts
                  </div>
                </div>

                {/* Prior Git Commits */}
                {[
                  { sha: "7c1e04b", msg: "guard(airgap): lock vault rules" },
                  { sha: "3d8a91f", msg: "init(cortex): compile L0 627 tok" },
                ].map((c) => (
                  <div
                    key={c.sha}
                    style={{
                      marginLeft: 32,
                      marginBottom: 20,
                      padding: "13px 16px",
                      borderRadius: 12,
                      backgroundColor: "rgba(255, 255, 255, 0.03)",
                      border: "1px solid rgba(245, 242, 235, 0.08)",
                      position: "relative",
                      opacity: 0.72,
                    }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        left: -23,
                        top: 20,
                        width: 11,
                        height: 11,
                        borderRadius: 999,
                        backgroundColor: COLORS.slateBody,
                        border: "2px solid #050608",
                      }}
                    />
                    <div style={{ fontSize: 15, fontWeight: 700, color: COLORS.warmBoneSub }}>
                      {c.sha}
                    </div>
                    <div style={{ fontSize: 12.5, color: COLORS.slateBody, marginTop: 4 }}>
                      {c.msg}
                    </div>
                  </div>
                ))}
              </div>

              {/* Animated SVG Causal Link Connecting F-12 Directly to Git Node a9f3c21 */}
              {gitLinkDraw > 0.01 && (
                <svg
                  width="1580"
                  height="614"
                  viewBox="0 0 1580 614"
                  style={{ position: "absolute", inset: 0, pointerEvents: "none", zIndex: 15 }}
                >
                  <path
                    d="M 1030 92 C 1110 92, 1120 96, 1170 96"
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="2.8"
                    strokeDasharray="180"
                    strokeDashoffset={interpolate(gitLinkDraw, [0, 1], [180, 0])}
                    strokeLinecap="round"
                  />
                </svg>
              )}
            </div>
          </GlassWindow>
        </DepthLayer>

        {/* Layer +1: Floating Bottom-Left Command Drawer with Raycast KeystrokePill */}
        {drawerOp > 0.01 && (
          <DepthLayer z={72} style={{ pointerEvents: "none" }}>
            <div
              style={{
                position: "absolute",
                left: 196,
                bottom: 118,
                opacity: drawerOp,
                transform: `translateY(${interpolate(drawerIn, [0, 1], [24, 0])}px)`,
                display: "flex",
                alignItems: "center",
                gap: 18,
                padding: "18px 26px",
                borderRadius: 16,
                backgroundColor: "rgba(9, 12, 19, 0.96)",
                border: `1.5px solid ${COLORS.skyBorder}`,
                boxShadow:
                  "0 28px 70px rgba(0,0,0,0.85), 0 0 44px rgba(56, 189, 248, 0.24)",
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: COLORS.warmBone,
                }}
              >
                <span style={{ color: COLORS.emeraldCore }}>$ </span>
                {CLI_CMD.slice(0, typedLen)}
                {frame < enterFrame && (
                  <span
                    style={{
                      display: "inline-block",
                      width: 10,
                      height: 22,
                      backgroundColor: COLORS.electricSky,
                      marginLeft: 4,
                      verticalAlign: "middle",
                    }}
                  />
                )}
              </div>
              <KeystrokePill
                label="↵"
                sublabel="COMMIT"
                pressAge={frame - enterFrame}
                accent="sky"
              />
            </div>
          </DepthLayer>
        )}
      </CameraRig>
    </AbsoluteFill>
  );
};
