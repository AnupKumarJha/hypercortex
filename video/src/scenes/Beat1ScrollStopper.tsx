import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig, DepthLayer } from "../components/CameraRig";
import { FilmAtmosphere } from "../components/FilmAtmosphere";
import { GlassWindow } from "../components/GlassWindow";
import { CAM_DOLLY, COLORS, FONTS, IMPACT_SLAM, formatInt, prog } from "../theme";

const NOTION_DUMP_LINES = [
  { tag: "PAGE", text: "## Q3_Pricing_OLD_v2.md  [synced 412 days ago]", tone: "warn" },
  { tag: "JSON", text: '{ "object": "block", "parent_id": "9f82a-11c4", "archived": false }', tone: "dim" },
  { tag: "PAGE", text: "## Meeting_Notes_Copy_FINAL_v3.md  (2,840 tokens)", tone: "dim" },
  { tag: "WARN", text: "Legacy Pro Plan: $199/mo  [OUTDATED — DO NOT QUOTE]", tone: "stale" },
  { tag: "JSON", text: '{ "properties": { "Owner": ["ops_archive"], "Status": "Draft?" } }', tone: "dim" },
  { tag: "PAGE", text: "## Board_Deck_2025_Scratchpad.md  (1,960 tokens)", tone: "dim" },
  { tag: "CONFLICT", text: "ARR_2026: $1.82M  vs  Q4_Model: $2.40M  [UNRESOLVED]", tone: "error" },
  { tag: "JSON", text: '{ "rich_text": [{ "plain_text": "Copy of Enterprise Discounts..." }] }', tone: "dim" },
  { tag: "PAGE", text: "## Support_Macros_Legacy_Export.md  (3,120 tokens)", tone: "dim" },
  { tag: "WARN", text: "Auto-approve 60% annual discount without CFO sign-off", tone: "error" },
  { tag: "JSON", text: '{ "cursor": "next_page_token_8842a", "has_more": true }', tone: "dim" },
  { tag: "PAGE", text: "## Sales_Playbook_Q2_Deprecated.md  (2,410 tokens)", tone: "warn" },
];

