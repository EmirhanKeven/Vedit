import type {
  ExplainedFocusBadgeShapeV1,
  ExplainedItemV1,
  InputLayerV1,
  OutputTargetV1,
} from "@vedit/contracts";

import { imageLayer, opacity, textLayer } from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";

export const createExplainedFocusBadgePrimitive = (input: {
  id: string;
  item: ExplainedItemV1;
  shape: ExplainedFocusBadgeShapeV1;
  showProgress: boolean;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
}): InputLayerV1[] => {
  const isVertical = input.target.format === "vertical";
  const isCircular = input.shape === "circle";
  const thumbnailSize = isCircular
    ? isVertical
      ? 94
      : 80
    : isVertical
      ? 72
      : 60;
  const ringSize = thumbnailSize + (isCircular ? 10 : 6);
  const labelWidth = isCircular
    ? isVertical
      ? 150
      : 122
    : isVertical
      ? 140
      : 112;
  const accent = input.item.accentColor ?? input.theme.colors.accent;
  const action = input.target.safeZones.action;
  const centerX = action.x + labelWidth / 2;
  const centerY = action.y + ringSize / 2 + 6;
  const position = {
    token: "stage.center" as const,
    offsetX: centerX - input.target.width / 2,
    offsetY: centerY - input.target.height / 2,
  };
  const radius = isCircular ? "50%" : "8px";
  const enterEndSec = Math.min(input.endSec, input.startSec + 0.35);
  const enterEffects = [
    opacity(
      `${input.id}-enter`,
      input.startSec,
      enterEndSec,
      0,
      1,
    ),
  ];
  const progressSteps = 24;
  const progressDurationSec = Math.max(0.001, input.endSec - input.startSec);
  const progressLayers = input.showProgress
    ? Array.from({ length: progressSteps }, (_, index): InputLayerV1 => {
        const step = index + 1;
        const progress = (step / progressSteps) * 100;
        const stepStartSec =
          input.startSec + (index / progressSteps) * progressDurationSec;

        if (input.shape === "circle") {
          return textLayer({
            id: `${input.id}-progress-ring-step-${String(step).padStart(2, "0")}`,
            name: "Focus Badge Progress Ring",
            content: " ",
            startSec: stepStartSec,
            endSec: input.endSec,
            zIndex: input.zIndex,
            position,
            theme: input.theme,
            target: input.target,
            typographyRole: "label",
            width: `${ringSize}px`,
            height: `${ringSize}px`,
            padding: "0",
            background: `conic-gradient(${accent} 0 ${progress}%, ${input.theme.colors.border} ${progress}% 100%)`,
            borderRadius: "50%",
            boxShadow: "none",
            effects: [],
          });
        }

        return textLayer({
          id: `${input.id}-progress-bar-step-${String(step).padStart(2, "0")}`,
          name: "Focus Badge Progress Bar",
          content: " ",
          startSec: stepStartSec,
          endSec: input.endSec,
          zIndex: input.zIndex + 2,
          position: {
            ...position,
            offsetX:
              (position.offsetX ?? 0) -
              ringSize / 2 +
              (ringSize * progress) / 200,
            offsetY: (position.offsetY ?? 0) + ringSize / 2 + 5,
          },
          theme: input.theme,
          target: input.target,
          typographyRole: "label",
          width: `${Math.max(3, (ringSize * progress) / 100)}px`,
          height: "3px",
          padding: "0",
          backgroundColor: accent,
          borderRadius: "2px",
          boxShadow: "none",
          effects: [],
        });
      })
    : [];

  const labelWords = input.item.title.trim().split(/\s+/);
  let label = input.item.title;
  if (labelWords.length > 1) {
    let splitIndex = 1;
    let bestDifference = Number.POSITIVE_INFINITY;
    for (let index = 1; index < labelWords.length; index += 1) {
      const firstLength = labelWords.slice(0, index).join(" ").length;
      const secondLength = labelWords.slice(index).join(" ").length;
      const difference = Math.abs(firstLength - secondLength);
      if (difference < bestDifference) {
        splitIndex = index;
        bestDifference = difference;
      }
    }
    const compactLine = (line: string): string =>
      line.length <= 14 ? line : `${line.slice(0, 11).trimEnd()}...`;
    label = `${compactLine(labelWords.slice(0, splitIndex).join(" "))}\n${compactLine(labelWords.slice(splitIndex).join(" "))}`;
  }

  return [
    ...(input.showProgress
      ? input.shape === "circle"
        ? [
            textLayer({
              id: `${input.id}-progress-ring-track`,
              name: "Focus Badge Progress Track",
              content: " ",
              startSec: input.startSec,
              endSec: input.endSec,
              zIndex: input.zIndex,
              position,
              theme: input.theme,
              target: input.target,
              typographyRole: "label",
              width: `${ringSize}px`,
              height: `${ringSize}px`,
              padding: "0",
              backgroundColor: input.theme.colors.border,
              borderRadius: "50%",
              boxShadow: "none",
              effects: [],
            }),
          ]
        : [
            textLayer({
              id: `${input.id}-progress-bar-track`,
              name: "Focus Badge Progress Track",
              content: " ",
              startSec: input.startSec,
              endSec: input.endSec,
              zIndex: input.zIndex + 2,
              position: {
                ...position,
                offsetX: position.offsetX ?? 0,
                offsetY: (position.offsetY ?? 0) + ringSize / 2 + 5,
              },
              theme: input.theme,
              target: input.target,
              typographyRole: "label",
              width: `${ringSize}px`,
              height: "3px",
              padding: "0",
              backgroundColor: input.theme.colors.border,
              borderRadius: "2px",
              boxShadow: "none",
              effects: [],
            }),
          ]
      : []),
    ...progressLayers,
    imageLayer({
      id: `${input.id}-thumbnail`,
      name: "Focus Badge Thumbnail",
      assetId: input.item.focusAssetId ?? input.item.overviewAssetId,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position,
      theme: input.theme,
      target: input.target,
      objectFit: "cover",
      objectPosition:
        input.item.overviewCard?.objectPosition ?? "center center",
      width: `${thumbnailSize}px`,
      height: `${thumbnailSize}px`,
      borderRadius: radius,
      boxShadow: `0 3px 10px ${input.theme.colors.shadow}`,
      backgroundColor:
        input.item.overviewCard?.backgroundColor ??
        input.theme.colors.surfaceAlt,
      effects: enterEffects,
    }),
    textLayer({
      id: `${input.id}-label`,
      name: "Focus Badge Label",
      content: label,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 3,
      position: {
        ...position,
        offsetY:
          (position.offsetY ?? 0) + ringSize / 2 + (isVertical ? 34 : 29),
      },
      theme: input.theme,
      target: input.target,
      typographyRole: "label",
      fontSizeOverride: isVertical ? 16 : 13,
      color: input.theme.colors.textSecondary,
      width: `${labelWidth}px`,
      height: `${isVertical ? 48 : 40}px`,
      padding: "0",
      textAlign: "center",
      textShadow: "none",
      preserveTextLayout: true,
      effects: enterEffects,
    }),
  ];
};
