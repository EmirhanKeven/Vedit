import {
  InputProjectV1Schema,
  getOutputTargetPresetV1,
  type ExplainedItemV1,
  type ExplainedVideoV1,
  type InputEffectV1,
  type InputLayerV1,
  type InputProjectV1,
  type InputSceneV1,
  type OutputTargetV1,
} from "@vedit/contracts";

import {
  imageLayer,
  opacity,
  pan,
  textLayer,
  translate,
  zoom,
} from "../scene-presets/types.js";
import {
  createBackdropLayers,
  createCircularOverviewCardPrimitive,
  createExplainedFocusBadgePrimitive,
  createOverviewBoardLayout,
} from "../scene-primitives/index.js";
import { resolveSceneTheme, type SceneTheme } from "../themes/index.js";
import type {
  ExplainedBoardSpec,
  ExplainedMacroScene,
  ExplainedOverviewItemState,
} from "./types.js";
import { compileExplainedItemBeats } from "./compile-item-beats.js";
import { createExplainedStoryCanvasLayout } from "./story-canvas-layout.js";
import {
  getExplainedFocusAnchorRegion,
  resolveExplainedFocusVisualGeometry,
} from "./visual-geometry.js";

const absolute = (sec: number) => ({ type: "absolute" as const, sec });

const selectTarget = (
  project: InputProjectV1,
  explained: ExplainedVideoV1,
): OutputTargetV1 => {
  if (explained.targetId) {
    return (
      project.targets.find((target) => target.id === explained.targetId) ??
      getOutputTargetPresetV1(explained.targetId)
    );
  }
  if (project.target) {
    return project.target;
  }
  if (project.selectedTargetId) {
    return (
      project.targets.find(
        (target) => target.id === project.selectedTargetId,
      ) ?? getOutputTargetPresetV1(project.selectedTargetId)
    );
  }
  if (project.targets.length === 1 && project.targets[0]) {
    return project.targets[0];
  }

  return {
    id: "explained-project-default",
    width: project.resolution.width,
    height: project.resolution.height,
    fps: project.fps,
    format:
      project.resolution.height > project.resolution.width
        ? "vertical"
        : "horizontal",
    aspectRatio: `${project.resolution.width}:${project.resolution.height}`,
    safeZones: {
      action: {
        x: project.resolution.width * 0.05,
        y: project.resolution.height * 0.05,
        width: project.resolution.width * 0.9,
        height: project.resolution.height * 0.9,
      },
      title: {
        x: project.resolution.width * 0.1,
        y: project.resolution.height * 0.1,
        width: project.resolution.width * 0.8,
        height: project.resolution.height * 0.2,
      },
      caption: {
        x: project.resolution.width * 0.1,
        y: project.resolution.height * 0.7,
        width: project.resolution.width * 0.8,
        height: project.resolution.height * 0.2,
      },
    },
  };
};

const getExistingEndSec = (project: InputProjectV1): number => {
  const layerEnd = project.layers.reduce(
    (maximum, layer) =>
      layer.end.type === "absolute"
        ? Math.max(maximum, layer.end.sec)
        : maximum,
    0,
  );
  let sceneCursor = 0;
  for (const scene of project.scenes) {
    const start =
      scene.start?.type === "absolute" ? scene.start.sec : sceneCursor;
    const duration =
      scene.durationSec ??
      (scene.end?.type === "absolute" ? scene.end.sec - start : 0);
    sceneCursor = Math.max(sceneCursor, start + Math.max(0, duration));
  }
  return Math.max(layerEnd, sceneCursor);
};

