import {
  RenderProjectV1Schema,
  type RenderEffectV1,
  type RenderGroupLayerV1,
  type RenderLeafLayerV1,
  type RenderProjectV1,
} from "@vedit/contracts";

const boardChildPattern = /^((?:[A-Za-z0-9._-]+-)?ex-\d+)\.\1-item-\d+-(?:image|label)$/;
const scenePrefix = (id: string): string | undefined => boardChildPattern.exec(id)?.[1];
const isCameraEffect = (effect: RenderEffectV1): boolean =>
  (effect.type === "translate" || effect.type === "zoom") &&
  effect.id.includes("camera");

const createGroupEffects = (
  children: RenderLeafLayerV1[],
  width: number,
  height: number,
): RenderEffectV1[] => {
  const source = children.find((child) =>
    child.effects.some((effect) => effect.type === "zoom" && effect.id.includes("camera")),
  );
  if (!source || !("position" in source) || !source.position) return [];
  const zooms = source.effects.filter(
    (effect): effect is Extract<RenderEffectV1, { type: "zoom" }> =>
      effect.type === "zoom" && effect.id.includes("camera"),
  );
  const translations = source.effects.filter(
    (effect): effect is Extract<RenderEffectV1, { type: "translate" }> =>
      effect.type === "translate" && effect.id.includes("camera"),
  );
  if (!zooms[0] || !translations[0]) return [];

  const movingZoom = zooms[0];
  const movingTranslation = translations[0];
  const scale = Math.max(movingZoom.from, movingZoom.to);
  const boardX = source.position.x - width / 2;
  const boardY = source.position.y - height / 2;
  const childDeltaX = Math.abs(movingTranslation.toX) > Math.abs(movingTranslation.fromX)
    ? movingTranslation.toX : movingTranslation.fromX;
  const childDeltaY = Math.abs(movingTranslation.toY) > Math.abs(movingTranslation.fromY)
    ? movingTranslation.toY : movingTranslation.fromY;
  const focusX = ((scale - 1) * boardX - childDeltaX) / scale;
  const focusY = ((scale - 1) * boardY - childDeltaY) / scale;
  const finalX = -focusX * scale;
  const finalY = -focusY * scale;
  const returning = movingZoom.from > movingZoom.to;
  const translate = (id: string, start: RenderEffectV1["start"], end: RenderEffectV1["end"], fromX: number, toX: number, fromY: number, toY: number): RenderEffectV1 => ({
    id, type: "translate", start: start!, end: end!, easing: "easeInOut",
    fromX, toX, fromY, toY,
  });
  const effects: RenderEffectV1[] = [
    translate(`${source.id}-board-camera-translate`, movingTranslation.start, movingTranslation.end,
      returning ? finalX : 0, returning ? 0 : finalX,
      returning ? finalY : 0, returning ? 0 : finalY),
    { ...movingZoom, id: `${source.id}-board-camera-zoom` },
  ];
  if (zooms[1] && translations[1]) {
    effects.push(
      translate(`${source.id}-board-camera-hold-translate`, translations[1].start, translations[1].end,
        finalX, finalX, finalY, finalY),
      { ...zooms[1], id: `${source.id}-board-camera-hold-zoom` },
    );
  }
  const fade = source.effects.find((effect) =>
    effect.type === "opacity" && (returning ? effect.from === 0 : effect.to === 0),
  );
  if (fade?.start && fade.end) {
    effects.push({
      type: "opacity",
      start: fade.start,
      end: fade.end,
      easing: "easeOut",
      from: returning ? 0 : 1,
      to: returning ? 1 : 0,
    });
  }
  return effects;
};

export const groupExplainedOverviewLayers = (project: RenderProjectV1): RenderProjectV1 => {
  const buckets = new Map<string, RenderLeafLayerV1[]>();
  const retained = project.layers.filter((layer) => {
    if (layer.type === "group") return true;
    const prefix = scenePrefix(layer.id);
    if (!prefix) return true;
    const bucket = buckets.get(prefix) ?? [];
    bucket.push(layer);
    buckets.set(prefix, bucket);
    return false;
  });
  const groups: RenderGroupLayerV1[] = [...buckets.entries()].map(([prefix, children]) => {
    const cleaned = children.map((child) => ({
      ...child,
      effects: child.effects.filter((effect) => {
        if (isCameraEffect(effect)) return false;
        if (effect.type !== "opacity") return true;
        return !(effect.to === 0 || effect.from === 0);
      }),
    })) as RenderLeafLayerV1[];
    return {
      id: `${prefix}.${prefix}-overview-board-group`,
      name: `${prefix} / Overview Board Group`,
      type: "group",
      start: children[0]!.start,
      end: children[0]!.end,
      effects: createGroupEffects(children, project.resolution.width, project.resolution.height),
      zIndex: Math.min(...children.map((child) => child.zIndex)),
      style: {},
      clip: false,
      children: cleaned,
    };
  });
  return RenderProjectV1Schema.parse({ ...project, layers: [...retained, ...groups] });
};