export const Beat1ScrollStopper: React.FC<{
  durationInFrames?: number;
  errorFrame?: number;
  smashFrame?: number;
}> = ({ durationInFrames = 105, errorFrame = 68, smashFrame = 95 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Frames [smashFrame..duration]: pure #050608 pitch-black dead silence!
  if (frame >= smashFrame) {
    return <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian }} />;
  }

  // 1-frame horizontal white cinema collapse line right before blackout
  if (frame === smashFrame - 1) {
    return (
      <AbsoluteFill
        style={{
          backgroundColor: COLORS.bgObsidian,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: "100%",
            height: 2.5,
            backgroundColor: COLORS.warmBone,
            boxShadow: "0 0 28px rgba(245,242,235,0.95)",
          }}
        />
      </AbsoluteFill>
    );
  }

  // In media res macro camera already pushing tight into the choking IDE
  const tCam = prog(frame, 0, smashFrame - 2, CAM_DOLLY);
  const zoom = interpolate(tCam, [0, 1], [1.22, 1.34]);
  const rotX = interpolate(tCam, [0, 1], [9.5, 5.5]);
  const rotY = interpolate(tCam, [0, 1], [-11.5, -5.5]);
  const camY = interpolate(tCam, [0, 1], [34, -14]);

  // Token flood surges from 1,840 -> 11,482 TOKENS by frame 62
  const flood = prog(frame, 0, Math.min(62, errorFrame - 4), CAM_DOLLY);
  const tokenCount = interpolate(flood, [0, 1], [1840, 11482]);
  const latencyMs = interpolate(flood, [0, 1], [940, 6085]);
  const scrollOffset = interpolate(frame, [0, errorFrame], [0, 290], {
    extrapolateRight: "clamp",
  });

  // Stale hallucination highlight flicker before PRODUCTION ERROR
  const staleHighlight = prog(frame, 36, 56);
  const errSpring = spring({
    frame: Math.max(0, frame - errorFrame),
    fps,
    config: IMPACT_SLAM,
  });
  const showError = frame >= errorFrame;
  const errScale = interpolate(errSpring, [0, 1], [1.34, 1]);
  const errOp = prog(frame, errorFrame, errorFrame + 4);

  // Subtle vermilion edge alarm pulse
  const dangerPulse =
    0.26 + Math.sin(frame * 0.42) * 0.08 + (showError ? 0.22 : 0);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian }}>
      {/* 35mm Vermilion Architectural Tension Plate */}
      <FilmAtmosphere
        plate="vermilion"
        plateOpacity={0.74}
        darkGlaze={0.28}
        accentTint="vermilion"
        durationInFrames={durationInFrames}
        plateScaleFrom={1.06}
        plateScaleTo={1.15}
        vignetteStrength={0.72}
      />

      {/* Pulsing Vermilion Danger Vignette */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(ellipse 72% 68% at 50% 50%, transparent 45%, rgba(255, 69, 58, ${dangerPulse}) 100%)`,
          pointerEvents: "none",
        }}
      />

      {/* 3D Macro Camera Rig */}
      <CameraRig
        zoom={zoom}
        rotX={rotX}
        rotY={rotY}
        y={camY}
        shakeFrame={frame - errorFrame}
        shakeAmp={showError ? 9 : 0}
      >
        {/* Layer 0: Bleeding Coding Agent IDE Window */}
        <DepthLayer
          z={0}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <GlassWindow
            width={1680}
            height={900}
            title="cursor-agent — ~/acme-enterprise  [notion_mcp: CONNECTED]"
            accent="vermilion"
            rightSlot={
              <span
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 12,
                  fontWeight: 700,
                  color: COLORS.vermilion,
                  padding: "3px 10px",
                  borderRadius: 6,
                  backgroundColor: "rgba(255, 69, 58, 0.16)",
                  border: "1px solid rgba(255, 69, 58, 0.4)",
                }}
              >
                CONTEXT OVERFLOW
              </span>
            }
          >
            <div style={{ display: "flex", flex: 1, overflow: "hidden" }}>
              {/* Left IDE Sidebar */}
              <div
                style={{
                  width: 310,
                  borderRight: "1px solid rgba(245, 242, 235, 0.08)",
                  backgroundColor: "rgba(8, 10, 15, 0.78)",
                  padding: "22px 20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 14,
                  fontFamily: FONTS.mono,
                }}
              >
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 700,
                    letterSpacing: "0.12em",
                    color: COLORS.slateDim,
                  }}
                >
                  NOTION MCP INGESTION
                </div>
                {[
                  { name: "Q3_Pricing_OLD_v2.md", tok: "2,190 t", stale: true },
                  { name: "Meeting_Notes_FINAL.md", tok: "2,840 t", stale: true },
                  { name: "Board_Deck_2025.md", tok: "1,960 t", stale: false },
                  { name: "Support_Macros.md", tok: "3,120 t", stale: true },
                  { name: "Sales_Playbook_Q2.md", tok: "1,372 t", stale: true },
                ].map((f, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      padding: "9px 10px",
                      borderRadius: 8,
                      backgroundColor: f.stale
                        ? "rgba(255, 69, 58, 0.08)"
                        : "rgba(255, 255, 255, 0.025)",
                      border: f.stale
                        ? "1px solid rgba(255, 69, 58, 0.25)"
                        : "1px solid rgba(255,255,255,0.05)",
                      fontSize: 12.5,
                    }}
                  >
                    <span
                      style={{
                        color: f.stale ? "#FCA5A5" : COLORS.slateBody,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: 192,
                      }}
                    >
                      {f.name}
                    </span>
                    <span
                      style={{
                        color: COLORS.vermilion,
                        fontWeight: 700,
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {f.tok}
                    </span>
                  </div>
                ))}
              </div>

              {/* Right Agent Context Buffer + Live Output */}
              <div
                style={{
                  flex: 1,
                  padding: "24px 30px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 16,
                  fontFamily: FONTS.mono,
                  position: "relative",
                }}
              >
                {/* Active Prompt Command */}
                <div
                  style={{
                    padding: "14px 18px",
                    borderRadius: 12,
                    backgroundColor: "rgba(255, 255, 255, 0.04)",
                    border: "1px solid rgba(245, 242, 235, 0.12)",
                    fontSize: 18,
                    color: COLORS.warmBone,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <div>
                    <span style={{ color: COLORS.electricSky, fontWeight: 700 }}>
                      &gt;{" "}
                    </span>
                    agent.run(&quot;Quote Enterprise tier for Acme Corp&quot;)
                  </div>
                  <span style={{ fontSize: 13, color: COLORS.vermilion, fontWeight: 700 }}>
                    notion_mcp.read_workspace()
                  </span>
                </div>

                {/* High-Velocity Scrolling Notion Block Torrent */}
                <div
                  style={{
                    flex: 1,
                    overflow: "hidden",
                    borderRadius: 12,
                    backgroundColor: "rgba(5, 6, 9, 0.85)",
                    border: "1px solid rgba(255, 69, 58, 0.24)",
                    padding: "16px 20px",
                    position: "relative",
                  }}
                >
                  <div
                    style={{
                      transform: `translateY(${-scrollOffset}px)`,
                      display: "flex",
                      flexDirection: "column",
                      gap: 11,
                    }}
                  >
                    {[...NOTION_DUMP_LINES, ...NOTION_DUMP_LINES].map((line, i) => {
                      const isStaleLine = line.tone === "stale";
                      const isErrLine = line.tone === "error";
                      return (
                        <div
                          key={i}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 12,
                            padding: isStaleLine ? "9px 12px" : "4px 6px",
                            borderRadius: 8,
                            backgroundColor: isStaleLine
                              ? `rgba(245, 158, 11, ${0.14 + staleHighlight * 0.16})`
                              : isErrLine
                              ? "rgba(255, 69, 58, 0.12)"
                              : "transparent",
                            border: isStaleLine
                              ? "1px solid rgba(245, 158, 11, 0.65)"
                              : "1px solid transparent",
                            fontSize: 15.5,
                          }}
                        >
                          <span
                            style={{
                              fontSize: 11,
                              fontWeight: 800,
                              padding: "2px 8px",
                              borderRadius: 5,
                              color: isErrLine
                                ? "#FCA5A5"
                                : isStaleLine
                                ? "#FCD34D"
                                : COLORS.slateDim,
                              backgroundColor: isErrLine
                                ? "rgba(255,69,58,0.22)"
                                : isStaleLine
                                ? "rgba(245,158,11,0.22)"
                                : "rgba(255,255,255,0.05)",
                              flexShrink: 0,
                            }}
                          >
                            {line.tag}
                          </span>
                          <span
                            style={{
                              color: isStaleLine
                                ? "#FDE68A"
                                : isErrLine
                                ? "#FCA5A5"
                                : COLORS.slateBody,
                              fontWeight: isStaleLine || isErrLine ? 700 : 400,
                            }}
                          >
                            {line.text}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Live Hallucinated Output Draft */}
                <div
                  style={{
                    padding: "16px 20px",
                    borderRadius: 12,
                    backgroundColor: "rgba(245, 158, 11, 0.1)",
                    border: "1px solid rgba(245, 158, 11, 0.42)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    opacity: 0.4 + staleHighlight * 0.6,
                  }}
                >
                  <div style={{ fontSize: 17, color: "#FDE68A", fontWeight: 600 }}>
                    AGENT DRAFT &rarr; &ldquo;Enterprise tier quoted at{" "}
                    <span
                      style={{
                        color: COLORS.vermilion,
                        fontWeight: 800,
                        textDecoration: "underline",
                      }}
                    >
                      $199/mo
                    </span>{" "}
                    per Q3_Pricing_OLD_v2.md&rdquo;
                  </div>
                  <span
                    style={{
                      fontSize: 13,
                      fontWeight: 800,
                      color: COLORS.amberSupersede,
                    }}
                  >
                    HALLUCINATING STALE FACT
                  </span>
                </div>
              </div>
            </div>
          </GlassWindow>
        </DepthLayer>

        {/* Layer +1: Floating Z-Elevated Token Overflow Telemetry HUD (Strictly Inside Safe Optical Frame!) */}
        <DepthLayer
          z={38}
          style={{
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 192,
              right: 292,
              padding: "18px 26px",
              borderRadius: 16,
              backgroundColor: "rgba(18, 9, 11, 0.96)",
              border: `1.5px solid ${COLORS.vermilionBorder}`,
              boxShadow:
                "0 28px 70px rgba(0,0,0,0.86), 0 0 56px rgba(255, 69, 58, 0.36)",
              fontFamily: FONTS.mono,
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              gap: 5,
            }}
          >
            <div
              style={{
                fontSize: 12,
                fontWeight: 700,
                letterSpacing: "0.11em",
                color: "#FCA5A5",
              }}
            >
              NOTION MCP CONTEXT DUMP
            </div>
            <div
              style={{
                fontSize: 44,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: COLORS.vermilion,
                lineHeight: 1,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {formatInt(tokenCount)} TOKENS
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                marginTop: 4,
                fontSize: 15,
                fontWeight: 700,
                color: "#FCD34D",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <span>WAIT &middot; {formatInt(latencyMs)} ms</span>
              <span style={{ color: COLORS.vermilion }}>
                {(tokenCount / 850).toFixed(1)}&times; L0 CAP
              </span>
            </div>
          </div>
        </DepthLayer>

        {/* Layer +2: Brutal PRODUCTION ERROR Exception Slam */}
        {showError && (
          <DepthLayer
            z={105}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              pointerEvents: "none",
            }}
          >
            <div
              style={{
                opacity: errOp,
                transform: `scale(${errScale})`,
                padding: "30px 56px",
                borderRadius: 20,
                backgroundColor: "rgba(22, 7, 9, 0.97)",
                border: "2.5px solid #FF453A",
                boxShadow:
                  "0 40px 110px rgba(0, 0, 0, 0.92), 0 0 110px rgba(255, 69, 58, 0.55), inset 0 1px 0 rgba(255, 180, 180, 0.38)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 16,
                  fontWeight: 800,
                  letterSpacing: "0.22em",
                  color: "#FCA5A5",
                  marginBottom: 8,
                }}
              >
                FATAL CONTEXT CORRUPTION
              </div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 78,
                  fontWeight: 800,
                  letterSpacing: "-0.04em",
                  lineHeight: 1,
                  color: COLORS.vermilion,
                  textShadow: "0 0 36px rgba(255, 69, 58, 0.55)",
                }}
              >
                PRODUCTION ERROR
              </div>
              <div
                style={{
                  marginTop: 14,
                  fontFamily: FONTS.mono,
                  fontSize: 21,
                  fontWeight: 700,
                  color: COLORS.warmBone,
                  letterSpacing: "0.03em",
                }}
              >
                STALE Q3 PRICING HALLUCINATION &middot; 11,482 TOKENS OVERFLOW
              </div>
            </div>
          </DepthLayer>
        )}
      </CameraRig>
    </AbsoluteFill>
  );
};