export const buildExplainedMacroPlan = (
  explained: ExplainedVideoV1,
): ExplainedMacroScene[] => {
  const plan: ExplainedMacroScene[] = [
    {
      kind: "explained_video_intro",
      durationSec: explained.durations.introSec,
    },
    {
      kind: "explained_overview_board",
      durationSec: explained.durations.overviewSec,
    },
  ];

  explained.items.forEach((_item, itemIndex) => {
    plan.push(
      {
        kind: "explained_focus_transition",
        durationSec:
          explained.durations.focusTransitionSec +
          explained.cameraArrivalHoldSec +
          0.16,
        itemIndex,
      },
      {
        kind: "explained_item_focus",
        durationSec: explained.durations.itemFocusSec,
        itemIndex,
      },
    );

    if (explained.returnToOverviewBetweenItems) {
      plan.push({
        kind: "explained_return_to_overview",
        durationSec: explained.durations.returnSec,
        itemIndex,
      });
    }

    if (itemIndex < explained.items.length - 1) {
      plan.push({
        kind: "explained_slide_to_next",
        durationSec: explained.durations.slideSec,
        itemIndex,
        nextItemIndex: itemIndex + 1,
      });
    }
  });

  plan.push({
    kind: "explained_final_overview",
    durationSec: explained.durations.finalOverviewSec,
  });
  return plan;
};

const getItemState = (
  index: number,
  selectedIndex: number | undefined,
  completedThroughIndex: number,
): ExplainedOverviewItemState => {
  if (selectedIndex === index) {
    return "selected";
  }
  if (index <= completedThroughIndex) {
    return "completed";
  }
  if (selectedIndex === undefined && completedThroughIndex < 0) {
    return "idle";
  }
  return "upcoming";
};

const getOverviewVisualShape = (
  explained: ExplainedVideoV1,
): "circle" | "square" =>
  explained.overviewVisualShape ??
  (explained.overviewItemStyle === "circle_portrait_label"
    ? "circle"
    : "square");

const createBasicOverviewCard = (input: {
  id: string;
  item: ExplainedItemV1;
  state: ExplainedOverviewItemState;
  startSec: number;
  endSec: number;
  zIndex: number;
  position: ReturnType<typeof createOverviewBoardLayout>[number]["position"];
  widthPx: number;
  heightPx: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  animateSelection?: boolean;
}): InputLayerV1[] => {
  const accent = input.item.accentColor ?? input.theme.colors.accent;
  const stateOpacity =
    input.state === "completed" ? 0.66 : input.state === "upcoming" ? 0.82 : 1;
  const stableEffects = [
    opacity(
      `${input.id}-state`,
      input.startSec,
      input.endSec,
      stateOpacity,
      stateOpacity,
    ),
  ];
  const borderColor =
    input.item.overviewCard?.borderColor ??
    input.theme.colors.border;
  const visualSizePx = Math.round(
    Math.min(input.widthPx * 0.82, input.heightPx * 0.72),
  );
  const labelOffsetY = visualSizePx / 2 + 40;

  return [
    imageLayer({
      id: `${input.id}-image`,
      name: "Item Image",
      assetId: input.item.overviewAssetId,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 1,
      position: input.position,
      theme: input.theme,
      target: input.target,
      objectFit: "cover",
      objectPosition: input.item.overviewCard?.objectPosition ?? "center center",
      width: `${visualSizePx}px`,
      height: `${visualSizePx}px`,
      border: `1px solid ${borderColor}`,
      borderRadius: `${Math.max(4, input.theme.cards.borderRadius - 2)}px`,
      backgroundColor: input.theme.colors.surfaceAlt,
      effects: stableEffects,
    }),
    textLayer({
      id: `${input.id}-label`,
      name: "Item Label",
      content: `${input.item.number !== undefined ? `${input.item.number}. ` : ""}${input.item.title}`,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: input.zIndex + 2,
      position: {
        ...input.position,
        offsetY: (input.position.offsetY ?? 0) + labelOffsetY,
      },
      theme: input.theme,
      target: input.target,
      typographyRole: input.theme.roles.label,
      color:
        input.state === "selected"
          ? accent
          : input.state === "completed" || input.state === "upcoming"
            ? input.theme.colors.textSecondary
            : input.theme.colors.textPrimary,
      width: `${Math.round(input.widthPx * 0.9)}px`,
      height: "70px",
      padding: "0 6px",
      effects: stableEffects,
    }),
  ];
};

