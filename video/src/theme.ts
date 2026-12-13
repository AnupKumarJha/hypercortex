import { Easing, interpolate } from "remotion";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadJetBrainsMono } from "@remotion/google-fonts/JetBrainsMono";

const inter = loadInter("normal", {
  weights: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
});

const jetBrainsMono = loadJetBrainsMono("normal", {
  weights: ["400", "500", "600", "700"],
  subsets: ["latin"],
});

export const FONTS = {
  sans: `${inter.fontFamily}, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`,
  mono: `${jetBrainsMono.fontFamily}, "SF Mono", Menlo, Monaco, monospace`,
} as const;

export const COLORS = {
  bg: "#090A0D",
  surfaceDark: "#12141B",
  surfaceDarkElevated: "#171923",
  surfacePaper: "#FCFBF8",
  surfacePaperSubtle: "#F4F2EC",
  borderDark: "rgba(255, 255, 255, 0.09)",
  borderDarkStrong: "rgba(255, 255, 255, 0.16)",
  borderPaper: "#E5E2D9",
  textPrimary: "#F8FAFC",
  textSecondary: "#9BA3B4",
  textMuted: "#687082",
  inkPrimary: "#14151A",
  inkSecondary: "#525560",
  inkMuted: "#7B7F8C",
  cobalt: "#2F80ED",
  cobaltSoft: "rgba(47, 128, 237, 0.15)",
  cobaltBorder: "rgba(47, 128, 237, 0.42)",
  emerald: "#10B981",
  emeraldBright: "#34D399",
  emeraldSoft: "rgba(16, 185, 129, 0.14)",
  emeraldBorder: "rgba(16, 185, 129, 0.42)",
  crimson: "#EF4444",
  crimsonBright: "#F87171",
  crimsonSoft: "rgba(239, 68, 68, 0.15)",
  crimsonBorder: "rgba(239, 68, 68, 0.44)",
  amber: "#F59E0B",
  amberSoft: "rgba(245, 158, 11, 0.15)",
  amberBorder: "rgba(245, 158, 11, 0.44)",
} as const;

export const EASE_OUT_EXPO = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_OUT_QUINT = Easing.bezier(0.22, 1, 0.36, 1);
export const EASE_IN_OUT = Easing.bezier(0.45, 0, 0.55, 1);
export const EASE_POP = Easing.bezier(0.34, 1.45, 0.64, 1);

export function progress(
  frame: number,
  start: number,
  end: number,
  easing: (t: number) => number = EASE_OUT_EXPO
): number {
  return interpolate(frame, [start, end], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing,
  });
}

export function fadeOut(frame: number, start: number, end: number): number {
  return interpolate(frame, [start, end], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.cubic),
  });
}

export function formatInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}
