import {
  RenderProjectV1Schema,
  type RenderAssetV1,
  type RenderLayerV1,
  type RenderProjectV1,
} from "@vedit/contracts";
import { constants as fsConstants } from "node:fs";
import { access, copyFile, mkdir, stat } from "node:fs/promises";
import path from "node:path";

import { createLocalAssetCacheKey } from "./hash.js";
import {
  writeStagedAssetManifest,
  type StagedAssetManifest,
  type StagedAssetManifestEntry,
  type StagedAssetSourceKind,
} from "./manifest.js";

export type StageRenderProjectAssetsOptions = {
  project: RenderProjectV1;
  workspacePath: string;
  cacheRoot: string;
};

export type StageRenderProjectAssetsResult = {
  project: RenderProjectV1;
  manifest: StagedAssetManifest;
  manifestPath: string;
};

type AssetBackedRenderLayer = Extract<RenderLayerV1, { type: "image" | "video" | "audio" }>;

type StagedLocalAsset = {
  originalSource: string;
  resolvedPath: string;
  cachePath: string;
  stagedPath: string;
  renderAssetId: string;
};

const isAssetBackedLayer = (layer: RenderLayerV1): layer is AssetBackedRenderLayer => {
  return layer.type === "image" || layer.type === "video" || layer.type === "audio";
};

function* getAssetBackedLayers(
  layers: RenderLayerV1[],
): Generator<AssetBackedRenderLayer> {
  for (const layer of layers) {
    if (layer.type === "group") {
      yield* getAssetBackedLayers(layer.children);
    } else if (isAssetBackedLayer(layer)) {
      yield layer;
    }
  }
}

const isRemoteAssetId = (assetId: string): boolean => {
  try {
    const url = new URL(assetId);
    return url.protocol === "http:" || url.protocol === "https:" || url.protocol === "data:";
  } catch {
    return false;
  }
};

const isRemotionStaticAssetId = (assetId: string): boolean => {
  return assetId.startsWith("static:");
};

const fileExists = async (filePath: string): Promise<boolean> => {
  try {
    await access(filePath, fsConstants.F_OK);
    return true;
  } catch {
    return false;
  }
};

const resolveExistingLocalPath = async (assetId: string): Promise<string | undefined> => {
  if (isRemoteAssetId(assetId) || isRemotionStaticAssetId(assetId)) {
    return undefined;
  }

  const resolvedPath = path.isAbsolute(assetId) ? path.normalize(assetId) : path.resolve(process.cwd(), assetId);
  return (await fileExists(resolvedPath)) ? resolvedPath : undefined;
};

const getStagedFilename = (cacheKey: string, sourcePath: string): string => {
  const extension = path.extname(sourcePath);
  return `${cacheKey}${extension || ".asset"}`;
};

const copyIfMissing = async (sourcePath: string, destinationPath: string): Promise<void> => {
  if (await fileExists(destinationPath)) {
    return;
  }

  await mkdir(path.dirname(destinationPath), { recursive: true });
  await copyFile(sourcePath, destinationPath);
};

const stageLocalAsset = async (
  sourcePath: string,
  workspaceAssetsPath: string,
  cacheAssetsPath: string,
): Promise<StagedLocalAsset> => {
  const resolvedPath = path.normalize(sourcePath);
  const sourceStat = await stat(resolvedPath);
  const cacheKey = createLocalAssetCacheKey({
    resolvedPath,
    size: sourceStat.size,
    mtimeMs: sourceStat.mtimeMs,
  });
  const stagedFilename = getStagedFilename(cacheKey, resolvedPath);
  const cachePath = path.join(cacheAssetsPath, stagedFilename);
  const stagedPath = path.join(workspaceAssetsPath, stagedFilename);

  await copyIfMissing(resolvedPath, cachePath);
  await copyIfMissing(cachePath, stagedPath);

  return {
    originalSource: sourcePath,
    resolvedPath,
    cachePath,
    stagedPath,
    renderAssetId: stagedPath,
  };
};

const createManifestEntry = (input: {
  logicalAssetId?: string;
  layerIds?: string[];
  assetType: string;
  sourceKind: StagedAssetSourceKind;
  originalSource: string;
  renderAssetId: string;
  resolvedPath?: string;
  cachePath?: string;
  stagedPath?: string;
}): StagedAssetManifestEntry => {
  return {
    ...(input.logicalAssetId ? { logicalAssetId: input.logicalAssetId } : {}),
    layerIds: input.layerIds ?? [],
    assetType: input.assetType,
    sourceKind: input.sourceKind,
    originalSource: input.originalSource,
    renderAssetId: input.renderAssetId,
    ...(input.resolvedPath ? { resolvedPath: input.resolvedPath } : {}),
    ...(input.cachePath ? { cachePath: input.cachePath } : {}),
    ...(input.stagedPath ? { stagedPath: input.stagedPath } : {}),
  };
};

const addLayerId = (entry: StagedAssetManifestEntry, layerId: string): void => {
  if (!entry.layerIds.includes(layerId)) {
    entry.layerIds.push(layerId);
  }
};

const getLayerAssetType = (layer: AssetBackedRenderLayer): string => {
  return layer.type === "audio" ? "audio" : layer.type;
};