const createBoardLayers = (input: {
  id: string;
  explained: ExplainedVideoV1;
  board: ExplainedBoardSpec;
  startSec: number;
  endSec: number;
  theme: SceneTheme;
  target: OutputTargetV1;
  navigation?: "focus" | "return" | "next";
  itemIndex?: number;
}): InputLayerV1[] => {
  const layout = createOverviewBoardLayout({
    itemCount: input.board.items.length,
    layout: input.board.layout,
    target: input.target,
  });
  const navigationMotionStartSec =
    input.startSec +
    Math.min(0.3, (input.endSec - input.startSec) * 0.28);
  const focusMotionStartSec = navigationMotionStartSec;
  const selectedLayout =
    input.itemIndex !== undefined ? layout[input.itemIndex] : undefined;
  const selectedOffsetX = selectedLayout?.position.offsetX ?? 0;
  const selectedOffsetY = selectedLayout?.position.offsetY ?? 0;
  const cameraScale = input.target.format === "vertical" ? 1.35 : 1.55;
  const focusMotionEndSec = Math.min(
    input.endSec,
    input.startSec + input.explained.durations.focusTransitionSec,
  );
  const arrivalHoldEndSec = Math.min(
    input.endSec,
    focusMotionEndSec + input.explained.cameraArrivalHoldSec,
  );
  const focusFadeStartSec = arrivalHoldEndSec;
  const createOverviewCameraEffects = (cameraInput: {
    id: string;
    offsetX: number;
    offsetY: number;
    stateOpacity: number;
  }): InputEffectV1[] => {
    if (input.navigation !== "focus" && input.navigation !== "return") {
      return [];
    }

    // Every overview element uses the same scale timeline and focal point.
    // The per-layer pan is only the translation required to transform that
    // layer around the shared camera focal point.
    const deltaX =
      (cameraScale - 1) * cameraInput.offsetX - cameraScale * selectedOffsetX;
    const deltaY =
      (cameraScale - 1) * cameraInput.offsetY - cameraScale * selectedOffsetY;
    if (input.navigation === "focus") {
      return [
        translate(`${cameraInput.id}-camera-translate`, focusMotionStartSec, focusMotionEndSec, 0, deltaX, 0, deltaY),
        zoom(`${cameraInput.id}-camera-focus`, focusMotionStartSec, focusMotionEndSec, 1, cameraScale),
        translate(`${cameraInput.id}-camera-translate-hold`, focusMotionEndSec, input.endSec, deltaX, deltaX, deltaY, deltaY),
        zoom(`${cameraInput.id}-camera-arrival-hold`, focusMotionEndSec, input.endSec, cameraScale, cameraScale),
        opacity(`${cameraInput.id}-camera-focus-fade`, focusFadeStartSec, input.endSec, cameraInput.stateOpacity, 0),
      ];
    }

    return [
      translate(`${cameraInput.id}-camera-translate-return`, input.startSec, input.endSec, deltaX, 0, deltaY, 0),
      zoom(`${cameraInput.id}-camera-return`, input.startSec, input.endSec, cameraScale, 1),
      opacity(`${cameraInput.id}-camera-return-fade`, input.startSec, input.endSec, 0, cameraInput.stateOpacity),
    ];
  };
  const headingEffects = [
    input.navigation === "focus"
      ? input.explained.overviewTitleDuringZoom === "fade_before_zoom"
        ? opacity(`${input.id}-heading-out`, input.startSec, focusMotionStartSec, 1, 0)
        : opacity(
            `${input.id}-heading-out`,
            input.explained.overviewTitleDuringZoom === "fade_before_focus"
              ? Math.max(
                  input.startSec,
                  focusMotionEndSec -
                    Math.min(
                      0.28,
                      input.explained.durations.focusTransitionSec * 0.3,
                    ),
                )
              : focusFadeStartSec,
            input.explained.overviewTitleDuringZoom === "fade_before_focus"
              ? focusMotionEndSec
              : input.endSec,
            1,
            0,
          )
      : input.navigation === "return"
        ? opacity(`${input.id}-heading-return`, input.startSec, input.endSec, 1, 1)
        : opacity(`${input.id}-heading-visible`, input.startSec, input.endSec, 1, 1),
    ...(input.navigation === "focus" &&
    input.explained.overviewTitleDuringZoom === "fade_before_focus" &&
    input.endSec > focusMotionEndSec
      ? [
          opacity(
            `${input.id}-heading-hidden`,
            focusMotionEndSec,
            input.endSec,
            0,
            0,
          ),
        ]
      : []),
    ...(input.explained.overviewTitleDuringZoom === "board"
      ? createOverviewCameraEffects({
          id: `${input.id}-heading`, offsetX: 0,
          offsetY: input.target.format === "vertical" ? -input.target.height * 0.02 : -input.target.height * 0.015,
          stateOpacity: 1,
        })
      : []),
  ];
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: `${input.id}-base`,
      startSec: input.startSec,
      endSec: input.endSec,
      theme: input.theme,
      target: input.target,
      vignette: input.theme.behavior?.mode !== "explained",
      zIndex: 0,
    }),
    textLayer({
      id: `${input.id}-heading`,
      name: "Video Heading",
      content: input.explained.title,
      startSec: input.startSec,
      endSec: input.endSec,
      zIndex: 2,
      position: {
        token: "safe.title",
        offsetY:
          input.target.format === "vertical"
            ? input.target.height * 0.012
            : input.target.height * 0.02,
      },
      theme: input.theme,
      target: input.target,
      typographyRole: "title",
      fontSizeOverride: input.target.format === "vertical" ? 58 : 50,
      width: "82%",
      height: input.target.format === "vertical" ? "180px" : "110px",
      effects: headingEffects,
    }),
  ];

  for (const itemLayout of layout) {
    const item = input.board.items[itemLayout.index];
    if (!item) {
      continue;
    }
    const state = getItemState(
      itemLayout.index,
      input.board.selectedIndex,
      input.board.completedThroughIndex,
    );
    const itemId = `${input.id}-item-${itemLayout.index + 1}`;
    const overviewShape = getOverviewVisualShape(input.explained);
    const cardLayers =
      overviewShape === "circle"
        ? createCircularOverviewCardPrimitive({
            id: itemId,
            item,
            state,
            position: itemLayout.position,
            diameterPx: itemLayout.diameterPx,
            labelWidthPx: itemLayout.labelWidthPx,
            startSec: input.startSec,
            endSec: input.endSec,
            zIndex: 10 + itemLayout.index * 4,
            theme: input.theme,
            target: input.target,
            animateSelection:
              input.navigation === undefined || input.navigation === "next",
          })
        : createBasicOverviewCard({
            id: itemId,
            item,
            state,
            startSec: input.startSec,
            endSec: input.endSec,
            zIndex: 10 + itemLayout.index * 4,
            position: itemLayout.position,
            widthPx: itemLayout.cardWidthPx,
            heightPx: itemLayout.cardHeightPx,
            theme: input.theme,
            target: input.target,
            animateSelection:
              input.navigation === undefined || input.navigation === "next",
          });

    const isCurrent = itemLayout.index === input.itemIndex;
    const anchorMode = input.explained.focusAnchorMode;
    const badgeMode =
      input.explained.focusDisplayMode === "badge_top_left";
    const focusRegion = getExplainedFocusAnchorRegion(
      createExplainedStoryCanvasLayout(input.target),
      anchorMode,
    );
    const geometry =
      focusRegion && anchorMode !== "hidden"
        ? resolveExplainedFocusVisualGeometry({
            itemStyle:
              overviewShape === "circle"
                ? "circle_portrait_label"
                : "basic_card",
            anchorMode,
            itemLayout,
            focusRegion,
            theme: input.theme,
            ...(item.overviewCard ? { overviewCard: item.overviewCard } : {}),
            accent: item.accentColor ?? input.theme.colors.accent,
          })
        : undefined;
    const focusOffsetX = focusRegion?.position.offsetX ?? 0;
    const focusOffsetY = focusRegion?.position.offsetY ?? 0;
    const movementX =
      ((focusOffsetX - (itemLayout.position.offsetX ?? 0)) /
        (geometry?.sourceWidthPx ?? 1)) *
      100;
    const movementY =
      ((focusOffsetY - (itemLayout.position.offsetY ?? 0)) /
        (geometry?.sourceHeightPx ?? 1)) *
      100;
    const focusScale = geometry
      ? geometry.focusWidthPx / geometry.sourceWidthPx
      : 1;
    layers.push(
      ...cardLayers.map((layer) => {
        if (!input.navigation) {
          return layer;
        }

        if (
          badgeMode &&
          (input.navigation === "focus" || input.navigation === "return")
        ) {
          const layerPosition =
            "position" in layer ? layer.position : undefined;
          const layerOffsetX =
            layerPosition && "offsetX" in layerPosition
              ? layerPosition.offsetX
              : itemLayout.position.offsetX ?? 0;
          const layerOffsetY =
            layerPosition && "offsetY" in layerPosition
              ? layerPosition.offsetY
              : itemLayout.position.offsetY ?? 0;
          const stateOpacity =
            state === "completed" ? 0.66 : state === "upcoming" ? 0.82 : 1;
          return {
            ...layer,
            effects: [
              ...layer.effects,
              ...createOverviewCameraEffects({
                id: layer.id,
                offsetX: layerOffsetX,
                offsetY: layerOffsetY,
                stateOpacity,
              }),
            ],
          };
        }

        if (input.navigation === "focus") {
          if (isCurrent && layer.id.endsWith("-image")) {
            if (badgeMode) {
              return {
                ...layer,
                effects: [
                  ...layer.effects,
                  zoom(
                    `${layer.id}-focus-selected-zoom`,
                    focusMotionStartSec,
                    input.endSec,
                    1,
                    1.18,
                  ),
                  opacity(
                    `${layer.id}-focus-selected-fade`,
                    focusMotionStartSec,
                    input.endSec,
                    1,
                    0,
                  ),
                ],
              };
            }
            if (!geometry) {
              return {
                ...layer,
                effects: [
                  ...layer.effects,
                  opacity(
                    `${layer.id}-focus-hide`,
                    focusMotionStartSec,
                    input.endSec,
                    1,
                    0,
                  ),
                ],
              };
            }
            return {
              ...layer,
              effects: [
                ...layer.effects,
                pan(
                  focusMotionStartSec,
                  input.endSec,
                  0,
                  movementX,
                  0,
                  movementY,
                ),
                zoom(
                  `${layer.id}-focus-scale`,
                  focusMotionStartSec,
                  input.endSec,
                  1,
                  focusScale,
                ),
              ],
            };
          }
          if (
            isCurrent &&
            layer.id.endsWith("-surface")
          ) {
            return {
              ...layer,
              effects: [
                ...layer.effects,
                opacity(
                  `${layer.id}-ghost-suppression`,
                  input.startSec,
                  input.endSec,
                  0,
                  0,
                ),
              ],
            };
          }
          if (isCurrent && layer.id.endsWith("-label")) {
            return {
              ...layer,
              effects: [
                ...layer.effects,
                opacity(
                  `${layer.id}-focus-label-fade`,
                  focusMotionStartSec,
                  input.endSec,
                  1,
                  0,
                ),
              ],
            };
          }
          return {
            ...layer,
            effects: [
              ...layer.effects,
              opacity(
                `${layer.id}-focus-fade`,
                focusMotionStartSec,
                input.endSec,
                1,
                0,
              ),
            ],
          };
        }

        if (input.navigation === "return") {
          if (isCurrent && layer.id.endsWith("-image")) {
            if (badgeMode) {
              return {
                ...layer,
                effects: [
                  ...layer.effects,
                  zoom(
                    `${layer.id}-return-selected-zoom`,
                    input.startSec,
                    input.endSec,
                    1.18,
                    1,
                  ),
                  opacity(
                    `${layer.id}-return-selected-fade`,
                    input.startSec,
                    input.endSec,
                    0,
                    state === "completed" ? 0.66 : 1,
                  ),
                ],
              };
            }
            if (!geometry) {
              return {
                ...layer,
                effects: [
                  ...layer.effects,
                  opacity(
                    `${layer.id}-return-show`,
                    input.startSec,
                    input.endSec,
                    0,
                    state === "completed" ? 0.66 : 1,
                  ),
                ],
              };
            }
            return {
              ...layer,
              effects: [
                ...layer.effects,
                pan(
                  input.startSec,
                  input.endSec,
                  movementX,
                  0,
                  movementY,
                  0,
                ),
                zoom(
                  `${layer.id}-return-scale`,
                  input.startSec,
                  input.endSec,
                  focusScale,
                  1,
                ),
              ],
            };
          }
          return {
            ...layer,
            effects: [
              ...layer.effects,
              opacity(
                `${layer.id}-return-fade`,
                input.startSec,
                input.endSec,
                0,
                state === "completed" ? 0.66 : 0.82,
              ),
            ],
          };
        }

        return layer;
      }),
    );
  }

  return layers;
};

