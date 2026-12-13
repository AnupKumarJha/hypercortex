import { Easing, interpolate } from "remotion";
import { loadFont as loadPlusJakarta } from "@remotion/google-fonts/PlusJakartaSans";
import { loadFont as loadInstrumentSerif } from "@remotion/google-fonts/InstrumentSerif";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

const plusJakarta = loadPlusJakarta("normal", {
  weights: ["500", "600", "700", "800"],
  subsets: ["latin"],
});

const instrumentSerifItalic = loadInstrumentSerif("italic", {
  weights: ["400"],
  subsets: ["latin"],
});

const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

export const FONTS = {
  display: `${plusJakarta.fontFamily}, -apple-system, BlinkMacSystemFont, sans-serif`,
  serif: `${instrumentSerifItalic.fontFamily}, Georgia, serif`,
  mono: `${jetBrainsMono.fontFamily}, "SF Mono", Menlo, monospace`,
} as const;

export const COLORS = {
  bgObsidian: "#050608",
  bgElevated: "#0C0E14",
  glassChassis: "rgba(12, 15, 22, 0.86)",
  glassChassisDeep: "rgba(9, 11, 17, 0.92)",
  glassRimTop:
    "linear-gradient(90deg, transparent 4%, rgba(245, 242, 235, 0.34) 50%, transparent 96%)",
  borderHairline: "rgba(245, 242, 235, 0.12)",
  borderStrong: "rgba(245, 242, 235, 0.22)",
  warmBone: "#F5F2EB",
  warmBoneSub: "#D6D1C4",
  slateBody: "#8E95A5",
  slateDim: "#505768",
  vermilion: "#FF453A",
  vermilionSoft: "rgba(255, 69, 58, 0.15)",
  vermilionGlow: "rgba(255, 69, 58, 0.28)",
  vermilionBorder: "rgba(255, 69, 58, 0.52)",
  emerald: "#10B981",
  emeraldCore: "#34D399",
  emeraldSoft: "rgba(16, 185, 129, 0.14)",
  emeraldBorder: "rgba(16, 185, 129, 0.48)",
  electricSky: "#38BDF8",
  skySoft: "rgba(56, 189, 248, 0.14)",
  skyBorder: "rgba(56, 189, 248, 0.45)",
  cobaltDeep: "#2563EB",
  amberSupersede: "#F59E0B",
  amberSoft: "rgba(245, 158, 11, 0.16)",
  amberBorder: "rgba(245, 158, 11, 0.52)",
} as const;

// Named Cinema Physics Curves
export const CAM_DOLLY = Easing.bezier(0.22, 1, 0.36, 1);
export const WHIP_CUT = Easing.bezier(0.76, 0, 0.24, 1);
export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);

export const SNAP_SPRING = {
  mass: 0.9,
  stiffness: 220,
  damping: 24,
} as const;

export const IMPACT_SLAM = {
  mass: 0.65,
  stiffness: 340,
  damping: 19,
} as const;

export function prog(
  frame: number,
  start: number,
  end: number,
  easing: (t: number) => number = CAM_DOLLY
): number {
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
}

export function formatInt(v: number): string {
  return Math.round(v).toLocaleString("en-US");
}
