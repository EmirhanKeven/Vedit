import type { InputEffectV1 } from "@vedit/contracts";

import { createCompilerError } from "../errors.js";
import { motionPresetRegistry } from "./registry.js";
import type { ResolveMotionInput, ResolvedMotion } from "./types.js";

const absolute = (sec: number) => ({ type: "absolute" as const, sec });

export const resolveMotionPreset = (input: ResolveMotionInput): ResolvedMotion => {
  const definition = motionPresetRegistry[input.preset];
  if (!definition) {
    throw createCompilerError(
      "UNKNOWN_MOTION_PRESET",
      `Unknown motion preset "${input.preset}".`,
      `motion.${input.preset}`,
    );
  }

  const defaultDuration =
    input.preset === "fade_out"
      ? input.theme.motion.exitDurationSec
      : input.theme.motion.enterDurationSec;
  const endSec =
    input.endSec ??
    input.startSec + Math.max(0.1, defaultDuration * definition.durationMultiplier);

  if (!Number.isFinite(input.startSec) || !Number.isFinite(endSec) || endSec <= input.startSec) {
    throw createCompilerError(
      "INVALID_DURATION",
      `Motion "${input.id}" must have an end after its start.`,
      `motion.${input.id}`,
    );
  }

  const effects: InputEffectV1[] = [];
  const timed = {
    start: absolute(input.startSec),
    end: absolute(endSec),
  };
  const opacity = (from: number, to: number): InputEffectV1 => ({
    type: "opacity",
    ...timed,
    easing: input.theme.motion.easing,
    from,
    to,
  });
  const pan = (startX: number, endX: number, startY: number, endY: number): InputEffectV1 => ({
    type: "pan",
    ...timed,
    startX,
    endX,
    startY,
    endY,
  });
  const zoom = (from: number, to: number): InputEffectV1 => ({
    id: `${input.id}-zoom`,
    type: "zoom",
    ...timed,
    easing: input.theme.motion.easing,
    from,
    to,
  });

  switch (input.preset) {
    case "fade_in":
      effects.push(opacity(0, 1));
      break;
    case "fade_out":
      effects.push(opacity(1, 0));
      break;
    case "scale_fade_in":
      effects.push(opacity(0, 1), zoom(definition.scaleFrom ?? 0.94, definition.scaleTo ?? 1));
      break;
    case "slide_up":
      effects.push(opacity(0, 1), pan(0, 0, definition.distance ?? 8, 0));
      break;
    case "slide_down":
      effects.push(opacity(0, 1), pan(0, 0, -(definition.distance ?? 8), 0));
      break;
    case "slide_left":
      effects.push(opacity(0, 1), pan(definition.distance ?? 8, 0, 0, 0));
      break;
    case "slide_right":
      effects.push(opacity(0, 1), pan(-(definition.distance ?? 8), 0, 0, 0));
      break;
    case "cinematic_push_in":
    case "cinematic_pull_out":
      effects.push(zoom(definition.scaleFrom ?? 1, definition.scaleTo ?? 1));
      break;
    case "card_drop":
      effects.push(
        opacity(0, 1),
        pan(0, 0, -(definition.distance ?? 14), 0),
        zoom(definition.scaleFrom ?? 0.9, definition.scaleTo ?? 1),
      );
      break;
    case "soft_settle":
      effects.push(
        pan(0, 0, -(definition.distance ?? 3), 0),
        zoom(definition.scaleFrom ?? 1.025, definition.scaleTo ?? 1),
      );
      break;
    case "stat_reveal":
      effects.push(
        opacity(0, 1),
        pan(0, 0, definition.distance ?? 5, 0),
        zoom(definition.scaleFrom ?? 0.76, definition.scaleTo ?? 1),
      );
      break;
    case "quote_reveal":
      effects.push(opacity(0, 1), pan(0, 0, definition.distance ?? 4, 0));
      break;
    case "chapter_reveal":
      effects.push(
        opacity(0, 1),
        pan(0, 0, definition.distance ?? 5, 0),
        zoom(definition.scaleFrom ?? 0.96, definition.scaleTo ?? 1),
      );
      break;
    default: {
      const exhaustive: never = input.preset;
      throw new Error(`Unsupported motion preset: ${String(exhaustive)}`);
    }
  }

  return {
    preset: input.preset,
    startSec: input.startSec,
    endSec,
    effects,
  };
};

