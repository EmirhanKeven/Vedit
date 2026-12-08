import type { SceneTheme } from "../types.js";

export const explainedCleanLightTheme: SceneTheme = {
  id: "explained_clean_light",
  colors: {
    background: "#F7F8FA",
    surface: "#FFFFFF",
    surfaceAlt: "#EEF2F6",
    textPrimary: "#172033",
    textSecondary: "#556176",
    accent: "#3568D4",
    border: "#CBD3DF",
    shadow: "rgba(23, 32, 51, 0.14)",
    overlay: "rgba(247, 248, 250, 0.82)",
    vignette: "rgba(23, 32, 51, 0.06)",
  },
  typography: {
    titleFontFamily: "Arial",
    bodyFontFamily: "Arial",
    monoFontFamily: "Arial",
    titleWeight: 800,
    bodyWeight: 500,
  },
  cards: {
    borderRadius: 8,
    borderWidth: 2,
    padding: 24,
    imageFit: "cover",
    shadowBlur: 14,
    shadowOffsetY: 5,
    defaultRotationRangeDeg: 0,
  },
  motion: {
    enterDurationSec: 0.32,
    exitDurationSec: 0.28,
    staggerSec: 0.12,
    easing: "easeInOut",
  },
  media: {
    overlayOpacity: 0,
    vignetteStrength: 0,
  },
  treatments: {
    stat: {
      background: "#FFFFFF",
      glow: "0 6px 18px rgba(23, 32, 51, 0.12)",
    },
    quote: {
      background: "#FFFFFF",
      border: "1px solid #CBD3DF",
      quoteMarkColor: "#3568D4",
    },
    chapter: {
      background: "#F7F8FA",
      ruleColor: "#3568D4",
    },
    desk: {
      background: "#F7F8FA",
      surface: "#FFFFFF",
    },
  },
  roles: {
    title: "title",
    body: "body",
    label: "label",
  },
  transitions: {
    defaultType: "crossfade",
    defaultDurationSec: 0.35,
  },
  choreography: {
    defaultPacing: "normal",
    scenes: {},
  },
  behavior: {
    mode: "explained",
    boardMotion: "stable",
    shadowScale: 0.45,
  },
};
