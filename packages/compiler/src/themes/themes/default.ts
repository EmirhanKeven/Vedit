import type { SceneTheme } from "../types.js";

export const defaultTheme: SceneTheme = {
  id: "default",
  colors: {
    background: "#0B0F19",
    surface: "#111827",
    surfaceAlt: "#1F2937",
    textPrimary: "#FFFFFF",
    textSecondary: "#D1D5DB",
    accent: "#F97316",
    border: "#374151",
    shadow: "rgba(0, 0, 0, 0.55)",
    overlay: "rgba(3, 7, 18, 0.42)",
    vignette: "rgba(0, 0, 0, 0.72)",
  },
  typography: {
    titleFontFamily: "Arial",
    bodyFontFamily: "Arial",
    titleWeight: 800,
    bodyWeight: 700,
  },
  cards: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 24,
    imageFit: "cover",
    shadowBlur: 26,
    shadowOffsetY: 12,
    defaultRotationRangeDeg: 4,
  },
  motion: {
    enterDurationSec: 0.35,
    exitDurationSec: 0.3,
    staggerSec: 0.38,
    easing: "easeOut",
  },
  media: {
    overlayOpacity: 0.42,
    vignetteStrength: 0.62,
  },
  treatments: {
    stat: { background: "#0B0F19", glow: "0 0 48px rgba(249, 115, 22, 0.28)" },
    quote: {
      background: "rgba(17, 24, 39, 0.92)",
      border: "1px solid #374151",
      quoteMarkColor: "#F97316",
    },
    chapter: { background: "#0B0F19", ruleColor: "#F97316" },
    desk: {
      background: "linear-gradient(145deg, #090D14 0%, #111827 100%)",
      surface: "linear-gradient(145deg, #172033 0%, #0F172A 100%)",
    },
  },
  roles: { title: "display", body: "body", label: "label" },
  transitions: { defaultType: "crossfade", defaultDurationSec: 0.45 },
  choreography: {
    defaultPacing: "normal",
  },
};
