import type {
  ExplainedFocusAnchorModeV1,
  ExplainedOverviewItemStyleV1,
  ExplainedOverviewCardOverrideV1,
} from "@vedit/contracts";

import type { OverviewBoardLayoutItem } from "../scene-primitives/index.js";
import type { SceneTheme } from "../themes/index.js";
import type { ExplainedStoryRegionLayout } from "./story-canvas-layout.js";
import type { ExplainedStoryCanvasLayout } from "./story-canvas-layout.js";

export type ExplainedFocusVisualGeometry = {
  sourceWidthPx: number;
  sourceHeightPx: number;
  focusWidthPx: number;
  focusHeightPx: number;
  borderRadius: string;
  border: string | undefined;
};

export const getExplainedFocusAnchorRegion = (
  layout: ExplainedStoryCanvasLayout,
  mode: ExplainedFocusAnchorModeV1,
): ExplainedStoryRegionLayout | undefined => {
  if (mode === "hidden") {
    return undefined;
  }
  return mode === "small_top_left" ? layout.anchor_corner : layout.anchor_left;
};

export const resolveExplainedFocusVisualGeometry = (input: {
  itemStyle: ExplainedOverviewItemStyleV1;
  anchorMode: Exclude<ExplainedFocusAnchorModeV1, "hidden">;
  itemLayout: OverviewBoardLayoutItem;
  focusRegion: ExplainedStoryRegionLayout;
  theme: SceneTheme;
  overviewCard?: ExplainedOverviewCardOverrideV1;
  accent: string;
}): ExplainedFocusVisualGeometry => {
  if (input.itemStyle === "circle_portrait_label") {
    const sizeRatio = input.anchorMode === "small_top_left" ? 0.86 : 0.43;
    const focusSize = Math.round(
      Math.min(
        input.focusRegion.widthPx * sizeRatio,
        input.focusRegion.heightPx * sizeRatio,
      ),
    );
    const borderWidth =
      input.overviewCard?.borderWidth ?? input.theme.cards.borderWidth + 4;

    return {
      sourceWidthPx: input.itemLayout.diameterPx,
      sourceHeightPx: input.itemLayout.diameterPx,
      focusWidthPx: focusSize,
      focusHeightPx: focusSize,
      borderRadius: "50%",
      border: `${borderWidth}px solid ${input.overviewCard?.borderColor ?? input.accent}`,
    };
  }

  const sourceWidthPx = Math.round(input.itemLayout.cardWidthPx * 0.88);
  const sourceHeightPx = Math.round(input.itemLayout.cardHeightPx * 0.68);
  const widthRatio = input.anchorMode === "small_top_left" ? 0.9 : 0.52;
  const heightRatio = input.anchorMode === "small_top_left" ? 0.9 : 0.55;
  const scale = Math.min(
    (input.focusRegion.widthPx * widthRatio) / sourceWidthPx,
    (input.focusRegion.heightPx * heightRatio) / sourceHeightPx,
  );

  return {
    sourceWidthPx,
    sourceHeightPx,
    focusWidthPx: Math.round(sourceWidthPx * scale),
    focusHeightPx: Math.round(sourceHeightPx * scale),
    borderRadius: `${Math.max(4, input.theme.cards.borderRadius - 2)}px`,
    border: undefined,
  };
};