const createIntroScene = (
  id: string,
  explained: ExplainedVideoV1,
  durationSec: number,
  theme: SceneTheme,
  target: OutputTargetV1,
): InputSceneV1 => ({
  id,
  kind: "intro",
  durationSec,
  layers: [
    ...createBackdropLayers({
      id: `${id}-base`,
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      vignette: theme.behavior?.mode !== "explained",
      zIndex: 0,
    }),
    textLayer({
      id: `${id}-title`,
      name: "Video Title",
      content: explained.title,
      startSec: 0.2,
      endSec: durationSec,
      zIndex: 4,
      position: { token: "stage.center", offsetY: explained.subtitle ? -48 : 0 },
      theme,
      target,
      typographyRole: "display",
      width: "82%",
      effects: [
        opacity(`${id}-title-in`, 0.2, Math.min(durationSec, 0.9), 0, 1),
        zoom(`${id}-title-scale`, 0.2, Math.min(durationSec, 1.1), 0.94, 1),
      ],
    }),
    ...(explained.subtitle
      ? [
          textLayer({
            id: `${id}-subtitle`,
            name: "Video Subtitle",
            content: explained.subtitle,
            startSec: 0.65,
            endSec: durationSec,
            zIndex: 5,
            position: {
              token: "stage.center" as const,
              offsetY: target.format === "vertical" ? 120 : 94,
            },
            theme,
            target,
            typographyRole: "subtitle",
            color: theme.colors.textSecondary,
            width: "72%",
            effects: [
              opacity(
                `${id}-subtitle-in`,
                0.65,
                Math.min(durationSec, 1.25),
                0,
                1,
              ),
            ],
          }),
        ]
      : []),
  ],
});

