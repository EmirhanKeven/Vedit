import type { SceneTheme } from "../types.js";

export const minimalPsychologyTheme: SceneTheme = {
  id: "minimal_psychology",
  colors: {
    background: "#111827",
    surface: "#1F2937",
    surfaceAlt: "#273449",
    textPrimary: "#F9FAFB",
    textSecondary: "#D1D5DB",
    accent: "#A7F3D0",
    border: "#4B5563",
    shadow: "rgba(17, 24, 39, 0.55)",
    overlay: "rgba(17, 24, 39, 0.36)",
    vignette: "rgba(17, 24, 39, 0.56)",
  },
  typography: {
    titleFontFamily: "Arial",
    bodyFontFamily: "Arial",
    titleWeight: 700,
    bodyWeight: 600,
  },
  cards: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 24,
    imageFit: "cover",
    shadowBlur: 18,
    shadowOffsetY: 8,
    defaultRotationRangeDeg: 2,
  },
  motion: {
    enterDurationSec: 0.32,
    exitDurationSec: 0.25,
    staggerSec: 0.34,
    easing: "easeOut",
  },
  media: {
    filter: "contrast(0.98) saturate(0.9)",
    overlayOpacity: 0.2,
    vignetteStrength: 0.42,
  },
  treatments: {
    stat: { background: "#111827", glow: "0 0 42px rgba(167, 243, 208, 0.18)" },
    quote: {
      background: "rgba(31, 41, 55, 0.96)",
      border: "1px solid #4B5563",
      quoteMarkColor: "#A7F3D0",
    },
    chapter: { background: "#111827", ruleColor: "#A7F3D0" },
    desk: {
      background: "linear-gradient(145deg, #111827 0%, #1F2937 100%)",
      surface: "linear-gradient(145deg, #2B384B 0%, #1B2534 100%)",
    },
  },
  roles: { title: "title", body: "body", label: "label" },
  transitions: { defaultType: "crossfade", defaultDurationSec: 0.4 },
  choreography: {
    defaultPacing: "normal",
    scenes: {
      quote_card: { itemHoldSec: 1.1, finalHoldSec: 2.1 },
    },
  },
};
