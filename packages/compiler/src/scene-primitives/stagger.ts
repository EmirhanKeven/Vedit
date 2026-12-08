export type StaggerPlanItem = {
  index: number;
  startSec: number;
  endSec: number;
};

export const createStaggerPlan = (input: {
  itemCount: number;
  sceneDurationSec: number;
  enterDurationSec: number;
  staggerSec: number;
}): StaggerPlanItem[] => {
  if (input.itemCount <= 0) {
    return [];
  }

  const safeEnterDurationSec = Math.max(0.1, input.enterDurationSec);
  const maxStartSec = Math.max(0, input.sceneDurationSec - safeEnterDurationSec);
  const requestedStaggerSec = Math.max(0, input.staggerSec);
  const fittedStaggerSec =
    input.itemCount === 1 ? 0 : Math.min(requestedStaggerSec, maxStartSec / (input.itemCount - 1));

  return Array.from({ length: input.itemCount }, (_, index) => {
    const startSec = Math.min(maxStartSec, index * fittedStaggerSec);
    return {
      index,
      startSec,
      endSec: Math.min(input.sceneDurationSec, startSec + safeEnterDurationSec),
    };
  });
};