const createFocusScene = (
  id: string,
  item: ExplainedItemV1,
  itemIndex: number,
  itemCount: number,
  durationSec: number,
  theme: SceneTheme,
  target: OutputTargetV1,
  itemStyle: ExplainedVideoV1["overviewItemStyle"],
  anchorMode: ExplainedVideoV1["focusAnchorMode"],
  focusDisplayMode: ExplainedVideoV1["focusDisplayMode"],
  focusBadgeShape: ExplainedVideoV1["focusBadgeShape"],
  focusBadgeProgress: boolean,
  comparisonBridgeMode: ExplainedVideoV1["comparisonBridgeMode"],
  itemLayout: ReturnType<typeof createOverviewBoardLayout>[number],
): InputSceneV1 => {
  const isExplainedMode = theme.behavior?.mode === "explained";
  const layout = createExplainedStoryCanvasLayout(target, {
    badgeOverlay: focusDisplayMode === "badge_top_left",
  });
  const anchorRegion =
    focusDisplayMode === "inline_anchor"
      ? getExplainedFocusAnchorRegion(layout, anchorMode)
      : undefined;
  const titleRegion = layout.canvas_top;
  const accent = item.accentColor ?? theme.colors.accent;
  const geometry =
    anchorRegion && anchorMode !== "hidden"
      ? resolveExplainedFocusVisualGeometry({
          itemStyle,
          anchorMode,
          itemLayout,
          focusRegion: anchorRegion,
          theme,
          ...(item.overviewCard ? { overviewCard: item.overviewCard } : {}),
          accent,
        })
      : undefined;
  const titleLeft =
    (titleRegion.position.offsetX ?? 0) - titleRegion.widthPx / 2;
  const progressWidthPx = target.format === "vertical" ? 104 : 88;
  const progressHeightPx = target.format === "vertical" ? 36 : 30;
  const progressLeftPx = target.safeZones.action.x + 12;
  const progressTopPx = target.safeZones.action.y + 12;

  return {
    id,
    kind: "body",
    durationSec,
    layers: [
      ...createBackdropLayers({
        id: `${id}-base`,
        startSec: 0,
        endSec: durationSec,
        theme,
        target,
        vignette: !isExplainedMode,
        zIndex: 0,
      }),
      ...(focusDisplayMode === "badge_top_left"
        ? createExplainedFocusBadgePrimitive({
            id: `${id}-focus-badge`,
            item,
            shape: focusBadgeShape,
            showProgress: focusBadgeProgress,
            startSec: 0.12,
            endSec: durationSec,
            zIndex: 4,
            theme,
            target,
          })
        : anchorRegion && geometry
        ? [
            imageLayer({
              id: `${id}-primary`,
              name: "Primary Visual",
              assetId: item.focusAssetId ?? item.overviewAssetId,
              startSec: 0,
              endSec: durationSec,
              zIndex: 4,
              position: anchorRegion.position,
              theme,
              target,
              objectFit: "cover",
              objectPosition:
                item.overviewCard?.objectPosition ?? "center center",
              width: `${geometry.focusWidthPx}px`,
              height: `${geometry.focusHeightPx}px`,
              ...(geometry.border ? { border: geometry.border } : {}),
              borderRadius: geometry.borderRadius,
              boxShadow: "none",
              backgroundColor:
                item.overviewCard?.backgroundColor ?? theme.colors.surfaceAlt,
              effects: [],
            }),
          ]
        : []),
      ...(focusDisplayMode === "inline_anchor"
        ? [
            textLayer({
              id: `${id}-progress`,
              name: "Item Progress",
              content: `${itemIndex + 1} / ${itemCount}`,
              startSec: 0.15,
              endSec: durationSec,
              zIndex: 5,
              position: {
                token: "stage.center",
                offsetX: progressLeftPx - target.width / 2,
                offsetY:
                  progressTopPx +
                  progressHeightPx / 2 -
                  target.height / 2,
              },
              theme,
              target,
              typographyRole: "mono",
              fontSizeOverride: target.format === "vertical" ? 21 : 16,
              color: theme.colors.textSecondary,
              width: `${progressWidthPx}px`,
              height: `${progressHeightPx}px`,
              padding: "0",
              textAlign: "left",
              effects: [
                opacity(
                  `${id}-progress-in`,
                  0.15,
                  Math.min(durationSec, 0.55),
                  0,
                  1,
                ),
              ],
            }),
          ]
        : []),
      textLayer({
        id: `${id}-heading`,
        name: "Item Heading",
        content: item.title,
        startSec: 0.3,
        endSec: durationSec,
        zIndex: 6,
        position: {
          token: "stage.center",
          offsetX:
            focusDisplayMode === "badge_top_left"
              ? titleRegion.position.offsetX ?? 0
              : titleLeft,
          offsetY: titleRegion.position.offsetY ?? 0,
        },
        theme,
        target,
        typographyRole: "title",
        fontSizeOverride: target.format === "vertical" ? 44 : 36,
        color: theme.colors.textPrimary,
        width: `${titleRegion.widthPx}px`,
        height: `${titleRegion.heightPx}px`,
        padding: "0",
        textAlign:
          focusDisplayMode === "badge_top_left" ? "center" : "left",
        effects: [
          opacity(`${id}-heading-in`, 0.3, Math.min(durationSec, 0.8), 0, 1),
        ],
      }),
      ...compileExplainedItemBeats({
        item,
        durationSec,
        theme,
        target,
        anchorMode,
        focusDisplayMode,
        comparisonBridgeMode,
      }),
    ],
  };
};

