import type {
  InputEffectV1,
  InputImageLayerV1,
  InputSceneV1,
  InputTextLayerV1,
  LayoutPositionV1,
  OutputTargetV1,
  ScenePresetScriptSceneV1,
} from "@vedit/contracts";

import { resolveTypography, wrapTypographyText, type TypographyRole } from "../typography/index.js";
import type { SceneTheme } from "../themes/index.js";
import type { ResolvedSceneChoreography } from "../choreography/index.js";

export type CompileScenePresetInput<TScene extends ScenePresetScriptSceneV1 = ScenePresetScriptSceneV1> = {
  scene: TScene;
  placement: {
    startSec: number;
    endSec: number;
    contentStartSec: number;
    contentEndSec: number;
  };
  theme: SceneTheme;
  target: OutputTargetV1;
  choreography: ResolvedSceneChoreography;
};

export type ScenePresetCompiler<TScene extends ScenePresetScriptSceneV1 = ScenePresetScriptSceneV1> = (
  input: CompileScenePresetInput<TScene>,
) => InputSceneV1;

export type AuthorLayoutPosition = {
  token: LayoutPositionV1["token"];
  anchor?: LayoutPositionV1["anchor"];
  offsetX?: number;
  offsetY?: number;
};

export const absolute = (sec: number) => ({
  type: "absolute" as const,
  sec,
});

export const opacity = (
  _id: string,
  startSec: number,
  endSec: number,
  from: number,
  to: number,
): InputEffectV1 => ({
  type: "opacity",
  start: absolute(startSec),
  end: absolute(endSec),
  easing: "easeOut",
  from,
  to,
});

export const zoom = (
  id: string,
  startSec: number,
  endSec: number,
  from: number,
  to: number,
): InputEffectV1 => ({
  id,
  type: "zoom",
  start: absolute(startSec),
  end: absolute(endSec),
  easing: "easeInOut",
  from,
  to,
});

export const pan = (
  startSec: number,
  endSec: number,
  startX: number,
  endX: number,
  startY = 0,
  endY = 0,
): InputEffectV1 => ({
  type: "pan",
  start: absolute(startSec),
  end: absolute(endSec),
  startX,
  endX,
  startY,
  endY,
});

export const translate = (
  id: string,
  startSec: number,
  endSec: number,
  fromX: number,
  toX: number,
  fromY: number,
  toY: number,
): InputEffectV1 => ({
  id,
  type: "translate",
  start: absolute(startSec),
  end: absolute(endSec),
  easing: "easeInOut",
  fromX,
  toX,
  fromY,
  toY,
});

export const textLayer = (input: {
  id: string;
  name: string;
  content: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  position: AuthorLayoutPosition;
  theme: SceneTheme;
  target: OutputTargetV1;
  typographyRole: TypographyRole;
  fontSizeOverride?: number;
  fontFamilyOverride?: string;
  color?: string;
  accentPhrase?: string;
  accentColor?: string;
  textAlign?: "left" | "center" | "right";
  textShadow?: string;
  preserveTextLayout?: boolean;
  effects?: InputEffectV1[];
  width?: string;
  height?: string;
  maxWidth?: string;
  padding?: string;
  background?: string;
  backgroundColor?: string;
  border?: string;
  borderRadius?: string;
  boxShadow?: string;
}): InputTextLayerV1 => {
  const typography = resolveTypography(input.typographyRole, input.theme, input.target);
  const textAlign = input.textAlign ?? typography.textAlign;

  return {
    id: input.id,
    name: input.name,
    type: "text",
    content: input.preserveTextLayout
      ? input.content
      : wrapTypographyText(input.content, typography),
    fontFamily: input.fontFamilyOverride ?? typography.fontFamily,
    fontSize: input.fontSizeOverride ?? typography.fontSize,
    color: input.color ?? input.theme.colors.textPrimary,
    textAlign,
    ...(input.accentPhrase ? { accentPhrase: input.accentPhrase } : {}),
    ...(input.accentColor ? { accentColor: input.accentColor } : {}),
    position: {
      token: input.position.token,
      anchor: input.position.anchor ?? "center",
      offsetX: input.position.offsetX ?? 0,
      offsetY: input.position.offsetY ?? 0,
    },
    start: absolute(input.startSec),
    end: absolute(input.endSec),
    effects: input.effects ?? [],
    zIndex: input.zIndex,
    style: {
      textAlign,
      verticalAnchor: "center",
      textShadow:
        input.textShadow ??
        `0 ${input.theme.cards.shadowOffsetY}px ${input.theme.cards.shadowBlur}px ${input.theme.colors.shadow}`,
      width: input.width ?? typography.maxWidth,
      height: input.height,
      maxWidth: input.maxWidth ?? input.width ?? typography.maxWidth,
      padding: input.padding ?? "0 32px",
      fontWeight: typography.fontWeight,
      lineHeight: typography.lineHeight,
      letterSpacing: typography.letterSpacing,
      textTransform: typography.textTransform,
      fontStyle: typography.fontStyle,
      overflowWrap: "anywhere",
      background: input.background,
      backgroundColor: input.backgroundColor,
      border: input.border,
      borderRadius: input.borderRadius,
      boxShadow: input.boxShadow,
    },
  };
};

export const imageLayer = (input: {
  id: string;
  name: string;
  assetId: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  position?: AuthorLayoutPosition;
  fit?: "contain" | "cover" | "fill";
  objectFit?: "cover" | "contain" | "fill" | "none" | "scale-down" | "pan-horizontal";
  objectPosition?: string;
  width?: string;
  height?: string;
  border?: string;
  borderRadius?: string;
  boxShadow?: string;
  backgroundColor?: string;
  effects?: InputEffectV1[];
}): InputImageLayerV1 => ({
  id: input.id,
  name: input.name,
  type: "image",
  assetId: input.assetId,
  start: absolute(input.startSec),
  end: absolute(input.endSec),
  effects: input.effects ?? [],
  zIndex: input.zIndex,
  fit: input.fit ?? "cover",
  ...(input.position
    ? {
        position: {
          token: input.position.token,
          anchor: input.position.anchor ?? "center",
          offsetX: input.position.offsetX ?? 0,
          offsetY: input.position.offsetY ?? 0,
        },
      }
    : {}),
  style: {
    objectFit: input.objectFit,
    objectPosition: input.objectPosition,
    filter: input.theme.media.filter,
    width: input.width,
    height: input.height,
    border: input.border,
    borderRadius: input.borderRadius,
    boxShadow: input.boxShadow,
    backgroundColor: input.backgroundColor,
  },
});

export const isLikelyVideoAsset = (assetId: string): boolean => {
  return /\.(mp4|mov|webm|mkv)$/i.test(assetId);
};
