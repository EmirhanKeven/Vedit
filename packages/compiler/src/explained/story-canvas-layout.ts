import type {
  ExplainedStoryRegionV1,
  OutputTargetV1,
} from "@vedit/contracts";

import type { AuthorLayoutPosition } from "../scene-presets/types.js";

export type ExplainedStoryRegionLayout = {
  position: AuthorLayoutPosition;
  widthPx: number;
  heightPx: number;
};

export type ExplainedStoryCanvasLayout = Record<
  ExplainedStoryRegionV1,
  ExplainedStoryRegionLayout
>;

const region = (
  offsetX: number,
  offsetY: number,
  widthPx: number,
  heightPx: number,
): ExplainedStoryRegionLayout => ({
  position: {
    token: "stage.center",
    offsetX,
    offsetY,
  },
  widthPx: Math.round(widthPx),
  heightPx: Math.round(heightPx),
});

export const createExplainedStoryCanvasLayout = (
  target: OutputTargetV1,
  options: { badgeOverlay?: boolean } = {},
): ExplainedStoryCanvasLayout => {
  const width = target.width;
  const height = target.height;

  if (target.format === "vertical") {
    if (options.badgeOverlay) {
      return {
        anchor_left: region(-width * 0.34, -height * 0.31, width * 0.24, width * 0.3),
        anchor_center: region(0, -height * 0.04, width * 0.72, height * 0.38),
        anchor_corner: region(-width * 0.34, -height * 0.31, width * 0.24, width * 0.3),
        canvas_center: region(0, height * 0.12, width * 0.84, height * 0.32),
        canvas_right: region(0, height * 0.14, width * 0.76, height * 0.3),
        canvas_top: region(0, -height * 0.29, width * 0.72, height * 0.15),
        canvas_bottom: region(0, height * 0.29, width * 0.82, height * 0.18),
        subtitle_lane: {
          position: { token: "safe.caption" },
          widthPx: Math.round(target.safeZones.caption.width * 0.94),
          heightPx: Math.round(target.safeZones.caption.height * 0.5),
        },
      };
    }

    return {
      anchor_left: region(0, -height * 0.2, width * 0.6, height * 0.3),
      anchor_center: region(0, -height * 0.06, width * 0.72, height * 0.4),
      anchor_corner: region(-width * 0.31, -height * 0.29, width * 0.25, width * 0.25),
      canvas_center: region(0, height * 0.14, width * 0.82, height * 0.32),
      canvas_right: region(0, height * 0.15, width * 0.82, height * 0.3),
      canvas_top: region(0, -height * 0.32, width * 0.82, height * 0.14),
      canvas_bottom: region(0, height * 0.28, width * 0.82, height * 0.18),
      subtitle_lane: {
        position: { token: "safe.caption" },
        widthPx: Math.round(target.safeZones.caption.width * 0.94),
        heightPx: Math.round(target.safeZones.caption.height * 0.5),
      },
    };
  }

  if (options.badgeOverlay) {
    return {
      anchor_left: region(-width * 0.4, -height * 0.3, width * 0.16, height * 0.24),
      anchor_center: region(0, 0, width * 0.42, height * 0.62),
      anchor_corner: region(-width * 0.4, -height * 0.3, width * 0.16, height * 0.24),
      canvas_center: region(0, height * 0.05, width * 0.64, height * 0.56),
      canvas_right: region(0, height * 0.05, width * 0.58, height * 0.56),
      canvas_top: region(0, -height * 0.29, width * 0.72, height * 0.16),
      canvas_bottom: region(0, height * 0.28, width * 0.62, height * 0.18),
      subtitle_lane: {
        position: { token: "safe.caption", offsetY: height * 0.035 },
        widthPx: Math.round(target.safeZones.caption.width * 0.88),
        heightPx: Math.round(target.safeZones.caption.height * 0.52),
      },
    };
  }

  return {
    anchor_left: region(-width * 0.27, height * 0.02, width * 0.34, height * 0.62),
    anchor_center: region(0, 0, width * 0.42, height * 0.65),
    anchor_corner: region(-width * 0.38, -height * 0.28, width * 0.18, height * 0.24),
    canvas_center: region(width * 0.17, height * 0.03, width * 0.56, height * 0.56),
    canvas_right: region(width * 0.25, height * 0.04, width * 0.43, height * 0.58),
    canvas_top: region(width * 0.19, -height * 0.29, width * 0.5, height * 0.16),
    canvas_bottom: region(width * 0.18, height * 0.27, width * 0.52, height * 0.18),
    subtitle_lane: {
      position: { token: "safe.caption", offsetY: height * 0.035 },
      widthPx: Math.round(target.safeZones.caption.width * 0.88),
      heightPx: Math.round(target.safeZones.caption.height * 0.52),
    },
  };
};