const compileMacroScene = (input: {
  macro: ExplainedMacroScene;
  sequenceIndex: number;
  idPrefix: string;
  explained: ExplainedVideoV1;
  theme: SceneTheme;
  target: OutputTargetV1;
}): InputSceneV1 => {
  const id = `${input.idPrefix}-${String(input.sequenceIndex + 1).padStart(3, "0")}`;
  const { macro, explained, theme, target } = input;

  if (macro.kind === "explained_video_intro") {
    return createIntroScene(id, explained, macro.durationSec, theme, target);
  }

  if (macro.kind === "explained_item_focus") {
    const itemIndex = macro.itemIndex ?? 0;
    const item = explained.items[itemIndex];
    if (!item) {
      throw new Error(`Missing explained item at index ${itemIndex}.`);
    }
    const itemLayout = createOverviewBoardLayout({
      itemCount: explained.items.length,
      layout: explained.overviewLayout,
      target,
    })[itemIndex];
    if (!itemLayout) {
      throw new Error(`Missing explained board layout at index ${itemIndex}.`);
    }
    return createFocusScene(
      id,
      item,
      itemIndex,
      explained.items.length,
      macro.durationSec,
      theme,
      target,
      getOverviewVisualShape(explained) === "circle"
        ? "circle_portrait_label"
        : "basic_card",
      explained.focusAnchorMode,
      explained.focusDisplayMode,
      explained.focusBadgeShape,
      explained.focusBadgeProgress,
      explained.comparisonBridgeMode,
      itemLayout,
    );
  }

  let selectedIndex: number | undefined;
  let completedThroughIndex = -1;
  let navigation: "focus" | "return" | "next" | undefined;

  if (macro.kind === "explained_overview_board") {
    selectedIndex = 0;
  } else if (macro.kind === "explained_focus_transition") {
    selectedIndex = macro.itemIndex;
    completedThroughIndex = (macro.itemIndex ?? 0) - 1;
    navigation = "focus";
  } else if (macro.kind === "explained_return_to_overview") {
    completedThroughIndex = macro.itemIndex ?? -1;
    navigation = "return";
  } else if (macro.kind === "explained_slide_to_next") {
    selectedIndex = macro.nextItemIndex;
    completedThroughIndex = macro.itemIndex ?? -1;
    navigation = "next";
  } else {
    completedThroughIndex = explained.items.length - 1;
  }

  return {
    id,
    kind: macro.kind === "explained_final_overview" ? "outro" : "body",
    durationSec: macro.durationSec,
    layers: createBoardLayers({
      id,
      explained,
      board: {
        items: explained.items,
        layout: explained.overviewLayout,
        itemStyle: explained.overviewItemStyle,
        ...(selectedIndex !== undefined ? { selectedIndex } : {}),
        completedThroughIndex,
      },
      startSec: 0,
      endSec: macro.durationSec,
      theme,
      target,
      ...(navigation ? { navigation } : {}),
      ...(macro.itemIndex !== undefined
        ? { itemIndex: macro.itemIndex }
        : {}),
    }),
  };
};

