export {
  buildExplainedMacroPlan,
  compileExplainedSequenceScenes,
  compileExplainedVideo,
  getExplainedSequenceDurationSec,
} from "./compile-explained-video.js";
export { compileExplainedItemBeats } from "./compile-item-beats.js";
export { resolveExplainedBeatTiming } from "./beat-timing.js";
export { createExplainedStoryCanvasLayout } from "./story-canvas-layout.js";
export {
  getExplainedFocusAnchorRegion,
  resolveExplainedFocusVisualGeometry,
} from "./visual-geometry.js";
export type {
  ExplainedBoardSpec,
  ExplainedMacroScene,
  ExplainedMacroSceneKind,
  ExplainedOverviewItemState,
} from "./types.js";
