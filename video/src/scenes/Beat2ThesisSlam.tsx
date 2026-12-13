import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { CameraRig } from "../components/CameraRig";
import { FilmAtmosphere, HyperCortexMonolith } from "../components/FilmAtmosphere";
import { KineticLine } from "../components/KineticType";
import { CAM_DOLLY, COLORS, FONTS, SNAP_SPRING, WHIP_CUT, prog } from "../theme";

export const Beat2ThesisSlam: React.FC<{
  durationInFrames?: number;
  compact?: boolean;
}> = ({ durationInFrames = 165, compact = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Timeline markers (supports both 165f Director's Cut and 105f X Teaser)
  const p1RecedeStart = compact ? 36 : 50;
  const p1RecedeEnd = compact ? 44 : 60;
  const p2Start = compact ? 45 : 60;
  const p2ExitStart = compact ? 80 : 110;
  const logoStart = compact ? 82 : 113;

  // Subtle camera micro-creep forward throughout thesis for subconscious gravity
  const zoom = interpolate(frame, [0, durationInFrames], [1.0, 1.055], {
    extrapolateRight: "clamp",
  });

  // Phrase 1: "Notion was built for humans." recedes into Z-depth
  const p1Recede = prog(frame, p1RecedeStart, p1RecedeEnd, WHIP_CUT);
  const p1Z = interpolate(p1Recede, [0, 1], [0, -240]);
  const p1Op = interpolate(p1Recede, [0, 1], [1, 0]);
  const p1Blur = interpolate(p1Recede, [0, 1], [0, 8]);

  // Phrase 2: "Agents need an Operating System."
  const p2Enter = prog(frame, p2Start, p2Start + 14, CAM_DOLLY);
  const p2Exit = prog(frame, p2ExitStart, p2ExitStart + 10, WHIP_CUT);
  const p2Z = interpolate(p2Enter, [0, 1], [48, 0]) - interpolate(p2Exit, [0, 1], [0, 140]);
  const p2Op = Math.min(p2Enter, interpolate(p2Exit, [0, 1], [1, 0]));
  const underlineDraw = prog(frame, p2Start + 18, p2Start + 40, CAM_DOLLY);

  // Part 3: HyperCortex Volumetric Ignition (peaks cleanly at local f140 = global f245!)
  const logoSpring = spring({
    frame: Math.max(0, frame - logoStart),
    fps,
    config: SNAP_SPRING,
  });
  const logoOp = prog(frame, logoStart, logoStart + 12);
  const logoScale = interpolate(logoSpring, [0, 1], [0.88, 1]);
  const sweepProg = prog(frame, logoStart + 6, logoStart + 42, CAM_DOLLY);
  const subOp = prog(frame, logoStart + 20, logoStart + 34);

  // Subtle spatial whip out at very end into Beat 3
  const exitWhip = prog(frame, durationInFrames - 10, durationInFrames, WHIP_CUT);
  const finalScale = interpolate(exitWhip, [0, 1], [1, 0.94]);
  const finalOp = interpolate(exitWhip, [0, 1], [1, 0]);

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgObsidian }}>
      {/* 35mm Obsidian Monolith Architectural Lighting Plate */}
      <FilmAtmosphere
        plate="obsidian"
        plateOpacity={0.68}
        darkGlaze={0.34}
        accentTint={frame >= logoStart ? "emerald" : "sky"}
        durationInFrames={durationInFrames}
        plateScaleFrom={1.03}
        plateScaleTo={1.11}
        sweepProgress={frame >= logoStart + 4 ? sweepProg : undefined}
      />

      <CameraRig zoom={zoom}>
        {/* PHRASE 1: "Notion was built for humans." */}
        {frame < p1RecedeEnd + 2 && (
          <AbsoluteFill
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateZ(${p1Z}px)`,
              opacity: p1Op,
              filter: p1Blur > 0.2 ? `blur(${p1Blur}px)` : undefined,
            }}
          >
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "0 28px",
                maxWidth: 1560,
                fontFamily: FONTS.display,
                fontSize: 108,
                fontWeight: 800,
                letterSpacing: "-0.045em",
                lineHeight: 1.02,
                color: COLORS.warmBone,
              }}
            >
              <KineticLine frame={frame} start={0} duration={14}>
                Notion
              </KineticLine>
              <KineticLine frame={frame} start={7} duration={14}>
                was built
              </KineticLine>
              <KineticLine
                frame={frame}
                start={15}
                duration={15}
                style={{ color: COLORS.slateBody }}
              >
                for humans.
              </KineticLine>
            </div>
          </AbsoluteFill>
        )}

        {/* PHRASE 2: "Agents need an Operating System." */}
        {frame >= p2Start && frame <= p2ExitStart + 12 && (
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              transform: `translateZ(${p2Z}px)`,
              opacity: p2Op,
              textAlign: "center",
            }}
          >
            <KineticLine
              frame={frame}
              start={p2Start}
              duration={15}
              style={{
                fontFamily: FONTS.display,
                fontSize: 96,
                fontWeight: 800,
                letterSpacing: "-0.045em",
                lineHeight: 1.02,
                color: COLORS.warmBone,
              }}
            >
              Agents need an
            </KineticLine>

            <div style={{ marginTop: 8, position: "relative", display: "inline-block" }}>
              <KineticLine
                frame={frame}
                start={p2Start + 10}
                duration={17}
                trackTighten={false}
                style={{
                  fontFamily: FONTS.serif,
                  fontStyle: "italic",
                  fontSize: 142,
                  fontWeight: 400,
                  letterSpacing: "-0.015em",
                  lineHeight: 1.04,
                  color: COLORS.warmBone,
                  padding: "0 18px",
                }}
              >
                Operating System.
              </KineticLine>

              {/* Razor-Sharp Emerald-to-Sky Optical Light Hairline */}
              <div
                style={{
                  margin: "12px auto 0 auto",
                  width: `${underlineDraw * 100}%`,
                  height: 3,
                  borderRadius: 999,
                  background:
                    "linear-gradient(90deg, #10B981 0%, #34D399 48%, #38BDF8 100%)",
                  boxShadow:
                    "0 0 26px rgba(52, 211, 153, 0.75), 0 0 44px rgba(56, 189, 248, 0.45)",
                }}
              />
            </div>
          </AbsoluteFill>
        )}

        {/* PHRASE 3: Volumetric HyperCortex Ignition */}
        {frame >= logoStart && (
          <AbsoluteFill
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              opacity: logoOp * finalOp,
              transform: `scale(${logoScale * finalScale})`,
            }}
          >
            {/* Volumetric Specular Halo behind Monolith */}
            <div
              style={{
                position: "absolute",
                width: 820,
                height: 380,
                borderRadius: 999,
                background:
                  "radial-gradient(ellipse at center, rgba(16, 185, 129, 0.20) 0%, rgba(56, 189, 248, 0.14) 44%, transparent 72%)",
                filter: "blur(36px)",
              }}
            />

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 30,
                position: "relative",
              }}
            >
              <HyperCortexMonolith size={116} glow sheenProgress={sweepProg} />
              <div
                style={{
                  fontFamily: FONTS.display,
                  fontSize: 112,
                  fontWeight: 800,
                  letterSpacing: "-0.048em",
                  lineHeight: 1,
                  color: COLORS.warmBone,
                  textShadow: "0 16px 60px rgba(0, 0, 0, 0.72)",
                }}
              >
                HyperCortex
              </div>
            </div>

            <div
              style={{
                marginTop: 28,
                opacity: subOp,
                transform: `translateY(${interpolate(subOp, [0, 1], [14, 0])}px)`,
                fontFamily: FONTS.mono,
                fontSize: 18,
                fontWeight: 600,
                letterSpacing: "0.22em",
                color: COLORS.warmBoneSub,
              }}
            >
              DETERMINISTIC CONTEXT OS &nbsp;&middot;&nbsp; MEMORY FIREWALL
            </div>
          </AbsoluteFill>
        )}
      </CameraRig>
    </AbsoluteFill>
  );
};
