import { rename, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import type { AudioLayerV1, RenderProjectV1 } from "@vedit/contracts";

const require = createRequire(import.meta.url);
const ffmpeg = require("fluent-ffmpeg") as typeof import("fluent-ffmpeg");
const ffmpegInstaller = require("@ffmpeg-installer/ffmpeg") as { path: string };

ffmpeg.setFfmpegPath(ffmpegInstaller.path);

const getAbsoluteSec = (timing: AudioLayerV1["start"], context: string): number => {
  if (timing.type !== "absolute") {
    throw new Error(`${context} must be resolved to absolute time before audio muxing.`);
  }

  return timing.sec;
};

const getAudioLayers = (project: RenderProjectV1): AudioLayerV1[] => {
  return project.layers.filter((layer): layer is AudioLayerV1 => layer.type === "audio");
};

export async function muxAudioAndVideo(
  videoPath: string,
  project: RenderProjectV1,
  outputPath: string,
): Promise<string> {
  const audioLayers = getAudioLayers(project);

  await rm(outputPath, { force: true });

  if (audioLayers.length === 0) {
    await rename(videoPath, outputPath);
    return outputPath;
  }

  return new Promise<string>((resolve, reject) => {
    const command = ffmpeg(videoPath);

    for (const layer of audioLayers) {
      command.input(layer.assetId);
    }

    const delayFilters = audioLayers.map((layer, index) => {
      const delayMs = Math.max(
        0,
        Math.round(getAbsoluteSec(layer.start, `Audio layer "${layer.id}" start`) * 1000),
      );

      return {
        filter: "adelay",
        inputs: `${index + 1}:a`,
        outputs: `adelay${index}`,
        options: `${delayMs}|${delayMs}`,
      };
    });

    const volumeFilters = audioLayers.map((layer, index) => ({
      filter: "volume",
      inputs: `adelay${index}`,
      outputs: `avol${index}`,
      options: `${layer.volume}`,
    }));

    const mixedAudioLabel = audioLayers.length === 1 ? "avol0" : "amixout";
    const complexFilters =
      audioLayers.length === 1
        ? [...delayFilters, ...volumeFilters]
        : [
            ...delayFilters,
            ...volumeFilters,
            {
              filter: "amix",
              inputs: audioLayers.map((_, index) => `avol${index}`),
              outputs: mixedAudioLabel,
              options: {
                inputs: audioLayers.length,
                normalize: 0,
                dropout_transition: 0,
              },
            },
          ];

    command
      .complexFilter(complexFilters)
      .outputOptions([
        "-y",
        "-map 0:v:0",
        `-map [${mixedAudioLabel}]`,
        "-c:v copy",
        "-c:a aac",
        "-shortest",
      ])
      .on("end", async () => {
        try {
          await rm(videoPath, { force: true });
          resolve(outputPath);
        } catch (cleanupError) {
          reject(cleanupError);
        }
      })
      .on("error", async (error: Error) => {
        try {
          await rm(outputPath, { force: true });
        } catch {
          // Ignore cleanup errors and preserve the ffmpeg failure.
        }

        reject(error);
      })
      .save(outputPath);
  });
}