const getOriginalAssetSources = (
  project: RenderProjectV1,
): {
  manifestEntriesByLogicalId: Map<string, RenderAssetV1>;
  logicalIdsByRenderAssetId: Map<string, string[]>;
} => {
  const manifestEntriesByLogicalId = new Map<string, RenderAssetV1>();
  const logicalIdsByRenderAssetId = new Map<string, string[]>();

  for (const [logicalAssetId, asset] of Object.entries(project.assets)) {
    manifestEntriesByLogicalId.set(logicalAssetId, asset);

    const renderAssetId = asset.source.kind === "local" ? path.normalize(asset.source.path) : asset.source.url;
    const logicalIds = logicalIdsByRenderAssetId.get(renderAssetId) ?? [];
    logicalIds.push(logicalAssetId);
    logicalIdsByRenderAssetId.set(renderAssetId, logicalIds);
  }

  return {
    manifestEntriesByLogicalId,
    logicalIdsByRenderAssetId,
  };
};

export const stageRenderProjectAssets = async (
  options: StageRenderProjectAssetsOptions,
): Promise<StageRenderProjectAssetsResult> => {
  const stagedProject = structuredClone(RenderProjectV1Schema.parse(options.project));
  const workspaceAssetsPath = path.join(options.workspacePath, "assets");
  const cacheAssetsPath = path.join(options.cacheRoot, "assets");
  const entriesByKey = new Map<string, StagedAssetManifestEntry>();
  const stagedLocalsByResolvedPath = new Map<string, StagedLocalAsset>();
  const { logicalIdsByRenderAssetId } = getOriginalAssetSources(stagedProject);

  await mkdir(workspaceAssetsPath, { recursive: true });
  await mkdir(cacheAssetsPath, { recursive: true });

  for (const [logicalAssetId, asset] of Object.entries(stagedProject.assets)) {
    if (asset.source.kind === "url") {
      entriesByKey.set(
        `manifest:${logicalAssetId}`,
        createManifestEntry({
          logicalAssetId,
          assetType: asset.type,
          sourceKind: "url",
          originalSource: asset.source.url,
          renderAssetId: asset.source.url,
        }),
      );
      continue;
    }

    const originalSource = asset.source.path;
    const resolvedPath = await resolveExistingLocalPath(originalSource);
    if (!resolvedPath) {
      throw new Error(`Render asset "${logicalAssetId}" points to missing local file "${originalSource}".`);
    }

    const stagedAsset = await stageLocalAsset(resolvedPath, workspaceAssetsPath, cacheAssetsPath);
    stagedLocalsByResolvedPath.set(resolvedPath, stagedAsset);
    asset.source.path = stagedAsset.stagedPath;

    entriesByKey.set(
      `manifest:${logicalAssetId}`,
      createManifestEntry({
        logicalAssetId,
        assetType: asset.type,
        sourceKind: "local",
        originalSource,
        renderAssetId: stagedAsset.renderAssetId,
        resolvedPath: stagedAsset.resolvedPath,
        cachePath: stagedAsset.cachePath,
        stagedPath: stagedAsset.stagedPath,
      }),
    );
  }

  for (const layer of getAssetBackedLayers(stagedProject.layers)) {
    if (isRemoteAssetId(layer.assetId) || isRemotionStaticAssetId(layer.assetId)) {
      const logicalIds = logicalIdsByRenderAssetId.get(layer.assetId);
      if (logicalIds) {
        for (const logicalAssetId of logicalIds) {
          const entry = entriesByKey.get(`manifest:${logicalAssetId}`);
          if (entry) {
            addLayerId(entry, layer.id);
          }
        }
      } else {
        const key = `legacy-url:${layer.assetId}`;
        const entry =
          entriesByKey.get(key) ??
          createManifestEntry({
            assetType: getLayerAssetType(layer),
            sourceKind: "legacy-url",
            originalSource: layer.assetId,
            renderAssetId: layer.assetId,
          });
        addLayerId(entry, layer.id);
        entriesByKey.set(key, entry);
      }

      continue;
    }

    const resolvedPath = await resolveExistingLocalPath(layer.assetId);
    if (!resolvedPath) {
      continue;
    }

    const stagedAsset =
      stagedLocalsByResolvedPath.get(resolvedPath) ??
      (await stageLocalAsset(resolvedPath, workspaceAssetsPath, cacheAssetsPath));
    stagedLocalsByResolvedPath.set(resolvedPath, stagedAsset);

    const logicalIds = logicalIdsByRenderAssetId.get(resolvedPath);
    if (logicalIds) {
      for (const logicalAssetId of logicalIds) {
        const entry = entriesByKey.get(`manifest:${logicalAssetId}`);
        if (entry) {
          addLayerId(entry, layer.id);
        }
      }
    } else {
      const key = `legacy-local:${resolvedPath}`;
      const entry =
        entriesByKey.get(key) ??
        createManifestEntry({
          assetType: getLayerAssetType(layer),
          sourceKind: "legacy-local",
          originalSource: layer.assetId,
          renderAssetId: stagedAsset.renderAssetId,
          resolvedPath: stagedAsset.resolvedPath,
          cachePath: stagedAsset.cachePath,
          stagedPath: stagedAsset.stagedPath,
        });
      addLayerId(entry, layer.id);
      entriesByKey.set(key, entry);
    }

    layer.assetId = stagedAsset.renderAssetId;
  }

  const stagedRenderProject = RenderProjectV1Schema.parse(stagedProject);
  const manifest: StagedAssetManifest = {
    version: 1,
    projectId: stagedRenderProject.id,
    generatedAt: new Date().toISOString(),
    workspacePath: options.workspacePath,
    cacheRoot: options.cacheRoot,
    assets: [...entriesByKey.values()],
  };
  const manifestPath = await writeStagedAssetManifest(options.workspacePath, manifest);

  return {
    project: stagedRenderProject,
    manifest,
    manifestPath,
  };
};
