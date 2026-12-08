import type {
  ExplainedComparisonBridgeModeV1,
  InputEffectV1,
  InputLayerV1,
  OutputTargetV1,
} from "@vedit/contracts";

import {
  textLayer,
  type AuthorLayoutPosition,
} from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";

type ConnectorInput = {
  id: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  from: AuthorLayoutPosition;
  to: AuthorLayoutPosition;
  theme: SceneTheme;
  target: OutputTargetV1;
  color?: string;
  label?: string;
  effects: InputEffectV1[];
};

const coordinates = (position: AuthorLayoutPosition) => ({
  x: position.offsetX ?? 0,
  y: position.offsetY ?? 0,
});

const surfaceLayer = (input: {
  id: string;
  name: string;
  position: AuthorLayoutPosition;
  width: string;
  height: string;
  backgroundColor: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  effects: InputEffectV1[];
}): InputLayerV1 =>
  textLayer({
    id: input.id,
    name: input.name,
    content: " ",
    startSec: input.startSec,
    endSec: input.endSec,
    zIndex: input.zIndex,
    position: input.position,
    theme: input.theme,
    target: input.target,
    typographyRole: "label",
    width: input.width,
    height: input.height,
    padding: "0",
    backgroundColor: input.backgroundColor,
    borderRadius: "999px",
    effects: input.effects,
  });

const staticRotation = (
  id: string,
  startSec: number,
  endSec: number,
  angle: number,
): InputEffectV1 => ({
  id,
  type: "pivotRotate",
  start: { type: "absolute", sec: startSec },
  end: { type: "absolute", sec: endSec },
  easing: "linear",
  fromAngle: angle,
  toAngle: angle,
  origin: "center center",
});

export const createArrowConnectorPrimitive = (
  input: ConnectorInput,
): InputLayerV1[] => {
  const from = coordinates(input.from);
  const to = coordinates(input.to);
  const deltaX = to.x - from.x;
  const deltaY = to.y - from.y;
  const horizontal = Math.abs(deltaX) >= Math.abs(deltaY);
  const color = input.color ?? input.theme.colors.accent;
  const midpoint = {
    token: "stage.center" as const,
    offsetX: (from.x + to.x) / 2,
    offsetY: (from.y + to.y) / 2,
  };
  const line = surfaceLayer({
    id: `${input.id}-line`,
    name: "Arrow Connector Line",
    position: midpoint,
    width: horizontal ? `${Math.max(54, Math.abs(deltaX) * 0.7)}px` : "4px",
    height: horizontal ? "4px" : `${Math.max(54, Math.abs(deltaY) * 0.7)}px`,
    backgroundColor: color,
    startSec: input.startSec,
    endSec: input.endSec,
    zIndex: input.zIndex,
    theme: input.theme,
    target: input.target,
    effects: input.effects,
  });
  const arrow = horizontal
    ? deltaX >= 0
      ? ">"
      : "<"
    : deltaY >= 0
      ? "v"
      : "^";
  const arrowPosition = {
    token: "stage.center" as const,
    offsetX: horizontal ? to.x - Math.sign(deltaX || 1) * 24 : midpoint.offsetX,
    offsetY: horizontal ? midpoint.offsetY : to.y - Math.sign(deltaY || 1) * 24,
  };

  return [
    line,
    textLayer({
      id: `${input.id}-arrow`,
      name: "Arrow Connector Head",
      content: arrow,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position: arrowPosition,
      theme: input.theme,
      target: input.target,
      typographyRole: "label",
      fontSizeOverride: 24,
      color,
      width: "42px",
      height: "42px",
      padding: "0",
      effects: input.effects,
    }),
    ...(input.label
      ? [
          textLayer({
            id: `${input.id}-label`,
            name: "Connector Label",
            content: input.label,
            startSec: input.startSec,
            endSec: input.endSec,
            zIndex: input.zIndex + 2,
            position: {
              ...midpoint,
              offsetY: (midpoint.offsetY ?? 0) + (horizontal ? -28 : 0),
              offsetX: (midpoint.offsetX ?? 0) + (horizontal ? 0 : 44),
            },
            theme: input.theme,
            target: input.target,
            typographyRole: "label",
            fontSizeOverride: input.target.format === "vertical" ? 22 : 18,
            color: input.theme.colors.textSecondary,
            width: horizontal ? "210px" : "180px",
            height: "48px",
            padding: "0 6px",
            effects: input.effects,
          }),
        ]
      : []),
  ];
};

