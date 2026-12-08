import { createHash } from "node:crypto";
import path from "node:path";

export type LocalAssetHashInput = {
  resolvedPath: string;
  size: number;
  mtimeMs: number;
};

export const hashStringSha256 = (value: string): string => {
  return createHash("sha256").update(value).digest("hex");
};

export const createLocalAssetCacheKey = (input: LocalAssetHashInput): string => {
  return hashStringSha256(
    JSON.stringify({
      path: path.normalize(input.resolvedPath),
      size: input.size,
      mtimeMs: input.mtimeMs,
    }),
  );
};
