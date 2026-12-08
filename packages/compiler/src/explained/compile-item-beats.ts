import type {
  ExplainedComparisonBridgeModeV1,
  ExplainedFocusDisplayModeV1,
  ExplainedFocusAnchorModeV1,
  ExplainedItemBeatV1,
  ExplainedItemV1,
  ExplainedStoryRegionV1,
  InputEffectV1,
  InputLayerV1,
  OutputTargetV1,
} from "@vedit/contracts";

import {
  imageLayer,
  opacity,
  textLayer,
  zoom,
  type AuthorLayoutPosition,
} from "../scene-presets/types.js";
import {
  createArrowConnectorPrimitive,
  createBeforeAfterConnectorPrimitive,
  createImageLabelStripPrimitive,
} from "../scene-primitives/index.js";
import type { SceneTheme } from "../themes/index.js";
import {
  resolveExplainedBeatTiming,
  type ResolvedExplainedBeat,
} from "./beat-timing.js";
import {
  createExplainedStoryCanvasLayout,
  type ExplainedStoryCanvasLayout,
  type ExplainedStoryRegionLayout,
} from "./story-canvas-layout.js";

const getDefaultRegion = (
  beat: ExplainedItemBeatV1,
): ExplainedStoryRegionV1 => {
  if (beat.type === "subtitle_line") {
    return "subtitle_lane";
  }
  if (beat.type === "takeaway") {
    return "canvas_bottom";
  }
  if (beat.type === "subject_reveal") {
    return "canvas_center";
  }
  return "canvas_right";
};

const getBeatRegion = (
  beat: ExplainedItemBeatV1,
  layout: ExplainedStoryCanvasLayout,
): ExplainedStoryRegionLayout => layout[beat.region ?? getDefaultRegion(beat)];

const getBeatEffects = (
  timing: ResolvedExplainedBeat,
): InputEffectV1[] => {
  const effects: InputEffectV1[] = [];
  if (timing.enterEndSec > timing.startSec) {
    effects.push(
      opacity(
        `${timing.beat.id}-enter`,
        timing.startSec,
        timing.enterEndSec,
        0,
        1,
      ),
    );
  }
  if (
    timing.beat.lifetime === "temporary" &&
    timing.endSec > timing.holdEndSec
  ) {
    effects.push(
      opacity(
        `${timing.beat.id}-exit`,
        timing.holdEndSec,
        timing.endSec,
        1,
        0,
      ),
    );
  }
  return effects;
};

const offsetPosition = (
  position: AuthorLayoutPosition,
  offsetX: number,
  offsetY: number,
): AuthorLayoutPosition => ({
  ...position,
  offsetX: (position.offsetX ?? 0) + offsetX,
  offsetY: (position.offsetY ?? 0) + offsetY,
});

const createVisualLabel = (input: {
  id: string;
  label: string | undefined;
  region: ExplainedStoryRegionLayout;
  timing: ResolvedExplainedBeat;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
  offsetX?: number;
  offsetY?: number;
  widthPx?: number;
}): InputLayerV1[] => {
  if (!input.label) {
    return [];
  }
  return createImageLabelStripPrimitive({
    id: input.id,
    label: input.label,
    position: offsetPosition(
      input.region.position,
      input.offsetX ?? 0,
      input.offsetY ?? input.region.heightPx * 0.38,
    ),
    widthPx: input.widthPx ?? input.region.widthPx,
    startSec: input.timing.startSec,
    endSec: input.timing.endSec,
    zIndex: input.zIndex,
    theme: input.theme,
    target: input.target,
    effects: getBeatEffects(input.timing),
  });
};

const createSingleVisualBeat = (input: {
  id: string;
  assetId: string;
  label?: string;
  timing: ResolvedExplainedBeat;
  region: ExplainedStoryRegionLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
  compact?: boolean;
  fillRegion?: boolean;
}): InputLayerV1[] => {
  const widthPx = Math.round(
    input.region.widthPx *
      (input.fillRegion ? 0.92 : input.compact ? 0.58 : 0.72),
  );
  const heightPx = Math.round(
    input.region.heightPx *
      (input.fillRegion ? 0.74 : input.compact ? 0.58 : 0.72),
  );
  return [
    imageLayer({
      id: `${input.id}-image`,
      name: "Supporting Visual",
      assetId: input.assetId,
      startSec: input.timing.startSec,
      endSec: input.timing.endSec,
      zIndex: input.zIndex,
      position: input.region.position,
      theme: input.theme,
      target: input.target,
      objectFit: "contain",
      width: `${widthPx}px`,
      height: `${heightPx}px`,
      borderRadius: `${input.theme.cards.borderRadius}px`,
      boxShadow: `0 ${input.theme.cards.shadowOffsetY}px ${Math.round(
        input.theme.cards.shadowBlur *
          (input.theme.behavior?.shadowScale ?? 1),
      )}px ${input.theme.colors.shadow}`,
      effects: [
        ...getBeatEffects(input.timing),
        ...(input.timing.enterEndSec > input.timing.startSec
          ? [
              zoom(
                `${input.id}-scale-in`,
                input.timing.startSec,
                input.timing.enterEndSec,
                0.96,
                1,
              ),
            ]
          : []),
      ],
    }),
    ...createVisualLabel({
      id: `${input.id}-label`,
      label: input.label,
      region: input.region,
      timing: input.timing,
      theme: input.theme,
      target: input.target,
      zIndex: input.zIndex + 1,
      offsetY: heightPx / 2 + 36,
      widthPx,
    }),
  ];
};