export const getExplainedSequenceDurationSec = (
  explained: ExplainedVideoV1,
): number =>
  buildExplainedMacroPlan(explained).reduce(
    (total, macro) => total + macro.durationSec,
    0,
  );

export const compileExplainedSequenceScenes = (input: {
  project: InputProjectV1;
  explained: ExplainedVideoV1;
  startSec: number;
  idPrefix: string;
}): InputSceneV1[] => {
  const parsedProject = InputProjectV1Schema.parse(input.project);
  const explained = input.explained;
  const target = selectTarget(parsedProject, explained);
  const theme = resolveSceneTheme(explained.theme);
  let cursorSec = input.startSec;

  return buildExplainedMacroPlan(explained).map((macro, sequenceIndex) => {
    const scene = compileMacroScene({
      macro,
      sequenceIndex,
      idPrefix: input.idPrefix,
      explained,
      theme,
      target,
    });
    const positionedScene: InputSceneV1 = {
      ...scene,
      start: absolute(cursorSec),
    };
    cursorSec += macro.durationSec;
    return positionedScene;
  });
};

export const compileExplainedVideo = (
  project: InputProjectV1,
): InputProjectV1 => {
  const parsedProject = InputProjectV1Schema.parse(project);
  if (!parsedProject.explainedVideo) {
    return parsedProject;
  }

  const explained = parsedProject.explainedVideo;
  const scenes = compileExplainedSequenceScenes({
    project: parsedProject,
    explained,
    startSec: getExistingEndSec(parsedProject),
    idPrefix: "ex",
  });
  const { explainedVideo: _explainedVideo, ...inputProject } = parsedProject;

  return InputProjectV1Schema.parse({
    ...inputProject,
    scenes: [...parsedProject.scenes, ...scenes],
    ...(explained.targetId
      ? { selectedTargetId: explained.targetId }
      : {}),
  });
};
