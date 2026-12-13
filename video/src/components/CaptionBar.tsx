import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { COLORS, EASE_OUT_EXPO, FONTS } from "../theme";

type CaptionSegment = {
  text: string;
  accent?: "crimson" | "emerald" | "cobalt" | "amber";
};

type CaptionCue = {
  start: number;
  end: number;
  segments: CaptionSegment[];
};

const CUES: CaptionCue[] = [
  {
    start: 6,
    end: 174,
    segments: [
      { text: "Human wikis dump stale docs into prompts — " },
      { text: "9,330 tokens", accent: "crimson" },
      { text: " of context rot choking your agents." },
    ],
  },
  {
    start: 186,
    end: 354,
    segments: [
      { text: "HyperCortex compiles memory into a " },
      { text: "627-token L0 Core RAM", accent: "emerald" },
      { text: " — cutting bloat by " },
      { text: "90.6%", accent: "emerald" },
      { text: "." },
    ],
  },
  {
    start: 366,
    end: 594,
    segments: [
      { text: "Bi-temporal Git truth: new facts " },
      { text: "supersede", accent: "amber" },
      { text: " stale rows automatically — " },
      { text: "0 active contradictions", accent: "emerald" },
      { text: "." },
    ],
  },
  {
    start: 606,
    end: 819,
    segments: [
      { text: "8.3× faster recall", accent: "emerald" },
      { text: ", 5× fewer tokens, and deterministic " },
      { text: "Memory Firewall", accent: "cobalt" },
      { text: " guards blocking injections cold." },
    ],
  },
  {
    start: 831,
    end: 1014,
    segments: [
      { text: "0.49 ms p50 recall", accent: "cobalt" },
      { text: ", " },
      { text: "44/44 Context CI", accent: "emerald" },
      { text: ", 0 npm deps — one 8-tool MCP for every AI agent." },
    ],
  },
  {
    start: 1026,
    end: 1106,
    segments: [
      { text: "Boot a deterministic Context OS in one command: " },
      { text: "npx hypercortex-os init", accent: "emerald" },
      { text: "." },
    ],
  },
];

function accentColor(accent?: CaptionSegment["accent"]): string {
  switch (accent) {
    case "crimson":
      return COLORS.crimsonBright;
    case "emerald":
      return COLORS.emeraldBright;
    case "cobalt":
      return "#60A5FA";
    case "amber":
      return "#FBBF24";
    default:
      return "#F8FAFC";
  }
}

export const CaptionBar: React.FC = () => {
  const frame = useCurrentFrame();
  const active = CUES.find((c) => frame >= c.start && frame <= c.end);
  if (!active) return null;

  const enter = interpolate(frame, [active.start, active.start + 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT_EXPO,
  });
  const exit = interpolate(frame, [active.end - 10, active.end], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const opacity = Math.min(enter, exit);
  const translateY = interpolate(enter, [0, 1], [10, 0]);

  return (
    <div
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 34,
        display: "flex",
        justifyContent: "center",
        pointerEvents: "none",
        opacity,
        transform: `translateY(${translateY}px)`,
      }}
    >
      <div
        style={{
          maxWidth: 1380,
          padding: "14px 32px",
          borderRadius: 16,
          backgroundColor: "rgba(11, 13, 18, 0.88)",
          border: "1px solid rgba(255, 255, 255, 0.13)",
          boxShadow: "0 18px 48px rgba(0, 0, 0, 0.58)",
          textAlign: "center",
          fontFamily: FONTS.sans,
          fontSize: 27,
          fontWeight: 600,
          lineHeight: 1.32,
          letterSpacing: "-0.015em",
          color: "#F8FAFC",
        }}
      >
        {active.segments.map((seg, i) => (
          <span
            key={i}
            style={{
              color: accentColor(seg.accent),
              fontWeight: seg.accent ? 700 : 600,
              fontFamily:
                seg.text === "npx hypercortex-os init" ? FONTS.mono : FONTS.sans,
              fontSize: seg.text === "npx hypercortex-os init" ? 24 : 27,
            }}
          >
            {seg.text}
          </span>
        ))}
      </div>
    </div>
  );
};
