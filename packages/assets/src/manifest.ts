import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

export type StagedAssetSourceKind =
  | "local"
  | "url"
  | "legacy-local"
  | "legacy-url";

export type StagedAssetManifestEntry = {
  logicalAssetId?: string;
  layerIds: string[];
  assetType: string;
  sourceKind: StagedAssetSourceKind;
  originalSource: string;
  renderAssetId: string;
  resolvedPath?: string;
  cachePath?: string;
  stagedPath?: string;
};

export type StagedAssetManifest = {
  version: 1;
  projectId: string;
  generatedAt: string;
  workspacePath: string;
  cacheRoot: string;
  assets: StagedAssetManifestEntry[];
};

export const getAssetManifestPath = (workspacePath: string): string => {
  return path.join(workspacePath, "artifacts", "assets.json");
};

export const writeStagedAssetManifest = async (
  workspacePath: string,
  manifest: StagedAssetManifest,
): Promise<string> => {
  const manifestPath = getAssetManifestPath(workspacePath);

  await mkdir(path.dirname(manifestPath), { recursive: true });
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");

  return manifestPath;
};
