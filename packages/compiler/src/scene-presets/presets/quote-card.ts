import type { InputLayerV1, InputSceneV1, QuoteCardScriptSceneV1 } from "@vedit/contracts";

import { fitChoreographyStages } from "../../choreography/index.js";
import { resolveMotionPreset } from "../../motion/index.js";
import { createBackdropLayers, createCardPrimitive } from "../../scene-primitives/index.js";
import {
  resolveTypography,
  wrapTypographyText,
} from "../../typography/index.js";
import { imageLayer, textLayer, type CompileScenePresetInput } from "../types.js";

const clamp = (value: number, minimum: number, maximum: number): number =>
  Math.min(maximum, Math.max(minimum, value));

export const recommendQuoteReadingDurationSec = (quote: string): number =>
  clamp(quote.trim().split(/\s+/u).filter(Boolean).length / 2.7, 1.5, 8);

export const compileQuoteCard = ({
  scene,
  placement,
  theme,
  target,
  choreography,
}: CompileScenePresetInput<QuoteCardScriptSceneV1>): InputSceneV1 => {
  const durationSec = placement.endSec - placement.startSec;
  const cardWidth = target.format === "vertical" ? "82%" : "68%";
  const cardHeight = target.format === "vertical" ? "56%" : "58%";
  const quoteRevealMode = scene.quoteRevealMode ?? "line_reveal";
  const quoteRevealSpeed =
    scene.quoteRevealSpeed ??
    (quoteRevealMode === "typewriter" ? 18 : 1.15);
  const wrappedQuote = wrapTypographyText(
    scene.quote,
    resolveTypography("quote", theme, target),
  );
  const quoteLines = wrappedQuote.split("\n").filter(Boolean);
  const rawCardStartSec = choreography.introSec;
  const rawCardEndSec = rawCardStartSec + choreography.itemEnterSec;
  const rawQuoteMarkStartSec =
    rawCardEndSec + choreography.headerDelaySec;
  const rawQuoteMarkEndSec =
    rawQuoteMarkStartSec + choreography.headerEnterSec;
  const rawQuoteStartSec =
    rawQuoteMarkStartSec + choreography.quoteDelaySec;
  const rawQuoteRevealDurationSec =
    quoteRevealMode === "typewriter"
      ? Math.max(
          choreography.titleEnterSec,
          wrappedQuote.length / quoteRevealSpeed,
        )
      : quoteRevealMode === "line_reveal"
        ? Math.max(
            choreography.titleEnterSec,
            Math.max(0, quoteLines.length - 1) / quoteRevealSpeed +
              Math.min(0.45, choreography.headerEnterSec),
          )
        : choreography.titleEnterSec;
  const rawQuoteEndSec = rawQuoteStartSec + rawQuoteRevealDurationSec;
  const availableReadingSec = Math.max(
    0,
    durationSec -
      choreography.finalHoldSec -
      choreography.outroSec -
      rawQuoteEndSec,
  );
  const readingHoldSec = Math.min(
    recommendQuoteReadingDurationSec(scene.quote),
    availableReadingSec,
  );
  const rawAttributionStartSec =
    rawQuoteEndSec + readingHoldSec + choreography.attributionDelaySec;
  const rawAttributionEndSec =
    rawAttributionStartSec + choreography.headerEnterSec;
  const rawSourceStartSec =
    (scene.attribution ? rawAttributionEndSec : rawQuoteEndSec + readingHoldSec) +
    choreography.sourceDelaySec;
  const rawSourceEndSec =
    rawSourceStartSec + choreography.headerEnterSec;
  const {
    cardStartSec,
    cardEndSec,
    quoteMarkStartSec,
    quoteMarkEndSec,
    quoteStartSec,
    quoteEndSec,
    attributionStartSec,
    attributionEndSec,
    sourceStartSec,
    sourceEndSec,
  } = fitChoreographyStages({
    sceneId: scene.id,
    sceneDurationSec: durationSec,
    choreography,
    stages: {
      cardStartSec: rawCardStartSec,
      cardEndSec: rawCardEndSec,
      quoteMarkStartSec: rawQuoteMarkStartSec,
      quoteMarkEndSec: rawQuoteMarkEndSec,
      quoteStartSec: rawQuoteStartSec,
      quoteEndSec: rawQuoteEndSec,
      attributionStartSec: scene.attribution
        ? rawAttributionStartSec
        : 0,
      attributionEndSec: scene.attribution ? rawAttributionEndSec : 0,
      sourceStartSec: scene.source ? rawSourceStartSec : 0,
      sourceEndSec: scene.source ? rawSourceEndSec : 0,
      readingEndSec:
        !scene.attribution && !scene.source
          ? rawQuoteEndSec + readingHoldSec
          : 0,
    },
  });
  const layers: InputLayerV1[] = [
    ...createBackdropLayers({
      id: "quote",
      startSec: 0,
      endSec: durationSec,
      theme,
      target,
      background: theme.colors.background,
      vignette: true,
    }),
  ];

  if (scene.backgroundAssetId) {
    layers.push(
      imageLayer({
        id: "background-image",
        name: "Quote Background",
        assetId: scene.backgroundAssetId,
        startSec: 0,
        endSec: durationSec,
        zIndex: -10,
        theme,
        target,
        fit: "cover",
        objectFit: "cover",
        effects: resolveMotionPreset({
          id: "quote-background",
          preset: "cinematic_push_in",
          startSec: 0,
          endSec: durationSec,
          theme,
        }).effects,
      }),
      ...createBackdropLayers({
        id: "quote-image-grade",
        startSec: 0,
        endSec: durationSec,
        theme,
        target,
        background: "transparent",
        overlay: theme.colors.overlay,
        zIndex: -9,
      }),
    );
  }

  layers.push(
    ...createCardPrimitive({
      id: "quote-card",
      name: "Quote Card",
      startSec: cardStartSec,
      endSec: durationSec,
      zIndex: 4,
      position: { token: "stage.center" },
      theme,
      target,
      width: cardWidth,
      height: cardHeight,
      background: theme.treatments.quote.background,
      effects: resolveMotionPreset({
        id: "quote-card-enter",
        preset: "scale_fade_in",
        startSec: cardStartSec,
        endSec: cardEndSec,
        theme,
      }).effects,
      effectIntensity: choreography.effectIntensity,
    }),
    textLayer({
      id: "quote-mark",
      name: "Decorative Quote Mark",
      content: "\u201c",
      startSec: quoteMarkStartSec,
      endSec: durationSec,
      zIndex: 6,
      position: {
        token: "stage.center",
        offsetX: target.format === "vertical" ? -320 : -560,
        offsetY: target.format === "vertical" ? -360 : -220,
      },
      theme,
      target,
      typographyRole: "stat",
      color: theme.treatments.quote.quoteMarkColor,
      effects: resolveMotionPreset({
        id: "quote-mark",
        preset: "fade_in",
        startSec: quoteMarkStartSec,
        endSec: quoteMarkEndSec,
        theme,
      }).effects,
    }),
  );

  const quotePositionOffsetY = scene.attribution || scene.source ? -40 : 0;
  if (quoteRevealMode === "line_reveal") {
    const revealWindowSec = Math.max(0.1, quoteEndSec - quoteStartSec);
    const lineIntervalSec =
      quoteLines.length > 1
        ? revealWindowSec / quoteLines.length
        : revealWindowSec;
    const lineSpacingPx = target.format === "vertical" ? 92 : 76;
    const firstLineOffsetY =
      quotePositionOffsetY -
      ((quoteLines.length - 1) * lineSpacingPx) / 2;

    quoteLines.forEach((line, index) => {
      const lineStartSec = quoteStartSec + index * lineIntervalSec;
      layers.push(
        textLayer({
          id: `quote-line-${index + 1}`,
          name: `Quote Line ${index + 1}`,
          content: line,
          startSec: lineStartSec,
          endSec: durationSec,
          zIndex: 8 + index,
          position: {
            token: "stage.center",
            offsetY: firstLineOffsetY + index * lineSpacingPx,
          },
          theme,
          target,
          typographyRole: "quote",
          effects: resolveMotionPreset({
            id: `quote-line-${index + 1}-reveal`,
            preset: choreography.enterMotion ?? "quote_reveal",
            startSec: lineStartSec,
            endSec: Math.min(
              quoteEndSec,
              lineStartSec + Math.min(0.45, lineIntervalSec),
            ),
            theme,
          }).effects,
          padding: target.format === "vertical" ? "0 72px" : "0 110px",
        }),
      );
    });
  } else {
    const quoteEffects = resolveMotionPreset({
      id: "quote-reveal",
      preset:
        quoteRevealMode === "typewriter"
          ? "fade_in"
          : choreography.enterMotion ?? "quote_reveal",
      startSec: quoteStartSec,
      endSec:
        quoteRevealMode === "typewriter"
          ? Math.min(quoteEndSec, quoteStartSec + 0.3)
          : quoteEndSec,
      theme,
    }).effects;

    if (quoteRevealMode === "typewriter") {
      quoteEffects.push({
        id: "quote-typewriter",
        type: "typewriter",
        start: { type: "absolute", sec: quoteStartSec },
        end: { type: "absolute", sec: quoteEndSec },
        easing: "linear",
        speed:
          wrappedQuote.length /
          Math.max(0.1, quoteEndSec - quoteStartSec),
      });
    }

    layers.push(
      textLayer({
        id: "quote",
        name: "Quote",
        content: wrappedQuote,
        startSec: quoteStartSec,
        endSec: durationSec,
        zIndex: 8,
        position: {
          token: "stage.center",
          offsetY: quotePositionOffsetY,
        },
        theme,
        target,
        typographyRole: "quote",
        effects: quoteEffects,
        padding: target.format === "vertical" ? "0 72px" : "0 110px",
      }),
    );
  }

  if (scene.attribution) {
    layers.push(
      textLayer({
        id: "attribution",
        name: "Quote Attribution",
        content: scene.attribution,
        startSec: attributionStartSec,
        endSec: durationSec,
        zIndex: 9,
        position: { token: "stage.center", offsetY: target.format === "vertical" ? 320 : 210 },
        theme,
        target,
        typographyRole: "attribution",
        color: theme.colors.accent,
        effects: resolveMotionPreset({
          id: "quote-attribution",
          preset: "fade_in",
          startSec: attributionStartSec,
          endSec: attributionEndSec,
          theme,
        }).effects,
      }),
    );
  }

  if (scene.source) {
    layers.push(
      textLayer({
        id: "source",
        name: "Quote Source",
        content: scene.source,
        startSec: sourceStartSec,
        endSec: durationSec,
        zIndex: 10,
        position: {
          token: "stage.center",
          offsetY: target.format === "vertical" ? 390 : 260,
        },
        theme,
        target,
        typographyRole: "label",
        color: theme.colors.textSecondary,
        effects: resolveMotionPreset({
          id: "quote-source",
          preset: "fade_in",
          startSec: sourceStartSec,
          endSec: sourceEndSec,
          theme,
        }).effects,
      }),
    );
  }

  return {
    id: scene.id,
    title: scene.voiceover,
    kind: "body",
    start: { type: "absolute", sec: placement.startSec },
    durationSec,
    layers,
  };
};
