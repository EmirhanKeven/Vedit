import type { CSSProperties } from "react";
import {
  Easing,
  interpolate,
  random,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import type {
  EasingV1 as LayerEasing,
  EffectV1,
  LayerV1,
  TextLayerV1,
} from "@vedit/contracts";

type FlashOverlay = {
  id: string;
  style: CSSProperties;
};

export type LayerEffectsResult = {
  style: CSSProperties;
  overlays: FlashOverlay[];
  textContent?: string;
};

const getAbsoluteSec = (
  timing: LayerV1["start"] | LayerV1["end"] | EffectV1["start"] | EffectV1["end"],
  fallbackSec: number,
  context: string,
): number => {
  if (!timing) {
    return fallbackSec;
  }

  if (timing.type !== "absolute") {
    throw new Error(`${context} must be resolved to absolute time before effects are composed.`);
  }

  return timing.sec;
};

const getEasingFunction = (easing: LayerEasing) => {
  switch (easing) {
    case "easeIn":
      return Easing.in(Easing.ease);
    case "easeOut":
      return Easing.out(Easing.ease);
    case "easeInOut":
      return Easing.inOut(Easing.ease);
    case "linear":
    default:
      return Easing.linear;
  }
};

const getEffectLabel = (effect: EffectV1): string => {
  return "id" in effect ? effect.id : effect.type;
};

const getEffectEasing = (effect: EffectV1) => {
  return "easing" in effect && effect.easing ? getEasingFunction(effect.easing) : Easing.linear;
};

const getLayerFrameRange = (layer: LayerV1, fps: number) => {
  const layerStartSec = getAbsoluteSec(layer.start, 0, `Layer "${layer.id}" start`);
  const layerEndSec = getAbsoluteSec(layer.end, layerStartSec, `Layer "${layer.id}" end`);

  return {
    layerStartSec,
    layerEndSec,
    layerStartFrame: Math.ceil(layerStartSec * fps),
    layerEndFrame: Math.ceil(layerEndSec * fps),
  };
};

const getEffectFrameRange = (effect: EffectV1, layer: LayerV1, fps: number) => {
  const { layerStartSec, layerEndSec } = getLayerFrameRange(layer, fps);
  const effectLabel = getEffectLabel(effect);
  const startSec = getAbsoluteSec(effect.start, layerStartSec, `Effect "${effectLabel}" start`);
  const endSec = getAbsoluteSec(effect.end, layerEndSec, `Effect "${effectLabel}" end`);

  return {
    startSec,
    endSec,
    // A frame belongs to an effect only when its presentation timestamp is
    // inside [start, end). Using ceil for both boundaries prevents adjacent
    // effects at fractional-frame times from overlapping for one frame.
    startFrame: Math.ceil(startSec * fps),
    endFrame: Math.ceil(endSec * fps),
    durationInFrames: Math.max(1, Math.ceil((endSec - startSec) * fps)),
  };
};

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

const getTypewriterText = (
  layer: TextLayerV1,
  absoluteFrame: number,
  fps: number,
): string | undefined => {
  const typewriterEffects = layer.effects.filter((effect) => effect.type === "typewriter");
  if (typewriterEffects.length === 0) {
    return undefined;
  }

  let visibleCharacters = layer.content.length;

  for (const effect of typewriterEffects) {
    const { startFrame, endFrame } = getEffectFrameRange(effect, layer, fps);

    if (absoluteFrame < startFrame) {
      visibleCharacters = Math.min(visibleCharacters, 0);
      continue;
    }

    if (absoluteFrame >= endFrame) {
      continue;
    }

    const elapsedFrames = Math.max(0, absoluteFrame - startFrame);
    const charactersPerFrame = effect.speed / fps;
    const revealedCharacters = Math.floor(elapsedFrames * charactersPerFrame);
    visibleCharacters = Math.min(visibleCharacters, Math.max(0, revealedCharacters));
  }

  return layer.content.slice(0, visibleCharacters);
};

export const useLayerEffects = (
  layer: LayerV1,
  sequenceStartFrame: number,
): LayerEffectsResult => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const absoluteFrame = frame + sequenceStartFrame;
  const transformParts: string[] = [];
  const filterParts: string[] = [];
  const overlays: FlashOverlay[] = [];
  let transformOrigin = "center center";
  let opacity = 1;

  for (const effect of layer.effects) {
    const { startFrame, endFrame, durationInFrames } = getEffectFrameRange(effect, layer, fps);

    // Effects are half-open so adjacent enter/settle/hold segments never
    // compound on the same boundary frame.
    if (absoluteFrame < startFrame || absoluteFrame >= endFrame) {
      continue;
    }

    const localFrame = absoluteFrame - startFrame;
    const easing = getEffectEasing(effect);

    switch (effect.type) {
      case "opacity": {
        opacity = interpolate(localFrame, [0, durationInFrames], [effect.from, effect.to], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        break;
      }
      case "pan": {
        const currentX = interpolate(localFrame, [0, durationInFrames], [effect.startX, effect.endX], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const currentY = interpolate(
          localFrame,
          [0, durationInFrames],
          [effect.startY ?? 0, effect.endY ?? effect.startY ?? 0],
          {
            easing,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );

        transformParts.push(`translate(${currentX}%, ${currentY}%)`);
        break;
      }
      case "translate": {
        const x = interpolate(localFrame, [0, durationInFrames], [effect.fromX, effect.toX], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const y = interpolate(localFrame, [0, durationInFrames], [effect.fromY, effect.toY], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        transformParts.push(`translate(${x}px, ${y}px)`);
        break;
      }
      case "zoom": {
        const scale = interpolate(localFrame, [0, durationInFrames], [effect.from, effect.to], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        transformParts.push(`scale(${scale})`);
        break;
      }
      case "shake": {
        const seededFrame = Math.floor(localFrame * effect.frequency);
        const x = (random(`${effect.id}-x-${seededFrame}`) * 2 - 1) * effect.amount;
        const y = (random(`${effect.id}-y-${seededFrame}`) * 2 - 1) * effect.amount;
        transformParts.push(`translate(${x}px, ${y}px)`);
        break;
      }
      case "blur": {
        const blurAmount = interpolate(
          localFrame,
          [0, durationInFrames],
          [effect.startAmount, effect.endAmount],
          {
            easing,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        );
        filterParts.push(`blur(${blurAmount}px)`);
        break;
      }
      case "flash": {
        const flashProgress = spring({
          fps,
          frame: localFrame,
          durationInFrames,
          from: 0,
          to: 1,
          config: {
            damping: 200,
            mass: 0.4,
            stiffness: 180,
          },
        });
        const overlayOpacity = clamp01((1 - flashProgress) * effect.intensity);

        overlays.push({
          id: effect.id,
          style: {
            position: "absolute",
            inset: 0,
            backgroundColor: effect.color,
            opacity: overlayOpacity,
            mixBlendMode: "screen",
            pointerEvents: "none",
          },
        });
        break;
      }
      case "pivotRotate": {
        const angle = interpolate(localFrame, [0, durationInFrames], [effect.fromAngle, effect.toAngle], {
          easing,
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        transformOrigin = effect.origin;
        transformParts.push(`rotate(${angle}deg)`);
        break;
      }
      case "colorSwap": {
        filterParts.push(effect.filter);
        break;
      }
      case "typewriter": {
        opacity = Math.min(opacity, 1);
        break;
      }
      default: {
        const exhaustiveCheck: never = effect;
        throw new Error(`Unsupported effect type encountered: ${String(exhaustiveCheck)}`);
      }
    }
  }

  const textContent = layer.type === "text" ? getTypewriterText(layer, absoluteFrame, fps) : undefined;

  return {
    style: {
      transform: transformParts.length > 0 ? transformParts.join(" ") : undefined,
      filter: filterParts.length > 0 ? filterParts.join(" ") : undefined,
      opacity,
      transformOrigin,
    },
    overlays,
    ...(textContent !== undefined ? { textContent } : {}),
  };
};
