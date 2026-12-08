import {
  InputProjectV1Schema,
  type InputAssetManifestV1,
  type InputAssetV1,
  type InputLayerV1,
  type InputProjectV1,
  type InputSceneV1,
} from "@vedit/contracts";
import { existsSync } from "node:fs";
import path from "node:path";

import { createCompilerError } from "../errors.js";

type AssetBackedLayerV1 = Extract<InputLayerV1, { type: "image" | "video" | "audio" }>;

type ResolvedAssetReference = {
  assetId: string;
  asset?: InputAssetV1;
};

const isAssetBackedLayer = (layer: InputLayerV1): layer is AssetBackedLayerV1 => {
  return layer.type === "image" || layer.type === "video" || layer.type === "audio";
};

const resolveLocalAssetPath = (assetId: string, sourcePath: string): string => {
  const resolvedPath = path.isAbsolute(sourcePath)
    ? path.normalize(sourcePath)
    : path.resolve(process.cwd(), sourcePath);

  if (!existsSync(resolvedPath)) {
    throw createCompilerError(
      "ASSET_REFERENCE_NOT_FOUND",
      `Asset "${assetId}" points to local file "${resolvedPath}", but that file does not exist.`,
      `assets.${assetId}.source.path`,
    );
  }

  return resolvedPath;
};

const resolveManifestAsset = (assetId: string, asset: InputAssetV1): ResolvedAssetReference => {
  if (asset.source.kind === "local") {
    const resolvedPath = resolveLocalAssetPath(assetId, asset.source.path);

    return {
      assetId: resolvedPath,
      asset: {
        type: asset.type,
        source: {
          kind: "local",
          path: resolvedPath,
        },
      },
    };
  }

  if (asset.source.kind === "url") {
    return {
      assetId: asset.source.url,
      asset: {
        type: asset.type,
        source: {
          kind: "url",
          url: asset.source.url,
        },
      },
    };
  }

  throw createCompilerError(
    "UNSUPPORTED_ASSET_SOURCE",
    `Asset "${assetId}" uses source kind "${asset.source.kind}", which is declared in contracts but is not resolvable in Phase 4A.`,
    `assets.${assetId}.source.kind`,
  );
};

const resolveLayerAsset = (
  layer: InputLayerV1,
  manifest: InputAssetManifestV1,
  resolvedAssets: InputAssetManifestV1,
): InputLayerV1 => {
  if (!isAssetBackedLayer(layer)) {
    return layer;
  }

  const manifestAsset = manifest[layer.assetId];
  if (!manifestAsset) {
    return layer;
  }

  const resolvedReference = resolveManifestAsset(layer.assetId, manifestAsset);
  if (resolvedReference.asset) {
    resolvedAssets[layer.assetId] = resolvedReference.asset;
  }

  return {
    ...layer,
    assetId: resolvedReference.assetId,
  } as InputLayerV1;
};

const resolveSceneAssets = (
  scene: InputSceneV1,
  manifest: InputAssetManifestV1,
  resolvedAssets: InputAssetManifestV1,
): InputSceneV1 => {
  return {
    ...scene,
    layers: scene.layers.map((layer) => resolveLayerAsset(layer, manifest, resolvedAssets)),
  };
};

export const resolveProjectAssets = (project: InputProjectV1): InputProjectV1 => {
  const parsedProject = InputProjectV1Schema.parse(project);
  const resolvedAssets: InputAssetManifestV1 = {};

  return InputProjectV1Schema.parse({
    ...parsedProject,
    layers: parsedProject.layers.map((layer) =>
      resolveLayerAsset(layer, parsedProject.assets, resolvedAssets),
    ),
    scenes: parsedProject.scenes.map((scene) =>
      resolveSceneAssets(scene, parsedProject.assets, resolvedAssets),
    ),
    assets: resolvedAssets,
  });
};
