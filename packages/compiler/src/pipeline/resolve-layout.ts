import {
  InputProjectV1Schema,
  type InputLayerV1,
  type InputProjectV1,
  type LayoutAnchorV1,
  type LayoutBoxV1,
  type LayoutPositionV1,
  type OutputTargetV1,
  type PositionV1,
} from "@vedit/contracts";

const isLayoutPosition = (position: PositionV1 | LayoutPositionV1): position is LayoutPositionV1 => {
  return "token" in position;
};

const createFallbackTarget = (project: InputProjectV1): OutputTargetV1 => {
  const { width, height } = project.resolution;
  const horizontalMargin = Math.round(width * 0.1);
  const verticalMargin = Math.round(height * 0.1);

  return {
    id: "project_resolution_fallback",
    width,
    height,
    fps: project.fps,
    format: width === height ? "square" : width > height ? "horizontal" : "vertical",
    aspectRatio: `${width}:${height}`,
    safeZones: {
      action: {
        x: Math.round(width * 0.05),
        y: Math.round(height * 0.05),
        width: Math.round(width * 0.9),
        height: Math.round(height * 0.9),
      },
      title: {
        x: horizontalMargin,
        y: verticalMargin,
        width: width - horizontalMargin * 2,
        height: Math.round(height * 0.2),
      },
      caption: {
        x: horizontalMargin,
        y: height - verticalMargin - Math.round(height * 0.2),
        width: width - horizontalMargin * 2,
        height: Math.round(height * 0.2),
      },
    },
  };
};

const getTokenBox = (target: OutputTargetV1, token: LayoutPositionV1["token"]): LayoutBoxV1 => {
  switch (token) {
    case "safe.title":
      return target.safeZones.title;
    case "safe.caption":
      return target.safeZones.caption;
    case "safe.action":
      return target.safeZones.action;
    case "upper.third":
      return {
        x: 0,
        y: 0,
        width: target.width,
        height: (target.height * 2) / 3,
      };
    case "lower.third":
      return {
        x: 0,
        y: target.height / 3,
        width: target.width,
        height: (target.height * 2) / 3,
      };
    case "stage.center":
    default:
      return {
        x: 0,
        y: 0,
        width: target.width,
        height: target.height,
      };
  }
};

const resolveAnchorPoint = (box: LayoutBoxV1, anchor: LayoutAnchorV1): PositionV1 => {
  const xCenter = box.x + box.width / 2;
  const yCenter = box.y + box.height / 2;
  const xRight = box.x + box.width;
  const yBottom = box.y + box.height;

  switch (anchor) {
    case "topLeft":
      return { x: box.x, y: box.y };
    case "topCenter":
      return { x: xCenter, y: box.y };
    case "topRight":
      return { x: xRight, y: box.y };
    case "centerLeft":
      return { x: box.x, y: yCenter };
    case "centerRight":
      return { x: xRight, y: yCenter };
    case "bottomLeft":
      return { x: box.x, y: yBottom };
    case "bottomCenter":
      return { x: xCenter, y: yBottom };
    case "bottomRight":
      return { x: xRight, y: yBottom };
    case "center":
    default:
      return { x: xCenter, y: yCenter };
  }
};

const resolveLayoutPosition = (
  position: PositionV1 | LayoutPositionV1,
  target: OutputTargetV1,
): PositionV1 => {
  if (!isLayoutPosition(position)) {
    return position;
  }

  const anchorPoint = resolveAnchorPoint(getTokenBox(target, position.token), position.anchor);

  return {
    x: anchorPoint.x + position.offsetX,
    y: anchorPoint.y + position.offsetY,
  };
};

const resolveLayerLayout = (layer: InputLayerV1, target: OutputTargetV1): InputLayerV1 => {
  if (layer.type === "text") {
    return {
      ...layer,
      position: resolveLayoutPosition(layer.position, target),
    };
  }

  if (layer.type === "image" && layer.position) {
    return {
      ...layer,
      position: resolveLayoutPosition(layer.position, target),
    };
  }

  return layer;
};

export const resolveLayoutTokens = (project: InputProjectV1): InputProjectV1 => {
  const target = project.target ?? createFallbackTarget(project);

  return InputProjectV1Schema.parse({
    ...project,
    layers: project.layers.map((layer) => resolveLayerLayout(layer, target)),
    scenes: project.scenes.map((scene) => ({
      ...scene,
      layers: scene.layers.map((layer) => resolveLayerLayout(layer, target)),
    })),
  });
};
