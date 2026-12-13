import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { COLORS, FONTS } from "./theme";
import { Beat1ScrollStopper } from "./scenes/Beat1ScrollStopper";
import { Beat2ThesisSlam } from "./scenes/Beat2ThesisSlam";
import { Beat3NotionMigration } from "./scenes/Beat3NotionMigration";
import { Beat4BiTemporalGit } from "./scenes/Beat4BiTemporalGit";
import { Beat5MemoryFirewall } from "./scenes/Beat5MemoryFirewall";
import { Beat6OrbitalAgents } from "./scenes/Beat6OrbitalAgents";
import { Beat7EnterpriseScale } from "./scenes/Beat7EnterpriseScale";
import { Beat8ClosingLockup } from "./scenes/Beat8ClosingLockup";

export const LaunchVideo: React.FC = () => {
  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgObsidian,
        fontFamily: FONTS.display,
      }}
    >
      {/* Beat 1 (0:00.0–0:03.5 · f0–105): Macro IDE Notion Choke + 0.35s Pitch-Black Silence Smash */}
      <Sequence from={0} durationInFrames={105}>
        <Beat1ScrollStopper durationInFrames={105} errorFrame={68} smashFrame={95} />
      </Sequence>

      {/* Beat 2 (0:03.5–0:09.0 · f105–270): Sub-Bass Drop Thesis Slam + Volumetric Logo Ignition */}
      <Sequence from={105} durationInFrames={165}>
        <Beat2ThesisSlam durationInFrames={165} />
      </Sequence>

      {/* Beat 3 (0:09.0–0:17.0 · f270–510): 3D Studio 1-Click Notion Import -> 627 tok (-93.3%) in 38 ms */}
      <Sequence from={270} durationInFrames={240}>
        <Beat3NotionMigration durationInFrames={240} />
      </Sequence>

      {/* Beat 4 (0:17.0–0:26.0 · f510–780): Bi-Temporal Git Graph (F-12 / a9f3c21 Supersedes F-01) */}
      <Sequence from={510} durationInFrames={270}>
        <Beat4BiTemporalGit durationInFrames={270} />
      </Sequence>

      {/* Beat 5 (0:26.0–0:35.0 · f780–1050): Deterministic Memory Firewall Collision (-32003 · 0.47 ms · 44/44 CI) */}
      <Sequence from={780} durationInFrames={270}>
        <Beat5MemoryFirewall durationInFrames={270} />
      </Sequence>

      {/* Beat 6 (0:35.0–0:44.0 · f1050–1320): 3D Orbital Multi-Agent MCP Fabric */}
      <Sequence from={1050} durationInFrames={270}>
        <Beat6OrbitalAgents durationInFrames={270} />
      </Sequence>

      {/* Beat 7 (0:44.0–0:52.0 · f1320–1560): Apple "Don't Blink" Proof Slashes + Warm-Bone Inversion */}
      <Sequence from={1320} durationInFrames={240}>
        <Beat7EnterpriseScale durationInFrames={240} />
      </Sequence>

      {/* Beat 8 (0:52.0–1:00.0 · f1560–1800): Quiet-Close Terminal -> Museum Brand Lockup */}
      <Sequence from={1560} durationInFrames={240}>
        <Beat8ClosingLockup durationInFrames={240} />
      </Sequence>
    </AbsoluteFill>
  );
};
