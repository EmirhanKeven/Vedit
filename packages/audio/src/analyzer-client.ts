import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import { loadRuntimeConfig } from "@vedit/config";
import { BeatMapV1Schema, type BeatMapV1 } from "@vedit/contracts";

const execFileAsync = promisify(execFile);

export async function analyzeAudio(audioFilePath: string): Promise<BeatMapV1> {
  const config = loadRuntimeConfig();
  const resolvedAudioPath = path.resolve(audioFilePath);
  const args = [config.python.analyzeScriptPath, "--file", resolvedAudioPath];

  console.log("[audio] Running Python analyzer", {
    executable: config.python.executable,
    analyzeScriptPath: config.python.analyzeScriptPath,
    audioFilePath: resolvedAudioPath,
    command: [config.python.executable, ...args],
  });

  try {
    const { stdout } = await execFileAsync(config.python.executable, args, {
      windowsHide: true,
      env: process.env,
      maxBuffer: 10 * 1024 * 1024,
    });

    const parsed = JSON.parse(stdout);
    return BeatMapV1Schema.parse(parsed);
  } catch (error) {
    const maybeNodeError = error as (NodeJS.ErrnoException & { stderr?: string }) | undefined;
    const stderr = maybeNodeError?.stderr?.trim();

    throw new Error(
      `Failed to analyze audio "${resolvedAudioPath}" using ${config.python.executable} ${args
        .map((arg) => `"${arg}"`)
        .join(" ")}: ${String(
        stderr && stderr.length > 0 ? stderr : maybeNodeError?.message ?? error,
      )}`,
    );
  }
}
