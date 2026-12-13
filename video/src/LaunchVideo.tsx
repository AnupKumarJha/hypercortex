import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { StudioBackdrop } from "./components/StudioFrame";
import { CaptionBar } from "./components/CaptionBar";
import { FONTS } from "./theme";
import { Scene1PainHook } from "./scenes/Scene1PainHook";
import { Scene2Reveal } from "./scenes/Scene2Reveal";
import { Scene3BiTemporal } from "./scenes/Scene3BiTemporal";
import { Scene4Showdown } from "./scenes/Scene4Showdown";
import { Scene5TelemetryMCP } from "./scenes/Scene5TelemetryMCP";
import { Scene6QuickstartLockup } from "./scenes/Scene6QuickstartLockup";

function getChapterMeta(frame: number): {
  mood: "crimson" | "cobalt" | "emerald" | "dual";
  index: string;
  label: string;
  showChrome: boolean;
} {
  if (frame < 180) {
    return { mood: "crimson", index: "01", label: "CONTEXT ROT", showChrome: true };
  }
  if (frame < 360) {
    return { mood: "emerald", index: "02", label: "HYPERCORTEX OS", showChrome: true };
  }
  if (frame < 600) {
    return { mood: "cobalt", index: "03", label: "BI-TEMPORAL GIT", showChrome: true };
  }
  if (frame < 825) {
    return { mood: "dual", index: "04", label: "FIREWALL SHOWDOWN", showChrome: true };
  }
  if (frame < 1020) {
    return { mood: "cobalt", index: "05", label: "TELEMETRY & MCP", showChrome: true };
  }
  return {
    mood: "emerald",
    index: "06",
    label: "QUICKSTART",
    showChrome: frame < 1108,
  };
}

export const LaunchVideo: React.FC = () => {
  const frame = useCurrentFrame();
  const meta = getChapterMeta(frame);

  return (
    <AbsoluteFill style={{ fontFamily: FONTS.sans }}>
      <StudioBackdrop
        mood={meta.mood}
        showChrome={meta.showChrome}
        chapterIndex={meta.index}
        chapterLabel={meta.label}
        totalFrames={1200}
      />

      {/* Scene 1 (0–6s · frames 0–180): The Pain Hook */}
      <Sequence from={0} durationInFrames={180}>
        <Scene1PainHook />
      </Sequence>

      {/* Scene 2 (6–12s · frames 180–360): The Reveal */}
      <Sequence from={180} durationInFrames={180}>
        <Scene2Reveal />
      </Sequence>

      {/* Scene 3 (12–20s · frames 360–600): Bi-Temporal Truth + Git */}
      <Sequence from={360} durationInFrames={240}>
        <Scene3BiTemporal />
      </Sequence>

      {/* Scene 4 (20–27.5s · frames 600–825): Choke Simulator & Firewall Showdown */}
      <Sequence from={600} durationInFrames={225}>
        <Scene4Showdown />
      </Sequence>

      {/* Scene 5 (27.5–34s · frames 825–1020): Enterprise Telemetry & Universal MCP */}
      <Sequence from={825} durationInFrames={195}>
        <Scene5TelemetryMCP />
      </Sequence>

      {/* Scene 6 (34–40s · frames 1020–1200): Terminal Quickstart & Brand Lockup */}
      <Sequence from={1020} durationInFrames={180}>
        <Scene6QuickstartLockup />
      </Sequence>

      {/* Bold Bottom Autoplay Captions */}
      <CaptionBar />
    </AbsoluteFill>
  );
};
