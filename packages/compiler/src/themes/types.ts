import type { ImageObjectFitV1, SceneStyleV1 } from "@vedit/contracts";
import type { ThemeChoreographyConfig } from "../choreography/index.js";

export type SceneTheme = {
  id: SceneStyleV1;
  colors: {
    background: string;
    surface: string;
    surfaceAlt: string;
    textPrimary: string;
    textSecondary: string;
    accent: string;
    border: string;
    shadow: string;
    overlay: string;
    vignette: string;
  };
  typography: {
    titleFontFamily: string;
    bodyFontFamily: string;
    monoFontFamily?: string;
    titleWeight: number;
    bodyWeight: number;
    letterSpacing?: number;
  };
  cards: {
    borderRadius: number;
    borderWidth: number;
    padding: number;
    imageFit: ImageObjectFitV1;
    shadowBlur: number;
    shadowOffsetY: number;
    defaultRotationRangeDeg: number;
  };
  motion: {
    enterDurationSec: number;
    exitDurationSec: number;
    staggerSec: number;
    easing: "linear" | "easeIn" | "easeOut" | "easeInOut";
  };
  media: {
    filter?: string;
    overlayOpacity?: number;
    vignetteStrength?: number;
  };
  treatments: {
    stat: {
      background: string;
      glow: string;
    };
    quote: {
      background: string;
      border: string;
      quoteMarkColor: string;
    };
    chapter: {
      background: string;
      ruleColor: string;
    };
    desk: {
      background: string;
      surface: string;
      grainFilter?: string;
    };
  };
  roles: {
    title: "display" | "title";
    body: "body" | "subtitle";
    label: "label" | "mono";
  };
  transitions: {
    defaultType: "cut" | "crossfade" | "fade_through_black";
    defaultDurationSec: number;
  };
  choreography: ThemeChoreographyConfig;
  behavior?: {
    mode: "cinematic" | "explained";
    boardMotion: "cinematic" | "stable";
    shadowScale: number;
  };
};
