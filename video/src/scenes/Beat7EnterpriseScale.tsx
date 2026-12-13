import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CameraRig } from "../components/CameraRig";
import { FilmAtmosphere } from "../components/FilmAtmosphere";
import { KineticLine } from "../components/KineticType";
import { CAM_DOLLY, COLORS, FONTS, WHIP_CUT, prog } from "../theme";

export const Beat7EnterpriseScale: React.FC<{ durationInFrames?: number }> = ({
  durationInFrames = 240,
}) => {
  const frame = useCurrentFrame();

  // SLASH 1 (f0–45): 0.47 ms p50 @ 1,000 facts (Obsidian Stage)
  if (frame < 45) {
    const zoom = interpolate(frame, [0, 45], [0.96, 1.05]);
    const traceW = prog(frame, 4, 34, CAM_DOLLY) * 100;
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian }}>
        <FilmAtmosphere
          plate="obsidian"
          plateOpacity={0.62}
          darkGlaze={0.38}
          accentTint="sky"
          durationInFrames={45}
        />
        <CameraRig zoom={zoom}>
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <KineticLine
              frame={frame}
              start={0}
              duration={12}
              trackTighten={false}
              style={{
                fontFamily: FONTS.mono,
                fontSize: 172,
                fontWeight: 800,
                letterSpacing: "-0.055em",
                lineHeight: 0.96,
                color: COLORS.electricSky,
                fontVariantNumeric: "tabular-nums",
                textShadow: "0 0 70px rgba(56, 189, 248, 0.36)",
              }}
            >
              0.47 ms
            </KineticLine>
            <div
              style={{
                marginTop: 26,
                fontFamily: FONTS.mono,
                fontSize: 24,
                fontWeight: 700,
                letterSpacing: "0.18em",
                color: COLORS.warmBone,
              }}
            >
              p50 DETERMINISTIC RECALL &middot; 1,000 FACTS
            </div>

            {/* Razor-Flat Latency Trace Line */}
            <div style={{ width: 920, marginTop: 64 }}>
              <div
                style={{
                  height: 3,
                  width: `${traceW}%`,
                  background: "linear-gradient(90deg, #38BDF8 0%, #34D399 100%)",
                  boxShadow: "0 0 24px rgba(56, 189, 248, 0.65)",
                  borderRadius: 999,
                }}
              />
              <div
                style={{
                  marginTop: 14,
                  fontFamily: FONTS.mono,
                  fontSize: 15,
                  fontWeight: 600,
                  letterSpacing: "0.12em",
                  color: COLORS.slateBody,
                }}
              >
                p95 &lt; 5 ms &nbsp;&middot;&nbsp; O(1) L0 CORE RAM BOOT
              </div>
            </div>
          </AbsoluteFill>
        </CameraRig>
      </AbsoluteFill>
    );
  }

  // SLASH 2 (f45–90, global f1365–1410): STARK WARM-BONE PAPER INVERSION FLASH!
  // Verified directly at global f1385 (local f65) -> QA Gate #9!
  if (frame < 90) {
    const f = frame - 45;
    const zoom = interpolate(f, [0, 45], [0.95, 1.04]);
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.warmBone }}>
        {/* Subtle Architectural Paper Grain & Hairline Frame */}
        <svg
          width="1920"
          height="1080"
          style={{
            position: "absolute",
            inset: 0,
            opacity: 0.04,
            pointerEvents: "none",
          }}
        >
          <filter id="boneGrain">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={7} />
          </filter>
          <rect width="1920" height="1080" filter="url(#boneGrain)" />
        </svg>

        <CameraRig zoom={zoom}>
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <KineticLine
              frame={f}
              start={0}
              duration={11}
              trackTighten={false}
              style={{
                fontFamily: FONTS.display,
                fontSize: 224,
                fontWeight: 800,
                letterSpacing: "-0.06em",
                lineHeight: 0.9,
                color: COLORS.bgObsidian,
              }}
            >
              0
            </KineticLine>
            <div
              style={{
                marginTop: 14,
                fontFamily: FONTS.display,
                fontSize: 64,
                fontWeight: 800,
                letterSpacing: "-0.04em",
                color: COLORS.bgObsidian,
              }}
            >
              npm dependencies.
            </div>
            <div
              style={{
                marginTop: 28,
                padding: "9px 22px",
                borderRadius: 999,
                border: "1.5px solid rgba(5, 6, 8, 0.22)",
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 700,
                letterSpacing: "0.14em",
                color: "#3F4554",
              }}
            >
              PURE NODE ESM &middot; 195 kB PACKAGE &middot; ZERO SUPPLY-CHAIN CVEs
            </div>
          </AbsoluteFill>
        </CameraRig>
      </AbsoluteFill>
    );
  }

  // SLASH 3 (f90–135): Plain Markdown + Git (Hard Cut Back to Obsidian Stage)
  if (frame < 135) {
    const f = frame - 90;
    const zoom = interpolate(f, [0, 45], [0.97, 1.05]);
    return (
      <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian }}>
        <FilmAtmosphere
          plate="obsidian"
          plateOpacity={0.68}
          darkGlaze={0.34}
          accentTint="emerald"
          durationInFrames={45}
        />
        <CameraRig zoom={zoom} rotY={interpolate(f, [0, 45], [-6, -2])}>
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            {/* Minimal Floating Vault File Chips */}
            <div style={{ display: "flex", gap: 16, marginBottom: 42 }}>
              {["CORE.ram", "semantic-facts.md", "guardrails.json", ".git/HEAD"].map(
                (file) => (
                  <div
                    key={file}
                    style={{
                      padding: "11px 20px",
                      borderRadius: 12,
                      backgroundColor: "rgba(15, 19, 27, 0.9)",
                      border: `1px solid ${COLORS.borderHairline}`,
                      fontFamily: FONTS.mono,
                      fontSize: 18,
                      fontWeight: 700,
                      color:
                        file === ".git/HEAD" ? COLORS.electricSky : COLORS.warmBoneSub,
                    }}
                  >
                    {file}
                  </div>
                )
              )}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                justifyContent: "center",
                gap: 24,
              }}
            >
              <KineticLine
                frame={f}
                start={0}
                duration={12}
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 96,
                  fontWeight: 800,
                  letterSpacing: "-0.045em",
                  color: COLORS.warmBone,
                }}
              >
                Plain Markdown +
              </KineticLine>
              <KineticLine
                frame={f}
                start={5}
                duration={14}
                trackTighten={false}
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: "italic",
                  fontSize: 126,
                  color: COLORS.emeraldCore,
                  padding: "0 10px",
                }}
              >
                Git.
              </KineticLine>
            </div>

            <div
              style={{
                marginTop: 26,
                fontFamily: FONTS.mono,
                fontSize: 20,
                fontWeight: 600,
                letterSpacing: "0.18em",
                color: COLORS.slateBody,
              }}
            >
              ZERO VENDOR LOCK-IN &middot; AUDITABLE DIFFS FOREVER
            </div>
          </AbsoluteFill>
        </CameraRig>
      </AbsoluteFill>
    );
  }

  // SLASH 4 (f135–240): Unified Open-Core Enterprise Monolith -> Exponential Dissolve to Quiet Close
  const f = frame - 135;
  const enter = prog(f, 0, 18, CAM_DOLLY);
  const exit = prog(f, 84, 105, WHIP_CUT);
  const zoom = interpolate(enter, [0, 1], [0.95, 1.0]) * interpolate(exit, [0, 1], [1, 0.86]);
  const op = interpolate(exit, [0, 1], [1, 0]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian, opacity: op }}>
      <FilmAtmosphere
        plate="obsidian"
        plateOpacity={0.68}
        darkGlaze={0.34}
        accentTint="emerald"
        durationInFrames={105}
      />

      <CameraRig zoom={zoom} rotX={5}>
        <AbsoluteFill
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            gap: 36,
          }}
        >
          {/* Architectural Split-Monolith Glass Bar */}
          <div
            style={{
              width: 1520,
              borderRadius: 24,
              backgroundColor: "rgba(11, 14, 21, 0.92)",
              border: `1px solid ${COLORS.borderHairline}`,
              boxShadow:
                "0 44px 120px rgba(0,0,0,0.85), inset 0 1px 0 rgba(245,242,235,0.28)",
              display: "grid",
              gridTemplateColumns: "1fr 1px 1fr",
              overflow: "hidden",
            }}
          >
            {/* Left Half: MIT Open Source */}
            <div style={{ padding: "54px 58px", position: "relative" }}>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: "linear-gradient(90deg, #10B981, #34D399)",
                }}
              />
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13.5,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: COLORS.emeraldCore,
                  marginBottom: 12,
                }}
              >
                LOCAL-FIRST DEVELOPER CORE
              </div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 58,
                  fontWeight: 800,
                  letterSpacing: "-0.04em",
                  color: COLORS.warmBone,
                }}
              >
                MIT Open Source
              </div>
              <div
                style={{
                  marginTop: 16,
                  fontFamily: FONTS.mono,
                  fontSize: 19,
                  color: COLORS.warmBoneSub,
                  lineHeight: 1.5,
                }}
              >
                Zero-dep CLI, Studio &amp; 8-Tool Stdio MCP.
                <br />
                Runs 100% locally in your own Git repo.
              </div>
            </div>

            {/* 1px Specular Divider */}
            <div
              style={{
                background:
                  "linear-gradient(180deg, transparent, rgba(245,242,235,0.26), transparent)",
              }}
            />

            {/* Right Half: Enterprise VPC */}
            <div style={{ padding: "54px 58px", position: "relative" }}>
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: "linear-gradient(90deg, #2563EB, #38BDF8)",
                }}
              />
              <div
                style={{
                  fontFamily: FONTS.mono,
                  fontSize: 13.5,
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: COLORS.electricSky,
                  marginBottom: 12,
                }}
              >
                ZERO-DATA-RETENTION GOVERNANCE
              </div>
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 58,
                  fontWeight: 800,
                  letterSpacing: "-0.04em",
                  color: COLORS.warmBone,
                }}
              >
                Enterprise VPC
              </div>
              <div
                style={{
                  marginTop: 16,
                  fontFamily: FONTS.mono,
                  fontSize: 19,
                  color: COLORS.warmBoneSub,
                  lineHeight: 1.5,
                }}
              >
                Air-Gapped Memory Firewall &amp; SHA-256 Git Audit Ledger.
                <br />
                SOC-2 &amp; EU AI Act provenance out of the box.
              </div>
            </div>
          </div>

          {/* Razor 4-Item Proof Strip */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 32,
              fontFamily: FONTS.mono,
              fontSize: 20,
              fontWeight: 700,
              color: COLORS.warmBoneSub,
            }}
          >
            <span style={{ color: COLORS.electricSky }}>0.47 ms p50</span>
            <span style={{ color: COLORS.slateDim }}>&middot;</span>
            <span style={{ color: COLORS.warmBone }}>0 npm deps</span>
            <span style={{ color: COLORS.slateDim }}>&middot;</span>
            <span style={{ color: COLORS.emeraldCore }}>72/72 CI Tests</span>
            <span style={{ color: COLORS.slateDim }}>&middot;</span>
            <span style={{ color: COLORS.emeraldCore }}>44/44 Firewall</span>
          </div>
        </AbsoluteFill>
      </CameraRig>
    </AbsoluteFill>
  );
};
