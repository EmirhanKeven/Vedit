import path from "node:path";

export const createVisualPreviewPath = (
  fixtureOutputDir,
  pathApi = path,
) => pathApi.join(fixtureOutputDir, "preview.mp4");

export const createMalformedLegacyPreviewPath = (
  fixtureOutputDir,
  pathApi = path,
) => pathApi.join(fixtureOutputDir, "preview", ".mp4");
