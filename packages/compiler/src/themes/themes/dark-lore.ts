import type { SceneTheme } from "../types.js";

export const darkLoreTheme: SceneTheme = {
  id: "dark_lore",
  colors: {
    background: "#070707",
    surface: "#111111",
    surfaceAlt: "#1F1A1A",
    textPrimary: "#FFFFFF",
    textSecondary: "#D6D3D1",
    accent: "#B91C1C",
    border: "#4A1D1D",
    shadow: "rgba(0, 0, 0, 0.75)",
    overlay: "rgba(7, 7, 7, 0.5)",
    vignette: "rgba(0, 0, 0, 0.86)",
  },
  typography: {
    titleFontFamily: "Georgia",
    bodyFontFamily: "Georgia",
    titleWeight: 800,
    bodyWeight: 700,
  },
  cards: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 24,
    imageFit: "cover",
    shadowBlur: 34,
    shadowOffsetY: 16,
    defaultRotationRangeDeg: 5,
  },
  motion: {
    enterDurationSec: 0.42,
    exitDurationSec: 0.35,
    staggerSec: 0.44,
    easing: "easeOut",
  },
  media: {
    filter: "contrast(1.08) saturate(0.85) brightness(0.72)",
    overlayOpacity: 0.18,
    vignetteStrength: 0.82,
  },
  treatments: {
    stat: { background: "#070707", glow: "0 0 54px rgba(185, 28, 28, 0.34)" },
    quote: {
      background: "rgba(17, 17, 17, 0.94)",
      border: "1px solid #4A1D1D",
      quoteMarkColor: "#B91C1C",
    },
    chapter: { background: "#070707", ruleColor: "#B91C1C" },
    desk: {
      background: "linear-gradient(145deg, #050505 0%, #151010 100%)",
      surface: "linear-gradient(145deg, #241717 0%, #0D0A0A 100%)",
      grainFilter: "contrast(1.08)",
    },
  },
  roles: { title: "display", body: "body", label: "label" },
  transitions: { defaultType: "fade_through_black", defaultDurationSec: 0.55 },
  choreography: {
    defaultPacing: "slow",
    scenes: {
      chapter_card: { finalHoldSec: 2.8 },
      quote_card: { itemHoldSec: 1.25 },
    },
  },
};
