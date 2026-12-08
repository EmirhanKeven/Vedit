import type { InputEffectV1, InputLayerV1, OutputTargetV1 } from "@vedit/contracts";

import { textLayer, type AuthorLayoutPosition } from "../scene-presets/types.js";
import type { SceneTheme } from "../themes/index.js";

export const createCardPrimitive = (input: {
  id: string;
  name: string;
  startSec: number;
  endSec: number;
  zIndex: number;
  position: AuthorLayoutPosition;
  theme: SceneTheme;
  target: OutputTargetV1;
  width: string;
  height?: string;
  padding?: string;
  background?: string;
  effects?: InputEffectV1[];
  effectIntensity?: number;
  rotationDeg?: number;
}): InputLayerV1[] => [
  textLayer({
    id: `${input.id}-surface`,
    name: `${input.name} Surface`,
    content: " ",
    startSec: input.startSec,
    endSec: input.endSec,
    zIndex: input.zIndex,
    position: input.position,
    theme: input.theme,
    target: input.target,
    typographyRole: "label",
    fontSizeOverride: 1,
    width: input.width,
    ...(input.height ? { height: input.height } : {}),
    padding: input.padding ?? `${input.theme.cards.padding}px`,
    ...(input.background ? { background: input.background } : {}),
    backgroundColor: input.theme.colors.surface,
    border: `${input.theme.cards.borderWidth}px solid ${input.theme.colors.border}`,
    borderRadius: `${input.theme.cards.borderRadius}px`,
    boxShadow: `0 ${input.theme.cards.shadowOffsetY}px ${Math.round(input.theme.cards.shadowBlur * (input.effectIntensity ?? 1))}px ${input.theme.colors.shadow}`,
    ...(input.effects ? { effects: input.effects } : {}),
  }),
];
