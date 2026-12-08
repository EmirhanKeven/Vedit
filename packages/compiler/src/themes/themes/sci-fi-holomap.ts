import type { SceneTheme } from "../types.js";

export const sciFiHolomapTheme: SceneTheme = {
  id: "sci_fi_holomap",
  colors: {
    background: "#020617",
    surface: "#082F49",
    surfaceAlt: "#0C4A6E",
    textPrimary: "#E0F2FE",
    textSecondary: "#BAE6FD",
    accent: "#22D3EE",
    border: "#0891B2",
    shadow: "rgba(8, 145, 178, 0.38)",
    overlay: "rgba(2, 6, 23, 0.44)",
    vignette: "rgba(2, 6, 23, 0.76)",
  },
  typography: {
    titleFontFamily: "Arial",
    bodyFontFamily: "Arial",
    monoFontFamily: "Consolas",
    titleWeight: 800,
    bodyWeight: 700,
    letterSpacing: 0,
  },
  cards: {
    borderRadius: 4,
    borderWidth: 1,
    padding: 22,
    imageFit: "cover",
    shadowBlur: 30,
    shadowOffsetY: 10,
    defaultRotationRangeDeg: 1,
  },
  motion: {
    enterDurationSec: 0.28,
    exitDurationSec: 0.22,
    staggerSec: 0.3,
    easing: "easeOut",
  },
  media: {
    filter: "contrast(1.16) saturate(1.18) hue-rotate(8deg)",
    overlayOpacity: 0.12,
    vignetteStrength: 0.58,
  },
  treatments: {
    stat: { background: "#020617", glow: "0 0 58px rgba(34, 211, 238, 0.42)" },
    quote: {
      background: "rgba(8, 47, 73, 0.9)",
      border: "1px solid #0891B2",
      quoteMarkColor: "#22D3EE",
    },
    chapter: { background: "#020617", ruleColor: "#22D3EE" },
    desk: {
      background: "linear-gradient(145deg, #020617 0%, #082F49 100%)",
      surface: "linear-gradient(145deg, #0C4A6E 0%, #06243A 100%)",
      grainFilter: "contrast(1.08) saturate(1.12)",
    },
  },
  roles: { title: "display", body: "body", label: "mono" },
  transitions: { defaultType: "crossfade", defaultDurationSec: 0.36 },
  choreography: {
    defaultPacing: "normal",
    scenes: {
      stat_bomb: { itemGapSec: 0.75 },
    },
  },
};
