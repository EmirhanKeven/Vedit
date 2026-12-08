import { compile } from "@vedit/compiler";
import { loadRuntimeConfig } from "@vedit/config";
import { stageRenderProjectAssets } from "@vedit/assets";
import {
  RenderJobDataV1Schema,
  type RenderJobDataV1,
  type RenderJobNameV1,
  type RenderJobResultV1,
} from "@vedit/contracts";
import { Worker } from "bullmq";
import { renderVideo } from "render-core";
import { WorkspaceManager } from "render-core/workspace";

import { createRedisConnection, RENDER_QUEUE_NAME } from "./connection.js";

const config = loadRuntimeConfig();
const connection = createRedisConnection("worker");

export const worker = new Worker<RenderJobDataV1, RenderJobResultV1, RenderJobNameV1>(
  RENDER_QUEUE_NAME,
  async (job) => {
    if (!job.id) {
      throw new Error("BullMQ job.id is missing. Producer must provide a UUID jobId.");
    }

    const jobData = RenderJobDataV1Schema.parse(job.data);
    const project = await compile(jobData.input);
    const workspace = new WorkspaceManager(job.id);

    await workspace.createWorkspace();
    await job.updateProgress(1);

    const stagedAssets = await stageRenderProjectAssets({
      project,
      workspacePath: workspace.workspacePath,
      cacheRoot: config.cacheRoot,
    });
    console.log(`[worker] Staged assets for job ${job.id}: ${stagedAssets.manifestPath}`);
    await job.updateProgress(2);

    const finalVideoPath = await renderVideo(stagedAssets.project, workspace.getOutputPath(), async (progress) => {
      await job.updateProgress(progress);
    });

    await job.updateProgress(100);
    return finalVideoPath;
  },
  {
    connection,
    concurrency: config.render.concurrency,
  },
);

worker.on("completed", (job, result) => {
  console.log(`[worker] Job ${job.id} completed: ${result}`);
});

worker.on("failed", (job, error) => {
  console.error(`[worker] Job ${job?.id ?? "unknown"} failed`);
  console.error(error);
});

const shutdown = async () => {
  console.log("[worker] Shutting down worker");
  await worker.close();
  await connection.quit();
  process.exit(0);
};

process.once("SIGINT", () => {
  void shutdown();
});

process.once("SIGTERM", () => {
  void shutdown();
});
