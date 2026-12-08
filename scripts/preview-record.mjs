import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const repositoryRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export const successfulPreviewRecordPath = path.join(
  repositoryRoot,
  "runtime",
  "visual-tests",
  ".last-successful-preview.json",
);

const resolveOutputPath = (outputPath) =>
  path.normalize(
    path.isAbsolute(outputPath)
      ? outputPath
      : path.resolve(repositoryRoot, outputPath),
  );

const assertExistingFile = async (filePath) => {
  const fileStat = await stat(filePath);
  if (!fileStat.isFile()) {
    throw new Error(`Recorded preview is not a file: ${filePath}`);
  }
};

export const recordSuccessfulPreview = async ({
  outputPath,
  durationSec,
  fixtureName,
  recordPath = successfulPreviewRecordPath,
}) => {
  const resolvedOutputPath = resolveOutputPath(outputPath);
  await assertExistingFile(resolvedOutputPath);

  if (!Number.isFinite(durationSec) || durationSec <= 0) {
    throw new Error("Preview durationSec must be a finite number greater than zero.");
  }

  const record = {
    version: 1,
    outputPath: resolvedOutputPath,
    durationSec,
    ...(fixtureName ? { fixtureName } : {}),
    completedAt: new Date().toISOString(),
  };

  await mkdir(path.dirname(recordPath), { recursive: true });
  await writeFile(recordPath, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  return record;
};

export const readSuccessfulPreview = async ({
  recordPath = successfulPreviewRecordPath,
} = {}) => {
  let rawRecord;
  try {
    rawRecord = await readFile(recordPath, "utf8");
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error(
        "No successful preview render has been recorded. Run npm run visual -- <fixture.json> first.",
      );
    }
    throw error;
  }

  let record;
  try {
    record = JSON.parse(rawRecord);
  } catch {
    throw new Error(`The successful preview record is invalid JSON: ${recordPath}`);
  }

  if (
    record?.version !== 1 ||
    typeof record.outputPath !== "string" ||
    !Number.isFinite(record.durationSec) ||
    record.durationSec <= 0
  ) {
    throw new Error(`The successful preview record is invalid: ${recordPath}`);
  }

  const outputPath = resolveOutputPath(record.outputPath);
  try {
    await assertExistingFile(outputPath);
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error(
        `The most recently recorded preview no longer exists: ${outputPath}`,
      );
    }
    throw error;
  }

  return { ...record, outputPath };
};
