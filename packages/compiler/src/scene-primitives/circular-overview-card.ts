import type {
  ExplainedItemV1,
  InputLayerV1,
  OutputTargetV1,
} from "@vedit/contracts";

import {
  imageLayer,
  opacity,
  textLayer,
  type AuthorLayoutPosition,
} from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";
import type { ExplainedOverviewItemState } from "../explained/types.js";

const getStateOpacity = (state: ExplainedOverviewItemState): number => {
  if (state === "completed") {
    return 0.66;
  }
  if (state === "upcoming") {
    return 0.82;
  }
  return 1;
};

export const createCircularOverviewCardPrimitive = (input: {
  id: string;
  item: ExplainedItemV1;
  state: ExplainedOverviewItemState;
  position: AuthorLayoutPosition;
  diameterPx: number;
  labelWidthPx: number;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  animateSelection?: boolean;
}): InputLayerV1[] => {
  const accent = input.item.accentColor ?? input.theme.colors.accent;
  const borderColor =
    input.item.overviewCard?.borderColor ??
    (input.state === "completed"
        ? input.theme.colors.textSecondary
        : input.theme.colors.border);
  const borderWidth =
    input.item.overviewCard?.borderWidth ??
    input.theme.cards.borderWidth + 1;
  const stateOpacity = getStateOpacity(input.state);
  const commonEffects = [
    opacity(
      `${input.id}-state-opacity`,
      input.startSec,
      input.endSec,
      stateOpacity,
      stateOpacity,
    ),
  ];
  // Selection is expressed by the compiler camera, never by locally scaling a
  // card. This keeps the overview board geometrically stable during zooms.
  const imageEffects = commonEffects;
  const diameter = `${input.diameterPx}px`;
  const background =
    input.item.overviewCard?.backgroundColor ?? input.theme.colors.surfaceAlt;
  const cardShadow = `0 ${input.theme.cards.shadowOffsetY}px ${Math.round(
    input.theme.cards.shadowBlur *
      (input.theme.behavior?.shadowScale ?? 1),
  )}px ${input.theme.colors.shadow}`;

  return [
    imageLayer({
      id: `${input.id}-image`,
      name: "Item Image",
      assetId: input.item.overviewAssetId,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position: input.position,
      theme: input.theme,
      target: input.target,
      objectFit: "cover",
      objectPosition: input.item.overviewCard?.objectPosition ?? "center center",
      width: diameter,
      height: diameter,
      border: `${borderWidth}px solid ${borderColor}`,
      borderRadius: "50%",
      boxShadow: cardShadow,
      backgroundColor: background,
      effects: imageEffects,
    }),
    textLayer({
      id: `${input.id}-label`,
      name: "Item Label",
      content: `${input.item.number !== undefined ? `${input.item.number}. ` : ""}${input.item.title}`,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 2,
      position: {
        ...input.position,
        offsetY:
          (input.position.offsetY ?? 0) +
          input.diameterPx / 2 +
          (input.target.format === "vertical" ? 48 : 44),
      },
      theme: input.theme,
      target: input.target,
      typographyRole: input.theme.roles.label,
      fontSizeOverride: Math.max(
        input.target.format === "vertical" ? 26 : 24,
        Math.min(38, Math.round(input.diameterPx * 0.15)),
      ),
      color:
        input.state === "selected"
          ? accent
          : input.state === "completed" || input.state === "upcoming"
            ? input.theme.colors.textSecondary
            : input.theme.colors.textPrimary,
      width: `${input.labelWidthPx}px`,
      height: input.target.format === "vertical" ? "118px" : "96px",
      padding: "0 4px",
      textShadow: `0 2px 8px ${input.theme.colors.shadow}`,
      effects: commonEffects,
    }),
  ];
};