const createTripletBeat = (input: {
  timing: ResolvedExplainedBeat;
  region: ExplainedStoryRegionLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
}): InputLayerV1[] => {
  if (input.timing.beat.type !== "image_triplet") {
    return [];
  }
  const gapPx = Math.round(input.region.widthPx * 0.04);
  const itemWidthPx = Math.round((input.region.widthPx - gapPx * 2) / 3);
  const itemHeightPx = Math.round(input.region.heightPx * 0.62);

  return input.timing.beat.items.flatMap((item, index) => {
    const offsetX =
      (index - 1) * (itemWidthPx + gapPx);
    const itemRegion: ExplainedStoryRegionLayout = {
      position: offsetPosition(input.region.position, offsetX, -18),
      widthPx: itemWidthPx,
      heightPx: itemHeightPx,
    };
    return createSingleVisualBeat({
      id: `${input.timing.beat.id}-${index + 1}`,
      assetId: item.assetId,
      ...(item.label ? { label: item.label } : {}),
      timing: input.timing,
      region: itemRegion,
      theme: input.theme,
      target: input.target,
      zIndex: input.zIndex + index * 2,
      fillRegion: true,
    });
  });
};

const createComparisonBeat = (input: {
  timing: ResolvedExplainedBeat;
  region: ExplainedStoryRegionLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
  comparisonBridgeMode: ExplainedComparisonBridgeModeV1;
}): InputLayerV1[] => {
  if (input.timing.beat.type !== "comparison_pair") {
    return [];
  }
  const widthPx = Math.round(input.region.widthPx * 0.42);
  const heightPx = Math.round(input.region.heightPx * 0.68);
  const offsetX = input.region.widthPx * 0.25;
  const leftRegion = {
    position: offsetPosition(input.region.position, -offsetX, -12),
    widthPx,
    heightPx,
  };
  const rightRegion = {
    position: offsetPosition(input.region.position, offsetX, -12),
    widthPx,
    heightPx,
  };

  return [
    ...createSingleVisualBeat({
      id: `${input.timing.beat.id}-left`,
      assetId: input.timing.beat.left.assetId,
      ...(input.timing.beat.left.label
        ? { label: input.timing.beat.left.label }
        : {}),
      timing: input.timing,
      region: leftRegion,
      theme: input.theme,
      target: input.target,
      zIndex: input.zIndex,
    }),
    ...createSingleVisualBeat({
      id: `${input.timing.beat.id}-right`,
      assetId: input.timing.beat.right.assetId,
      ...(input.timing.beat.right.label
        ? { label: input.timing.beat.right.label }
        : {}),
      timing: input.timing,
      region: rightRegion,
      theme: input.theme,
      target: input.target,
      zIndex: input.zIndex + 2,
    }),
    ...createBeforeAfterConnectorPrimitive({
      id: `${input.timing.beat.id}-relationship`,
      mode:
        input.timing.beat.bridgeMode ?? input.comparisonBridgeMode,
      ...(input.timing.beat.versusLabel
        ? { label: input.timing.beat.versusLabel }
        : {}),
      position: input.region.position,
      startSec: input.timing.startSec,
      endSec: input.timing.endSec,
      zIndex: input.zIndex + 5,
      theme: input.theme,
      target: input.target,
      effects: getBeatEffects(input.timing),
    }),
  ];
};

