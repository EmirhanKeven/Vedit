export type SceneTransitionType = "cut" | "crossfade" | "fade_through_black";

export type SceneTimingRequest = {
  sceneId: string;
  durationSec: number;
  gapBeforeSec?: number;
  gapAfterSec?: number;
  leadInSec?: number;
  trailOutSec?: number;
  transitionToNext?: {
    type: SceneTransitionType;
    durationSec?: number;
  };
};

export type ResolvedTransition = {
  type: SceneTransitionType;
  durationSec: number;
  startSec: number;
  endSec: number;
  fromSceneId: string;
  toSceneId?: string;
};

export type ResolvedScenePlacement = {
  sceneId: string;
  startSec: number;
  endSec: number;
  contentStartSec: number;
  contentEndSec: number;
  transitionIn?: ResolvedTransition;
  transitionOut?: ResolvedTransition;
};
