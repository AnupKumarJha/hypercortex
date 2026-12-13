import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, DepthLayer } from "../components/CameraRig";
import { CinemaCursor, quadBezier } from "../components/CinemaCursor";
import { FilmAtmosphere, HyperCortexMonolith } from "../components/FilmAtmosphere";
import { GlassWindow } from "../components/GlassWindow";
import { CAM_DOLLY, COLORS, FONTS, IMPACT_SLAM, SNAP_SPRING, WHIP_CUT, formatInt, prog } from "../theme";

// Deterministic compile particle parameters (28 glowing emerald/sky data motes)
const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  laneY: ((i * 37) % 100) / 100, // 0..1 across vertical channel
  delay: (i * 1.65) % 18,
  speed: 0.78 + ((i * 19) % 10) * 0.045,
  size: i % 3 === 0 ? 7 : 5,
  color: i % 2 === 0 ? COLORS.emeraldCore : COLORS.electricSky,
}));

export const Beat3NotionMigration: React.FC<{
  durationInFrames?: number;
  fastMode?: boolean;
}> = ({ durationInFrames = 240, fastMode = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // In fastMode (90f for 22s X Teaser), start already open inside the compile drop!
  const clickFrame = fastMode ? 8 : 65;
  const dropFrame = fastMode ? 18 : 104;
  const compileStart = fastMode ? 22 : 108;
  const compileEnd = fastMode ? 58 : 144;
  const slamFrame = fastMode ? 56 : 140;

  // 3D Camera Orbit & Macro Push-In -> Whip Match-Cut into Beat 4
  const enterCam = prog(frame, 0, fastMode ? 12 : 34, CAM_DOLLY);
  const orbitCam = prog(frame, clickFrame, compileEnd, CAM_DOLLY);
  const exitWhip = prog(frame, durationInFrames - 24, durationInFrames, WHIP_CUT);

  const rotX =
    interpolate(enterCam, [0, 1], [14, 8]) -
    interpolate(orbitCam, [0, 1], [0, 3]) -
    interpolate(exitWhip, [0, 1], [0, 2]);
  const rotY =
    interpolate(enterCam, [0, 1], [15, 8.5]) -
    interpolate(orbitCam, [0, 1], [0, 11.5]);
  const zoom =
    interpolate(enterCam, [0, 1], [0.92, 1.0]) +
    interpolate(orbitCam, [0, 1], [0, 0.16]) +
    interpolate(exitWhip, [0, 1], [0, 0.34]);
  const camX = interpolate(exitWhip, [0, 1], [0, 220]);
  const camOp = interpolate(frame, [durationInFrames - 8, durationInFrames], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Cursor Choreography (Bézier arc to "Import from Notion" -> click -> drag file -> drop)
  let curX = 1480;
  let curY = 760;
  let curVx = 0;
  let curOp = fastMode ? 0 : prog(frame, 18, 28);
  let dragOp = 0;

  if (!fastMode) {
    if (frame <= clickFrame + 6) {
      const t = prog(frame, 22, clickFrame, CAM_DOLLY);
      const pos = quadBezier({ x: 1560, y: 780 }, { x: 1540, y: 420 }, { x: 1468, y: 274 }, t);
      const prev = quadBezier(
        { x: 1560, y: 780 },
        { x: 1540, y: 420 },
        { x: 1468, y: 274 },
        Math.max(0, t - 0.04)
      );
      curX = pos.x;
      curY = pos.y;
      curVx = pos.x - prev.x;
    } else {
      const tDrag = prog(frame, clickFrame + 10, dropFrame, CAM_DOLLY);
      const pos = quadBezier({ x: 1468, y: 274 }, { x: 1020, y: 375 }, { x: 510, y: 520 }, tDrag);
      const prev = quadBezier(
        { x: 1468, y: 274 },
        { x: 1020, y: 375 },
        { x: 510, y: 520 },
        Math.max(0, tDrag - 0.04)
      );
      curX = pos.x;
      curY = pos.y;
      curVx = pos.x - prev.x;
      dragOp =
        frame >= clickFrame + 12 && frame <= dropFrame + 4
          ? Math.min(
              prog(frame, clickFrame + 12, clickFrame + 20),
              interpolate(frame, [dropFrame - 2, dropFrame + 4], [1, 0], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              })
            )
          : 0;
      if (frame > dropFrame + 8) {
        curOp = interpolate(frame, [dropFrame + 8, dropFrame + 20], [1, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
      }
    }
  }

  // Modal Spring Entrance
  const modalSpring = spring({
    frame: Math.max(0, frame - (clickFrame + 3)),
    fps,
    config: SNAP_SPRING,
  });
  const modalVisible = frame >= clickFrame + 3;
  const modalScale = interpolate(modalSpring, [0, 1], [0.88, 1]);
  const modalOp = prog(frame, clickFrame + 3, clickFrame + 11);

  // Compile Chamber Sequence (9,400 tok -> 627 tok in 38 ms!)
  const compileProg = prog(frame, compileStart, compileEnd, CAM_DOLLY);
  const liveTokens = interpolate(compileProg, [0, 1], [9400, 627]);
  const liveMs = interpolate(compileProg, [0, 1], [0, 38]);
  const liveReduction = interpolate(compileProg, [0, 1], [0, 93.3]);
  const isCompiled = compileProg > 0.78;
  const strikeW = prog(frame, compileStart + 10, compileStart + 32, CAM_DOLLY) * 100;

  const badgeSpring = spring({
    frame: Math.max(0, frame - slamFrame),
    fps,
    config: IMPACT_SLAM,
  });
  const badgeScale = interpolate(badgeSpring, [0, 1], [1.32, 1]);
  const badgeOp = prog(frame, slamFrame, slamFrame + 7);

  // Background Studio subtle dim/blur when modal rises
  const bgDim = modalVisible ? interpolate(modalOp, [0, 1], [1, 0.38]) : 1;
  const bgBlur = modalVisible ? interpolate(modalOp, [0, 1], [0, 3.5]) : 0;

  // Hover glow on "Import from Notion" button
  const btnHover = !fastMode && frame >= clickFrame - 10 && frame <= clickFrame + 8;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, opacity: camOp }}>
      <FilmAtmosphere
        plate="obsidian"
        plateOpacity={0.66}
        darkGlaze={0.34}
        accentTint={isCompiled ? "emerald" : "sky"}
        durationInFrames={durationInFrames}
      />

      <CameraRig zoom={zoom} rotX={rotX} rotY={rotY} x={camX}>
        {/* Layer 0: Authentic 3D-Tilted HyperCortex Studio Window */}
        <DepthLayer
          z={0}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: bgDim,
            filter: bgBlur > 0.2 ? `blur(${bgBlur}px)` : undefined,
          }}
        >
          <GlassWindow
            width={1560}
            height={880}
            title="HyperCortex Studio — velagrid-workspace"
            accent={isCompiled ? "emerald" : "sky"}
            sheenProgress={prog(frame, 10, 90)}
            rightSlot={
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 700,
                  color: COLORS.emeraldCore,
                }}
              >
                GIT: main &middot; 0 CONFLICTS
              </span>
            }
          >
            <div style={{ display: "flex", flex: 1 }}>
              {/* Studio Left Sidebar */}
              <div
                style={{
                  width: 286,
                  borderRight: "1px solid rgba(245, 242, 235, 0.08)",
                  backgroundColor: "rgba(9, 11, 17, 0.84)",
                  padding: "22px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 20,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                  <HyperCortexMonolith size={34} glow={false} />
                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 17,
                        fontWeight: 800,
                        color: COLORS.warmBone,
                      }}
                    >
                      HyperCortex
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 11,
                        color: COLORS.emeraldCore,
                      }}
                    >
                      L0 RAM &middot; Local Git
                    </div>
                  </div>
                </div>

                {[
                  { group: "L0 CORE RAM", items: ["CORE.ram", "TENSION.radar"] },
                  {
                    group: "L1 TRI-MEMORY",
                    items: ["semantic-facts.md", "episodic-ledger.md", "guardrails.json"],
                  },
                  { group: "L2 DOMAIN VAULTS", items: ["product-pricing.md", "customer-slo.md"] },
                ].map((sec, sIdx) => (
                  <div key={sIdx} style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 10.5,
                        fontWeight: 700,
                        letterSpacing: "0.12em",
                        color: COLORS.slateDim,
                        marginBottom: 2,
                      }}
                    >
                      {sec.group}
                    </div>
                    {sec.items.map((item) => {
                      const active = item === "semantic-facts.md";
                      return (
                        <div
                          key={item}
                          style={{
                            padding: "8px 12px",
                            borderRadius: 8,
                            backgroundColor: active
                              ? "rgba(56, 189, 248, 0.14)"
                              : "transparent",
                            border: active
                              ? "1px solid rgba(56, 189, 248, 0.34)"
                              : "1px solid transparent",
                            fontFamily: FONTS.mono,
                            fontSize: 13.5,
                            fontWeight: active ? 700 : 500,
                            color: active ? COLORS.electricSky : COLORS.slateBody,
                          }}
                        >
                          {item}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>

              {/* Studio Main Canvas */}
              <div style={{ flex: 1, padding: "26px 34px", display: "flex", flexDirection: "column" }}>
                {/* Top Action Bar with "Import from Notion" Button */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    paddingBottom: 22,
                    borderBottom: "1px solid rgba(245, 242, 235, 0.08)",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 12,
                        color: COLORS.slateDim,
                        letterSpacing: "0.08em",
                      }}
                    >
                      WORKSPACE / MIGRATION COMPILER
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 30,
                        fontWeight: 800,
                        color: COLORS.warmBone,
                        letterSpacing: "-0.03em",
                        marginTop: 4,
                      }}
                    >
                      Deterministic Context Vault
                    </div>
                  </div>

                  {/* Prominent "Import from Notion" CTA */}
                  <div
                    style={{
                      padding: "13px 24px",
                      borderRadius: 12,
                      background: btnHover
                        ? "linear-gradient(135deg, rgba(16,185,129,0.34), rgba(56,189,248,0.28))"
                        : "linear-gradient(135deg, rgba(16,185,129,0.22), rgba(56,189,248,0.16))",
                      border: `1.5px solid ${
                        btnHover ? COLORS.emeraldCore : COLORS.emeraldBorder
                      }`,
                      boxShadow: btnHover
                        ? "0 0 36px rgba(16, 185, 129, 0.55)"
                        : "0 0 22px rgba(16, 185, 129, 0.25)",
                      fontFamily: FONTS.display,
                      fontSize: 17,
                      fontWeight: 700,
                      color: COLORS.warmBone,
                      display: "flex",
                      alignItems: "center",
                      gap: 10,
                    }}
                  >
                    <span style={{ color: COLORS.emeraldCore, fontWeight: 800 }}>+</span>
                    Import from Notion
                  </div>
                </div>

                {/* Subtle Background Workspace Preview Cards */}
                <div
                  style={{
                    marginTop: 28,
                    display: "grid",
                    gridTemplateColumns: "1fr 1fr 1fr",
                    gap: 18,
                  }}
                >
                  {[
                    { k: "L0 CORE RAM", v: "627 / 850 tok", c: COLORS.emeraldCore },
                    { k: "BI-TEMPORAL FACTS", v: "0 Contradictions", c: COLORS.electricSky },
                    { k: "FIREWALL POLICY", v: "Air-Gap Enforced", c: COLORS.warmBone },
                  ].map((s, i) => (
                    <div
                      key={i}
                      style={{
                        padding: "20px 22px",
                        borderRadius: 14,
                        backgroundColor: "rgba(255,255,255,0.03)",
                        border: "1px solid rgba(245,242,235,0.08)",
                      }}
                    >
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 11.5,
                          color: COLORS.slateDim,
                          marginBottom: 8,
                        }}
                      >
                        {s.k}
                      </div>
                      <div
                        style={{
                          fontFamily: FONTS.mono,
                          fontSize: 23,
                          fontWeight: 700,
                          color: s.c,
                        }}
                      >
                        {s.v}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Live Active Context Preview Card (gives authentic populated Studio depth) */}
                <div
                  style={{
                    marginTop: 22,
                    flex: 1,
                    borderRadius: 16,
                    backgroundColor: "rgba(7, 9, 14, 0.78)",
                    border: "1px solid rgba(245, 242, 235, 0.07)",
                    padding: "22px 26px",
                    fontFamily: FONTS.mono,
                    display: "flex",
                    flexDirection: "column",
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: 12,
                      fontWeight: 700,
                      letterSpacing: "0.1em",
                      color: COLORS.slateDim,
                    }}
                  >
                    <span>CORE.ram &middot; LIVE AGENT BOOT SNAPSHOT</span>
                    <span style={{ color: COLORS.emeraldCore }}>TOKEN BUDGET HEALTHY (73.8%)</span>
                  </div>
                  {[
                    { k: "company.arr", v: "$2.40M (verified · git a9f3c21)", c: COLORS.emeraldCore },
                    { k: "pricing.enterprise", v: "$490/mo minimum · no unapproved discounts", c: COLORS.warmBoneSub },
                    { k: "firewall.airgap", v: "vault/secrets/* -> HTTP -32003 DENY", c: COLORS.electricSky },
                    { k: "mcp.endpoints", v: "8 deterministic tools · 0.47 ms p50 recall", c: COLORS.warmBoneSub },
                  ].map((row) => (
                    <div
                      key={row.k}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        padding: "12px 16px",
                        borderRadius: 10,
                        backgroundColor: "rgba(255,255,255,0.025)",
                        border: "1px solid rgba(245,242,235,0.05)",
                        fontSize: 14.5,
                      }}
                    >
                      <span style={{ color: COLORS.slateBody }}>{row.k}</span>
                      <span style={{ color: row.c, fontWeight: 700 }}>{row.v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </GlassWindow>
        </DepthLayer>

        {/* Layer +1: Elevated Z-Glass Live Notion Compiler Modal */}
        {modalVisible && (
          <DepthLayer
            z={65}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <GlassWindow
              width={1360}
              title="Notion-to-HyperCortex Live Compiler  ·  Deterministic 0-Dep Engine"
              accent={isCompiled ? "emerald" : "sky"}
              style={{
                opacity: modalOp,
                transform: `scale(${modalScale})`,
                backgroundColor: "rgba(10, 13, 20, 0.94)",
              }}
              rightSlot={
                <span
                  style={{
                    fontFamily: FONTS.mono,
                    fontSize: 13,
                    fontWeight: 800,
                    color: isCompiled ? COLORS.emeraldCore : COLORS.electricSky,
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {frame >= compileStart
                    ? `${Math.round(liveMs)} ms`
                    : "DROP EXPORT"}
                </span>
              }
            >
              <div style={{ padding: "32px 38px 34px 38px" }}>
                {/* Top Status Row */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    marginBottom: 26,
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 13,
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        color: isCompiled ? COLORS.emeraldCore : COLORS.electricSky,
                      }}
                    >
                      {frame >= compileStart
                        ? "DETERMINISTIC VAULT COMPILATION"
                        : "1-CLICK NOTION WORKSPACE MIGRATION"}
                    </div>
                    <div
                      style={{
                        fontFamily: FONTS.display,
                        fontSize: 36,
                        fontWeight: 800,
                        letterSpacing: "-0.03em",
                        color: COLORS.warmBone,
                        marginTop: 4,
                      }}
                    >
                      {frame >= compileStart
                        ? "9,400 bloated tokens distilled into L0 Core RAM."
                        : "Drop your Notion Markdown export."}
                    </div>
                  </div>

                  {/* Hero -93.3% Delta Slam Badge */}
                  <div
                    style={{
                      opacity: frame >= compileStart ? Math.max(0.25, badgeOp) : 0,
                      transform: `scale(${frame >= slamFrame ? badgeScale : 0.96})`,
                      padding: "12px 24px",
                      borderRadius: 14,
                      backgroundColor: "rgba(16, 185, 129, 0.18)",
                      border: `2px solid ${COLORS.emeraldCore}`,
                      boxShadow: "0 0 42px rgba(16, 185, 129, 0.36)",
                      fontFamily: FONTS.mono,
                      display: "flex",
                      alignItems: "baseline",
                      gap: 12,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 38,
                        fontWeight: 800,
                        color: COLORS.emeraldCore,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      -{liveReduction.toFixed(1)}%
                    </span>
                    <span
                      style={{
                        fontSize: 14,
                        fontWeight: 700,
                        color: COLORS.warmBone,
                      }}
                    >
                      IN {Math.max(1, Math.round(liveMs))} ms
                    </span>
                  </div>
                </div>

                {/* 3-Stage Visual Compiler Pipeline: Raw Dump -> Particle Gate -> L0 Core RAM */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr 310px 1fr",
                    alignItems: "center",
                    gap: 18,
                    marginBottom: 28,
                  }}
                >
                  {/* LEFT: Raw Notion Export Drop Zone -> Raw Dump Stack */}
                  <div
                    style={{
                      padding: "24px 26px",
                      borderRadius: 18,
                      backgroundColor:
                        frame >= dropFrame
                          ? "rgba(255, 69, 58, 0.08)"
                          : "rgba(255, 69, 58, 0.04)",
                      border:
                        frame >= dropFrame
                          ? `1.5px solid ${COLORS.vermilionBorder}`
                          : "1.5px dashed rgba(255, 69, 58, 0.46)",
                      boxShadow:
                        frame < dropFrame
                          ? "inset 0 0 36px rgba(255, 69, 58, 0.08)"
                          : "none",
                      minHeight: 162,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                    }}
                  >
                    {frame < dropFrame ? (
                      <>
                        <div
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 12,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            color: "#FCA5A5",
                            marginBottom: 10,
                          }}
                        >
                          DROP ZONE &middot; NOTION EXPORT
                        </div>
                        <div
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 28,
                            fontWeight: 700,
                            color: COLORS.warmBoneSub,
                          }}
                        >
                          Drop Markdown / ZIP
                        </div>
                        <div
                          style={{
                            marginTop: 12,
                            fontFamily: FONTS.mono,
                            fontSize: 13.5,
                            color: COLORS.slateBody,
                          }}
                        >
                          Ready to ingest raw workspace dump
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 12,
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            color: "#FCA5A5",
                            marginBottom: 10,
                          }}
                        >
                          RAW NOTION EXPORT &middot; 42 PAGES
                        </div>
                        <div style={{ position: "relative", display: "inline-block" }}>
                          <span
                            style={{
                              fontFamily: FONTS.mono,
                              fontSize: 58,
                              fontWeight: 800,
                              letterSpacing: "-0.04em",
                              color: frame >= compileStart ? "#FDA4AF" : COLORS.vermilion,
                              opacity: frame >= compileStart ? 0.55 : 1,
                              fontVariantNumeric: "tabular-nums",
                            }}
                          >
                            9,400 tok
                          </span>
                          {frame >= compileStart && (
                            <div
                              style={{
                                position: "absolute",
                                left: -6,
                                top: "52%",
                                height: 4.5,
                                width: `calc(${strikeW}% + 12px)`,
                                backgroundColor: COLORS.vermilion,
                                boxShadow: "0 0 18px rgba(255, 69, 58, 0.8)",
                                borderRadius: 3,
                              }}
                            />
                          )}
                        </div>
                        <div
                          style={{
                            marginTop: 14,
                            fontFamily: FONTS.mono,
                            fontSize: 14,
                            color: "#FCA5A5",
                          }}
                        >
                          7 stale conflicts &middot; 2 PII risks detected
                        </div>
                      </>
                    )}
                  </div>

                  {/* CENTER: Cascading Particle Compiler Gate */}
                  <div
                    style={{
                      position: "relative",
                      height: 170,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="310"
                      height="170"
                      viewBox="0 0 310 170"
                      style={{ position: "absolute", inset: 0, overflow: "visible" }}
                    >
                      {/* Guide Flow Channels */}
                      {[32, 66, 104, 138].map((y, idx) => (
                        <path
                          key={idx}
                          d={`M 0 ${y} C 95 ${y}, 115 85, 155 85 C 195 85, 215 ${y}, 310 ${y}`}
                          fill="none"
                          stroke="rgba(56, 189, 248, 0.22)"
                          strokeWidth="1.5"
                        />
                      ))}

                      {/* 28 Animated Glowing Compile Motes */}
                      {frame >= compileStart &&
                        PARTICLES.map((p) => {
                          const localT =
                            ((frame - compileStart - p.delay) * p.speed) / 36;
                          const phase = ((localT % 1) + 1) % 1;
                          if (localT < 0) return null;
                          const px = phase * 310;
                          // Funnel gently into central deterministic gate at x=155
                          const funnel = Math.pow(Math.sin(phase * Math.PI), 1.6);
                          const py =
                            (22 + p.laneY * 126) * (1 - funnel * 0.72) +
                            85 * (funnel * 0.72);
                          const pOp = Math.sin(phase * Math.PI);
                          return (
                            <circle
                              key={p.id}
                              cx={px}
                              cy={py}
                              r={p.size / 2}
                              fill={phase < 0.45 ? COLORS.electricSky : p.color}
                              opacity={pOp * 0.95}
                            />
                          );
                        })}
                    </svg>

                    {/* Central Gate Pill */}
                    <div
                      style={{
                        position: "relative",
                        zIndex: 2,
                        padding: "10px 16px",
                        borderRadius: 12,
                        backgroundColor: "rgba(9, 13, 22, 0.95)",
                        border: `1.5px solid ${
                          isCompiled ? COLORS.emeraldCore : COLORS.electricSky
                        }`,
                        boxShadow: isCompiled
                          ? "0 0 34px rgba(16, 185, 129, 0.42)"
                          : "0 0 34px rgba(56, 189, 248, 0.36)",
                        textAlign: "center",
                        fontFamily: FONTS.mono,
                      }}
                    >
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          letterSpacing: "0.1em",
                          color: COLORS.electricSky,
                        }}
                      >
                        DEDUP &rarr; BI-TEMPORAL
                      </div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 800,
                          color: COLORS.warmBone,
                          marginTop: 2,
                          fontVariantNumeric: "tabular-nums",
                        }}
                      >
                        {Math.round(liveMs)} ms
                      </div>
                    </div>
                  </div>

                  {/* RIGHT: Compiled L0 Core RAM Crystal Module (Standby until compileStart!) */}
                  <div
                    style={{
                      padding: "24px 26px",
                      borderRadius: 18,
                      backgroundColor:
                        frame >= compileStart
                          ? "rgba(16, 185, 129, 0.10)"
                          : "rgba(16, 185, 129, 0.035)",
                      border:
                        frame >= compileStart
                          ? `1.5px solid ${
                              isCompiled ? COLORS.emeraldCore : COLORS.emeraldBorder
                            }`
                          : "1.5px dashed rgba(16, 185, 129, 0.28)",
                      boxShadow: isCompiled
                        ? "0 0 46px rgba(16, 185, 129, 0.24)"
                        : "none",
                      minHeight: 162,
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "center",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: FONTS.mono,
                        fontSize: 12,
                        fontWeight: 700,
                        letterSpacing: "0.1em",
                        color:
                          frame >= compileStart ? COLORS.emeraldCore : COLORS.slateBody,
                        marginBottom: 10,
                      }}
                    >
                      HYPERCORTEX L0 CORE RAM
                    </div>
                    {frame < compileStart ? (
                      <>
                        <div
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 54,
                            fontWeight: 800,
                            letterSpacing: "-0.04em",
                            lineHeight: 1,
                            color: "rgba(52, 211, 153, 0.36)",
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          &le; 850 tok
                        </div>
                        <div
                          style={{
                            marginTop: 14,
                            fontFamily: FONTS.mono,
                            fontSize: 14,
                            fontWeight: 600,
                            color: COLORS.slateBody,
                          }}
                        >
                          Awaiting Notion export&hellip;
                        </div>
                      </>
                    ) : (
                      <>
                        <div
                          style={{
                            fontFamily: FONTS.mono,
                            fontSize: 72,
                            fontWeight: 800,
                            letterSpacing: "-0.045em",
                            lineHeight: 1,
                            color: COLORS.emeraldCore,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {formatInt(liveTokens)} tok
                        </div>
                        <div
                          style={{
                            marginTop: 12,
                            fontFamily: FONTS.mono,
                            fontSize: 14,
                            fontWeight: 700,
                            color:
                              compileProg >= 0.55
                                ? COLORS.warmBoneSub
                                : COLORS.slateBody,
                            opacity:
                              compileProg >= 0.55
                                ? interpolate(compileProg, [0.55, 0.78], [0, 1], {
                                    extrapolateLeft: "clamp",
                                    extrapolateRight: "clamp",
                                  })
                                : 0.7,
                          }}
                        >
                          {compileProg >= 0.55
                            ? "✓ 0 Active Conflicts · PII Quarantined"
                            : "Deduplicating & scoring facts…"}
                        </div>
                      </>
                    )}
                  </div>
                </div>

                {/* Compiled .cortex Markdown Vault File Strip */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 14,
                  }}
                >
                  {[
                    { f: "CORE.ram", meta: "234 tok · Boot", c: COLORS.emeraldCore },
                    { f: "TENSION.radar", meta: "153 tok · Alerts", c: COLORS.emeraldCore },
                    { f: "semantic-facts.md", meta: "0 conflicts · Git", c: COLORS.electricSky },
                    { f: "guardrails.json", meta: "Firewall ACTIVE", c: COLORS.warmBone },
                  ].map((item, idx) => {
                    const fp = prog(
                      frame,
                      compileStart + 12 + idx * 5,
                      compileStart + 24 + idx * 5,
                      CAM_DOLLY
                    );
                    return (
                      <div
                        key={item.f}
                        style={{
                          opacity: fp,
                          transform: `translateY(${interpolate(fp, [0, 1], [14, 0])}px)`,
                          padding: "13px 16px",
                          borderRadius: 12,
                          backgroundColor: "rgba(255, 255, 255, 0.035)",
                          border: "1px solid rgba(245, 242, 235, 0.1)",
                          fontFamily: FONTS.mono,
                        }}
                      >
                        <div style={{ fontSize: 14.5, fontWeight: 700, color: COLORS.warmBone }}>
                          {item.f}
                        </div>
                        <div style={{ fontSize: 12.5, fontWeight: 600, color: item.c, marginTop: 4 }}>
                          {item.meta}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </GlassWindow>
          </DepthLayer>
        )}

        {/* Layer +2: Expressive Lead-Actor Cursor */}
        <DepthLayer z={98} style={{ pointerEvents: "none" }}>
          <CinemaCursor
            x={curX}
            y={curY}
            vx={curVx}
            clickAge={frame - clickFrame}
            rippleColor={COLORS.emeraldCore}
            opacity={curOp}
            dragCard={{
              title: "notion-workspace-export.md",
              meta: "9,400 tok · 42 pages",
              opacity: dragOp,
            }}
          />
        </DepthLayer>
      </CameraRig>
    </AbsoluteFill>
  );
};
