import { analyzeAudio } from "@vedit/audio";
import {
  InputProjectV1Schema,
  type BeatMapV1,
  type InputProjectV1,
} from "@vedit/contracts";

const isLikelyGenericBeatMap = (beatMap: BeatMapV1 | undefined): boolean => {
  if (!beatMap || beatMap.beatsSec.length < 2) {
    return true;
  }

  const expectedInterval = 60 / beatMap.bpm;
  const tolerance = 0.0001;

  return beatMap.beatsSec.every((beatSec, index) => {
    return Math.abs(beatSec - expectedInterval * index) <= tolerance;
  });
};

const getPrimaryMusicAssetPath = (project: InputProjectV1): string | null => {
  const primaryAudioLayer = project.layers.find((layer) => layer.type === "audio");
  return primaryAudioLayer?.assetId ?? null;
};

export const injectAnalysisIfNeeded = async (project: InputProjectV1): Promise<InputProjectV1> => {
  const musicAssetPath = getPrimaryMusicAssetPath(project);
  if (!musicAssetPath || !isLikelyGenericBeatMap(project.beatMap)) {
    return project;
  }

  console.log(`[compiler] Analyzing audio for input project using ${musicAssetPath}`);
  const beatMap = await analyzeAudio(musicAssetPath);

  return InputProjectV1Schema.parse({
    ...project,
    beatMap,
  });
};
