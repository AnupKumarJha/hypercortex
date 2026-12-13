import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { COLORS, FONTS } from "./theme";
import { Beat1ScrollStopper } from "./scenes/Beat1ScrollStopper";
import { Beat2ThesisSlam } from "./scenes/Beat2ThesisSlam";
import { Beat3NotionMigration } from "./scenes/Beat3NotionMigration";
import { Beat4BiTemporalGit } from "./scenes/Beat4BiTemporalGit";
import { Beat5MemoryFirewall } from "./scenes/Beat5MemoryFirewall";
import { Beat6OrbitalAgents } from "./scenes/Beat6OrbitalAgents";
import { Beat8ClosingLockup } from "./scenes/Beat8ClosingLockup";

/**
 * 22-Second Viral X Autoplay Teaser (660 frames @ 30fps, 120 BPM)
 * Designed for >65% completion rate, mobile safe-zone clarity, and clean infinite looping.
 */
export const TeaserX22s: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgObsidian,
        fontFamily: FONTS.display,
      }}
    >
      {/* T1 (0:00.0–0:03.0 · f0–90): Macro IDE Choke -> PRODUCTION ERROR -> 0.27s Pitch-Black Silence */}
      <Sequence from={0} durationInFrames={90}>
        <Beat1ScrollStopper durationInFrames={90} errorFrame={58} smashFrame={82} />
      </Sequence>

      {/* T2 (0:03.0–0:06.5 · f90–195): Sub-Bass Thesis Slam + Volumetric Logo Flash */}
      <Sequence from={90} durationInFrames={105}>
        <Beat2ThesisSlam durationInFrames={105} compact />
      </Sequence>

      {/* T3a (0:06.5–0:09.5 · f195–285): 1-Click Notion Migration (9,400 -> 627 tok · 38 ms) */}
      <Sequence from={195} durationInFrames={90}>
        <Beat3NotionMigration durationInFrames={90} fastMode />
      </Sequence>

      {/* T3b (0:09.5–0:12.0 · f285–360): Bi-Temporal Git Commit (F-12 / a9f3c21 -> F-01 SUPERSEDED) */}
      <Sequence from={285} durationInFrames={75}>
        <Beat4BiTemporalGit durationInFrames={75} fastMode />
      </Sequence>

      {/* T4a (0:12.0–0:14.5 · f360–435): Memory Firewall Interception (HTTP -32003 · 0.47 ms) */}
      <Sequence from={360} durationInFrames={75}>
        <Beat5MemoryFirewall durationInFrames={75} fastMode />
      </Sequence>

      {/* T4b (0:14.5–0:16.5 · f435–495): 5-Agent Orbital MCP Pulse */}
      <Sequence from={435} durationInFrames={60}>
        <Beat6OrbitalAgents durationInFrames={60} fastMode />
      </Sequence>

      {/* T5 (0:16.5–0:22.0 · f495–660): Terminal Quickstart -> Museum Lockup */}
      <Sequence from={495} durationInFrames={165}>
        <Beat8ClosingLockup durationInFrames={165} fastMode />
      </Sequence>
    </AbsoluteFill>
  );
};
