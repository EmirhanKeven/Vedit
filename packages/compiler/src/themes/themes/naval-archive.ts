import type { SceneTheme } from "../types.js";

export const navalArchiveTheme: SceneTheme = {
  id: "naval_archive",
  colors: {
    background: "#08111F",
    surface: "#0F2033",
    surfaceAlt: "#162B44",
    textPrimary: "#F8FAFC",
    textSecondary: "#CBD5E1",
    accent: "#38BDF8",
    border: "#31506D",
    shadow: "rgba(2, 6, 23, 0.7)",
    overlay: "rgba(8, 17, 31, 0.48)",
    vignette: "rgba(2, 6, 23, 0.78)",
  },
  typography: {
    titleFontFamily: "Georgia",
    bodyFontFamily: "Georgia",
    monoFontFamily: "Consolas",
    titleWeight: 800,
    bodyWeight: 700,
  },
  cards: {
    borderRadius: 6,
    borderWidth: 1,
    padding: 22,
    imageFit: "contain",
    shadowBlur: 28,
    shadowOffsetY: 12,
    defaultRotationRangeDeg: 3,
  },
  motion: {
    enterDurationSec: 0.38,
    exitDurationSec: 0.3,
    staggerSec: 0.42,
    easing: "easeOut",
  },
  media: {
    filter: "sepia(0.26) contrast(1.05) saturate(0.78)",
    overlayOpacity: 0.32,
    vignetteStrength: 0.68,
  },
  treatments: {
    stat: { background: "#08111F", glow: "0 0 48px rgba(56, 189, 248, 0.24)" },
    quote: {
      background: "rgba(15, 32, 51, 0.94)",
      border: "1px solid #31506D",
      quoteMarkColor: "#38BDF8",
    },
    chapter: { background: "#08111F", ruleColor: "#38BDF8" },
    desk: {
      background: "linear-gradient(145deg, #07101C 0%, #10243A 100%)",
      surface: "linear-gradient(145deg, #17314A 0%, #0B1A2A 100%)",
      grainFilter: "sepia(0.12)",
    },
  },
  roles: { title: "title", body: "body", label: "mono" },
  transitions: { defaultType: "crossfade", defaultDurationSec: 0.5 },
  choreography: {
    defaultPacing: "slow",
    scenes: {
      desk_drop: { itemGapSec: 1.5, finalHoldSec: 2.7 },
    },
  },
};
