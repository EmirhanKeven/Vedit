import type { ImpactTextScriptSceneV1, InputLayerV1, InputSceneV1 } from "@vedit/contracts";

import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers } from "../../scene-primitives/index.js";
import { textLayer, zoom, type CompileScenePresetInput } from "../types.js";

export const compileImpactText = ({
  scene,
  placement,
  theme,
  target,
}: CompileScenePresetInput<ImpactTextScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const enterDurationSec = Math.min(theme.motion.enterDurationSec * 1.15, durationSec * 0.35);
  const exitDurationSec = Math.min(theme.motion.exitDurationSec, durationSec * 0.22);
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "impact",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: theme.colors.background,
      vignette: true,
    }),
  ];

  if (scene.backgroundPulse) {
    layers.push(
      textLayer({
        id: "pulse",
        name: "Background Pulse",
        content: " ",
        startSec: 0,
        endSec: durationSec,
        zIndex: -5,
        position: { token: "stage.center" },
        theme,
        target,
        typographyRole: "label",
        width: "100%",
        height: "100%",
        padding: "0",
        background: `radial-gradient(circle at center, ${theme.colors.accent} 0%, transparent 62%)`,
        effects: [zoom("impact-pulse", 0, durationSec, 0.72, 1.15)],
      }),
    );
  }

  const effects = [
    ...resolveMotionPreset({
      id: "impact-enter",
      preset: "scale_fade_in",
      startSec: 0,
      endSec: Math.max(0.1, enterDurationSec),
      theme,
    }).effects,
  ];
  if (durationSec > exitDurationSec + enterDurationSec + 0.15) {
    effects.push(
      ...resolveMotionPreset({
        id: "impact-exit",
        preset: "fade_out",
        startSec: durationSec - exitDurationSec,
        endSec: durationSec,
        theme,
      }).effects,
    );
  }

  layers.push(
    textLayer({
      id: "impact",
      name: "Impact Text",
      content: scene.text,
      startSec: 0,
      endSec: durationSec,
      zIndex: 10,
      position: { token: "stage.center" },
      theme,
      target,
      typographyRole: "display",
      ...(scene.accentPhrase ? { accentPhrase: scene.accentPhrase } : {}),
      accentColor: theme.colors.accent,
      effects,
    }),
  );

  return {
    id: scene.id,
    title: scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
