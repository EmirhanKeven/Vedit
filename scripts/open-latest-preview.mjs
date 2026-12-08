import { spawn } from "node:child_process";

import { readSuccessfulPreview } from "./preview-record.mjs";

const getOpenCommand = (outputPath) => {
  if (process.platform === "win32") {
    return {
      command: "cmd.exe",
      args: ["/d", "/s", "/c", "start", "", outputPath],
    };
  }
  if (process.platform === "darwin") {
    return { command: "open", args: [outputPath] };
  }
  if (process.platform === "linux") {
    return { command: "xdg-open", args: [outputPath] };
  }
  throw new Error(`Opening previews is not supported on ${process.platform}.`);
};

const launchDetached = async (command, args) => {
  const child = spawn(command, args, {
    detached: true,
    stdio: "ignore",
    windowsHide: true,
  });

  await new Promise((resolve, reject) => {
    child.once("spawn", resolve);
    child.once("error", reject);
  });
  child.unref();
};

try {
  const preview = await readSuccessfulPreview();
  const opener = getOpenCommand(preview.outputPath);
  await launchDetached(opener.command, opener.args);
  console.log(
    `[preview] Opening ${preview.outputPath} (${preview.durationSec.toFixed(2)}s)`,
  );
} catch (error) {
  console.error(`[preview] ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