const createTextBeat = (input: {
  timing: ResolvedExplainedBeat;
  region: ExplainedStoryRegionLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
}): InputLayerV1[] => {
  const beat = input.timing.beat;
  if (
    beat.type !== "support_caption" &&
    beat.type !== "takeaway" &&
    beat.type !== "subtitle_line"
  ) {
    return [];
  }
  const isSubtitle = beat.type === "subtitle_line";
  const isTakeaway = beat.type === "takeaway";

  return [
    textLayer({
      id: `${beat.id}-text`,
      name: isSubtitle
        ? "Subtitle Line"
        : isTakeaway
          ? "Item Takeaway"
          : "Supporting Caption",
      content: beat.text,
      startSec: input.timing.startSec,
      endSec: input.timing.endSec,
      zIndex: input.zIndex,
      position: input.region.position,
      theme: input.theme,
      target: input.target,
      typographyRole: isSubtitle ? "subtitle" : isTakeaway ? "title" : "body",
      fontSizeOverride: isSubtitle
        ? input.target.format === "vertical"
          ? 34
          : 28
        : isTakeaway
          ? input.target.format === "vertical"
            ? 48
            : 38
          : input.target.format === "vertical"
            ? 34
            : 30,
      color: isTakeaway
        ? input.theme.colors.accent
        : input.theme.colors.textPrimary,
      width: `${input.region.widthPx}px`,
      height: `${input.region.heightPx}px`,
      padding: isSubtitle ? "14px 24px" : "12px 18px",
      textAlign: "center",
      ...(isSubtitle
        ? {
            backgroundColor: input.theme.colors.surface,
            border: `1px solid ${input.theme.colors.border}`,
            borderRadius: "6px",
            boxShadow: `0 4px 12px ${input.theme.colors.shadow}`,
          }
        : isTakeaway
          ? {}
          : {}),
      effects: getBeatEffects(input.timing),
    }),
  ];
};

const createConceptLinkBeat = (input: {
  timing: ResolvedExplainedBeat;
  layout: ExplainedStoryCanvasLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
}): InputLayerV1[] => {
  if (input.timing.beat.type !== "concept_link") {
    return [];
  }
  return createArrowConnectorPrimitive({
    id: `${input.timing.beat.id}-link`,
    from: input.layout[input.timing.beat.fromRegion].position,
    to: input.layout[input.timing.beat.toRegion].position,
    ...(input.timing.beat.label
      ? { label: input.timing.beat.label }
      : {}),
    startSec: input.timing.startSec,
    endSec: input.timing.endSec,
    zIndex: input.zIndex,
    theme: input.theme,
    target: input.target,
    effects: getBeatEffects(input.timing),
  });
};

const compileBeat = (input: {
  timing: ResolvedExplainedBeat;
  layout: ExplainedStoryCanvasLayout;
  theme: SceneTheme;
  target: OutputTargetV1;
  zIndex: number;
  comparisonBridgeMode: ExplainedComparisonBridgeModeV1;
}): InputLayerV1[] => {
  const beat = input.timing.beat;
  const region = getBeatRegion(beat, input.layout);
  if (beat.type === "subject_reveal" || beat.type === "mini_example") {
    return createSingleVisualBeat({
      id: beat.id,
      assetId: beat.assetId,
      ...(beat.label ? { label: beat.label } : {}),
      timing: input.timing,
      region,
      theme: input.theme,
      target: input.target,
      zIndex: input.zIndex,
      compact: beat.type === "mini_example",
    });
  }
  if (beat.type === "image_triplet") {
    return createTripletBeat({ ...input, region });
  }
  if (beat.type === "comparison_pair") {
    return createComparisonBeat({ ...input, region });
  }
  if (beat.type === "concept_link") {
    return createConceptLinkBeat(input);
  }
  return createTextBeat({ ...input, region });
};

export const compileExplainedItemBeats = (input: {
  item: ExplainedItemV1;
  durationSec: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  anchorMode?: ExplainedFocusAnchorModeV1;
  focusDisplayMode: ExplainedFocusDisplayModeV1;
  comparisonBridgeMode: ExplainedComparisonBridgeModeV1;
}): InputLayerV1[] => {
  const layout = createExplainedStoryCanvasLayout(input.target, {
    badgeOverlay: input.focusDisplayMode === "badge_top_left",
  });
  if (
    input.focusDisplayMode === "badge_top_left" ||
    input.anchorMode === "small_top_left"
  ) {
    layout.anchor_left = layout.anchor_corner;
  }
  const timing = resolveExplainedBeatTiming({
    item: input.item,
    durationSec: input.durationSec,
  });

  return timing.flatMap((resolvedBeat, index) =>
    compileBeat({
      timing: resolvedBeat,
      layout,
      theme: input.theme,
      target: input.target,
      zIndex: 20 + index * 10,
      comparisonBridgeMode: input.comparisonBridgeMode,
    }),
  );
};
