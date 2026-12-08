import type {
  ExplainedItemBeatV1,
  ExplainedItemV1,
} from "@vedit/contracts";

import { createCompilerError } from "../errors.js";

export type ResolvedExplainedBeat = {
  beat: ExplainedItemBeatV1;
  startSec: number;
  enterEndSec: number;
  holdEndSec: number;
  endSec: number;
};

const createFallbackBeat = (
  item: ExplainedItemV1,
  durationSec: number,
): ExplainedItemBeatV1 => ({
  id: "summary",
  type: "support_caption",
  text: item.summary,
  region: "canvas_right",
  lifetime: "temporary",
  timing: {
    delaySec: 0.25,
    enterSec: 0.3,
    holdSec: Math.max(0.45, durationSec - 1.35),
    exitSec: 0.25,
  },
});

export const resolveExplainedBeatTiming = (input: {
  item: ExplainedItemV1;
  durationSec: number;
  contentStartSec?: number;
  contentEndSec?: number;
}): ResolvedExplainedBeat[] => {
  const contentStartSec = input.contentStartSec ?? 0.45;
  const contentEndSec = input.contentEndSec ?? Math.max(contentStartSec + 0.1, input.durationSec - 0.15);
  const beats =
    input.item.beats.length > 0
      ? input.item.beats
      : [createFallbackBeat(input.item, contentEndSec - contentStartSec)];
  const provisional: Array<
    Omit<ResolvedExplainedBeat, "endSec"> & { temporaryEndSec: number }
  > = [];
  let cursorSec = contentStartSec;

  for (const beat of beats) {
    const startSec = cursorSec + beat.timing.delaySec;
    const enterEndSec = startSec + beat.timing.enterSec;
    const holdEndSec = enterEndSec + beat.timing.holdSec;
    const temporaryEndSec = holdEndSec + beat.timing.exitSec;

    if (startSec >= contentEndSec || temporaryEndSec > contentEndSec + 0.0001) {
      throw createCompilerError(
        "INVALID_DURATION",
        `Explained item "${input.item.id}" beat "${beat.id}" exceeds its ${input.durationSec}s focus scene. Increase itemFocusSec or shorten beat timing.`,
        `explainedVideo.items.${input.item.id}.beats.${beat.id}.timing`,
      );
    }

    provisional.push({
      beat,
      startSec,
      enterEndSec,
      holdEndSec,
      temporaryEndSec,
    });
    cursorSec = temporaryEndSec;
  }

  return provisional.map((entry, index) => {
    const nextStartSec = provisional[index + 1]?.startSec;
    const endSec =
      entry.beat.lifetime === "accumulate"
        ? contentEndSec
        : entry.beat.lifetime === "replace"
          ? (nextStartSec ?? contentEndSec)
          : entry.temporaryEndSec;

    return {
      beat: entry.beat,
      startSec: entry.startSec,
      enterEndSec: entry.enterEndSec,
      holdEndSec: Math.min(entry.holdEndSec, endSec),
      endSec,
    };
  });
};

