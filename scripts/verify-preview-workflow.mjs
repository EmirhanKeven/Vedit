import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, unlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  readSuccessfulPreview,
  recordSuccessfulPreview,
} from "./preview-record.mjs";

const temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "vedit-preview-record-"));
const outputPath = path.join(temporaryRoot, "folder with spaces", "preview.mp4");
const recordPath = path.join(temporaryRoot, "runtime", "latest.json");

try {
  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, "");

  const recorded = await recordSuccessfulPreview({
    outputPath,
    durationSec: 38,
    fixtureName: "fixture with spaces",
    recordPath,
  });
  assert.equal(path.isAbsolute(recorded.outputPath), true);

  const originalCwd = process.cwd();
  process.chdir(os.tmpdir());
  try {
    const resolved = await readSuccessfulPreview({ recordPath });
    assert.equal(resolved.outputPath, path.normalize(outputPath));
    assert.equal(resolved.durationSec, 38);
  } finally {
    process.chdir(originalCwd);
  }

  await unlink(outputPath);
  await assert.rejects(
    () => readSuccessfulPreview({ recordPath }),
    /no longer exists/i,
  );
  await assert.rejects(
    () =>
      readSuccessfulPreview({
        recordPath: path.join(temporaryRoot, "missing.json"),
      }),
    /no successful preview render has been recorded/i,
  );
} finally {
  await rm(temporaryRoot, { recursive: true, force: true });
}

console.log("preview-workflow-verification-ok");
