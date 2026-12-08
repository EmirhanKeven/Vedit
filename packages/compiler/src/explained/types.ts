import type {
  ExplainedItemV1,
  ExplainedOverviewItemStyleV1,
  ExplainedOverviewLayoutV1,
} from "@vedit/contracts";

export type ExplainedMacroSceneKind =
  | "explained_video_intro"
  | "explained_overview_board"
  | "explained_focus_transition"
  | "explained_item_focus"
  | "explained_return_to_overview"
  | "explained_slide_to_next"
  | "explained_final_overview";

export type ExplainedOverviewItemState =
  | "idle"
  | "selected"
  | "completed"
  | "upcoming";

export type ExplainedMacroScene = {
  kind: ExplainedMacroSceneKind;
  durationSec: number;
  itemIndex?: number;
  nextItemIndex?: number;
};

export type ExplainedBoardSpec = {
  items: ExplainedItemV1[];
  layout: ExplainedOverviewLayoutV1;
  itemStyle: ExplainedOverviewItemStyleV1;
  selectedIndex?: number;
  completedThroughIndex: number;
};

