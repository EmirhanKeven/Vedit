import type { InputLayerV1, OutputTargetV1 } from "@vedit/contracts";

import { opacity, textLayer, type AuthorLayoutPosition } from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";

export const createTextBlockPrimitive = (input: {
  id: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  position: AuthorLayoutPosition;
  theme: SceneTheme;
  target: OutputTargetV1;
  title?: string;
  subtitle?: string;
  body?: string;
  attribution?: string;
}): InputLayerV1[] => {
  const layers: InputLayerV1[] = [];
  let line = 0;

  if (input.title) {
    layers.push(
      textLayer({
        id: `${input.id}-title`,
        name: "Title",
        content: input.title,
        startSec: input.startSec,
        endSec: input.endSec,
        zIndex: input.zIndex,
        position: {
          ...input.position,
          offsetY: (input.position.offsetY ?? 0) + line * 72,
        },
        theme: input.theme,
        target: input.target,
        typographyRole: "title",
        effects: [opacity(`${input.id}-title-in`, input.startSec, input.startSec + input.theme.motion.enterDurationSec, 0, 1)],
      }),
    );
    line += 1;
  }

  if (input.subtitle ?? input.body ?? input.attribution) {
    layers.push(
      textLayer({
        id: `${input.id}-body`,
        name: "Body",
        content: [input.subtitle, input.body, input.attribution].filter(Boolean).join("\n"),
        startSec: input.startSec + input.theme.motion.staggerSec,
        endSec: input.endSec,
        zIndex: input.zIndex + 1,
        position: {
          ...input.position,
          offsetY: (input.position.offsetY ?? 0) + line * 84,
        },
        theme: input.theme,
        target: input.target,
        typographyRole: "body",
        color: input.theme.colors.textSecondary,
        effects: [
          opacity(
            `${input.id}-body-in`,
            input.startSec + input.theme.motion.staggerSec,
            input.startSec + input.theme.motion.staggerSec + input.theme.motion.enterDurationSec,
            0,
            1,
          ),
        ],
      }),
    );
  }

  return layers;
};