export const createCalloutLinePrimitive = (
  input: ConnectorInput,
): InputLayerV1[] =>
  createArrowConnectorPrimitive({
    ...input,
    ...(input.label ? { label: input.label } : {}),
  }).map((layer) => ({
    ...layer,
    name: layer.name.replace("Arrow Connector", "Callout"),
  }));

export const createBeforeAfterConnectorPrimitive = (input: {
  id: string;
  mode: ExplainedComparisonBridgeModeV1;
  label?: string;
  position: AuthorLayoutPosition;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  effects: InputEffectV1[];
}): InputLayerV1[] => {
  if (input.mode === "none") {
    return [];
  }

  const color = input.theme.colors.accent;
  if (input.mode === "arrow") {
    const lineWidth = input.target.format === "vertical" ? 104 : 132;
    const headOffset = lineWidth / 2 - 7;
    const headEffects = (angle: number): InputEffectV1[] => [
      ...input.effects,
      staticRotation(`${input.id}-arrow-head-${angle}`, input.startSec, input.endSec, angle),
    ];
    return [
      surfaceLayer({
        id: `${input.id}-arrow-line`,
        name: "Comparison Vector Arrow Shaft",
        position: input.position,
        width: `${lineWidth}px`,
        height: "4px",
        backgroundColor: color,
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: input.zIndex,
        theme: input.theme,
        target: input.target,
        effects: input.effects,
      }),
      surfaceLayer({
        id: `${input.id}-arrow-head-upper`,
        name: "Comparison Vector Arrow Head",
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: input.zIndex + 1,
        position: {
          ...input.position,
          offsetX: (input.position.offsetX ?? 0) + headOffset,
          offsetY: (input.position.offsetY ?? 0) - 7,
        },
        theme: input.theme,
        target: input.target,
        width: "22px",
        height: "4px",
        backgroundColor: color,
        effects: headEffects(38),
      }),
      surfaceLayer({
        id: `${input.id}-arrow-head-lower`,
        name: "Comparison Vector Arrow Head",
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: input.zIndex + 1,
        position: {
          ...input.position,
          offsetX: (input.position.offsetX ?? 0) + headOffset,
          offsetY: (input.position.offsetY ?? 0) + 7,
        },
        theme: input.theme,
        target: input.target,
        width: "22px",
        height: "4px",
        backgroundColor: color,
        effects: headEffects(-38),
      }),
    ];
  }

  return [
    surfaceLayer({
      id: `${input.id}-bridge`,
      name: "Comparison Bridge",
      position: input.position,
      width: input.target.format === "vertical" ? "150px" : "190px",
      height: "3px",
      backgroundColor: color,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex,
      theme: input.theme,
      target: input.target,
      effects: input.effects,
    }),
    textLayer({
      id: `${input.id}-badge`,
      name: "Before After Badge",
      content: input.label ?? "BEFORE  >  AFTER",
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position: input.position,
      theme: input.theme,
      target: input.target,
      typographyRole: "label",
      fontSizeOverride: input.target.format === "vertical" ? 21 : 17,
      color,
      width: input.target.format === "vertical" ? "184px" : "224px",
      height: "32px",
      padding: "0",
      effects: input.effects,
    }),
  ];
};

export const createImageLabelStripPrimitive = (input: {
  id: string;
  label: string;
  position: AuthorLayoutPosition;
  widthPx: number;
  startSec: number;
  endSec: number;
  zIndex: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  effects: InputEffectV1[];
}): InputLayerV1[] => [
  textLayer({
    id: input.id,
    name: "Image Label Strip",
    content: input.label,
    startSec: input.startSec,
    endSec: input.endSec,
    zIndex: input.zIndex,
    position: input.position,
    theme: input.theme,
    target: input.target,
    typographyRole: "label",
    fontSizeOverride: input.target.format === "vertical" ? 22 : 18,
    color: input.theme.colors.textSecondary,
    width: `${input.widthPx}px`,
    height: "34px",
    padding: "0",
    effects: input.effects,
  }),
];
