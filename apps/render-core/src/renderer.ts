import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { loadRuntimeConfig } from "@vedit/config";
import {
  RenderProjectV1Schema,
  VEDIT_COMPOSITION_ID_V1,
  type ImageLayerV1,
  type RenderLeafLayerV1,
  type RenderProjectV1,
  type VideoLayerV1,
} from "@vedit/contracts";
import { muxAudioAndVideo } from "@vedit/ffmpeg";
import { existsSync } from "node:fs";
import { copyFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const entryPoint = path.join(projectRoot, "src", "index.ts");

let bundleLocationPromise: Promise<string> | null = null;

const isAbsoluteLocalPath = (assetPath: string): boolean => {
  return /^[a-zA-Z]:[\\/]/.test(assetPath) || assetPath.startsWith("/");
};

const stageVisualAssetsForRender = async (
  project: RenderProjectV1,
  bundleLocation: string,
): Promise<RenderProjectV1> => {
  const stagedProject = structuredClone(project);

  const visualLayers: RenderLeafLayerV1[] = stagedProject.layers.flatMap((layer) =>
    layer.type === "group" ? layer.children : [layer],
  );
  for (const layer of visualLayers) {
    if (layer.type !== "image" && layer.type !== "video") {
      continue;
    }

    const visualLayer = layer as ImageLayerV1 | VideoLayerV1;
    if (!isAbsoluteLocalPath(visualLayer.assetId)) {
      continue;
    }

    const relativeAssetPath = path
      .join("job-assets", stagedProject.id, `${visualLayer.id}-${path.basename(visualLayer.assetId)}`)
      .replace(/\\/g, "/");
    const destinationPath = path.join(bundleLocation, "public", ...relativeAssetPath.split("/"));

    await mkdir(path.dirname(destinationPath), { recursive: true });
    await copyFile(visualLayer.assetId, destinationPath);
    visualLayer.assetId = `static:${relativeAssetPath}`;
  }

  return stagedProject;
};

const findBrowserExecutable = (configuredBrowserExecutable?: string): string | undefined => {
  if (configuredBrowserExecutable) {
    return configuredBrowserExecutable;
  }

  const candidates = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ];

  for (const candidate of candidates) {
    if (existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
};

const getBundleLocation = async (): Promise<string> => {
  if (bundleLocationPromise) {
    return bundleLocationPromise;
  }

  console.log(`Bundling Remotion project from ${entryPoint}`);
  bundleLocationPromise = bundle({
    entryPoint,
    onProgress: (progress) => {
      console.log(`Bundle progress: ${Math.round(progress)}%`);
    },
  }).then((bundleLocation) => {
    console.log(`Bundle ready at ${bundleLocation}`);
    return bundleLocation;
  });

  return bundleLocationPromise;
};

export async function renderVideo(
  project: RenderProjectV1,
  outputPath: string,
  onProgress?: (progress: number) => void | Promise<void>,
): Promise<string> {
  const config = loadRuntimeConfig();
  const validatedProject = RenderProjectV1Schema.parse(project);
  const bundleLocation = await getBundleLocation();
  const renderProject = await stageVisualAssetsForRender(validatedProject, bundleLocation);
  const browserExecutable = findBrowserExecutable(config.render.browserExecutable);
  const silentVideoPath = path.join(path.dirname(outputPath), "silent.mp4");

  await mkdir(path.dirname(outputPath), { recursive: true });

  if (browserExecutable) {
    console.log(`Using browser executable: ${browserExecutable}`);
  } else {
    console.log("No browser executable configured or found. Remotion will attempt to download Chrome.");
  }

  console.log(`Selecting composition metadata for project ${renderProject.id}`);
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: VEDIT_COMPOSITION_ID_V1,
    ...(browserExecutable ? { browserExecutable } : {}),
    inputProps: {
      project: renderProject,
    },
  });

  console.log(`Rendering silent composition to ${silentVideoPath}`);
  await renderMedia({
    serveUrl: bundleLocation,
    composition,
    codec: "h264",
    outputLocation: silentVideoPath,
    ...(browserExecutable ? { browserExecutable } : {}),
    inputProps: {
      project: renderProject,
    },
    muted: true,
    overwrite: true,
    onProgress: async ({ progress, renderedFrames, encodedFrames, stitchStage }) => {
      const percentage = Math.max(0, Math.min(99, Math.round(progress * 100)));
      console.log(
        `Render progress: ${percentage}% | rendered=${renderedFrames} encoded=${encodedFrames} stage=${stitchStage}`,
      );

      if (onProgress) {
        await onProgress(percentage);
      }
    },
  });

  console.log(`Muxing audio into final video at ${outputPath}`);
  await muxAudioAndVideo(silentVideoPath, validatedProject, outputPath);

  if (onProgress) {
    await onProgress(100);
  }

  console.log(`Render complete: ${outputPath}`);
  return outputPath;
}
