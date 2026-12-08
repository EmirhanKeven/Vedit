import { access, readFile } from "node:fs/promises";
import path from "node:path";
import { loadRuntimeConfig } from "@vedit/config";
import {
  InputProjectV1Schema,
  RenderJobDataV1Schema,
  TemplateRequestV1Schema,
  type RenderJobDataV1,
  type RenderJobNameV1,
  type RenderJobResultV1,
} from "@vedit/contracts";
import { Queue } from "bullmq";
import { v4 as uuidv4 } from "uuid";

import { createRedisConnection, RENDER_QUEUE_NAME } from "./connection.js";

const getInputProjectPath = (): string => {
  const config = loadRuntimeConfig();
  const selectedInputPath = process.argv[2] ?? process.env.VEDIT_INPUT_PROJECT_PATH;
  const fallbackInputPath = path.join("examples", "projects", "test-project.json");
  const inputPath = selectedInputPath && selectedInputPath.trim().length > 0
    ? selectedInputPath.trim()
    : fallbackInputPath;

  return path.isAbsolute(inputPath) ? inputPath : path.resolve(config.repoRoot, inputPath);
};

const loadProjectInputFromJson = async (): Promise<RenderJobDataV1["input"]> => {
  const inputProjectPath = getInputProjectPath();

  try {
    await access(inputProjectPath);
  } catch {
    throw new Error(
      `Input project JSON was not found at ${inputProjectPath}. Set VEDIT_INPUT_PROJECT_PATH or pass a path argument.`,
    );
  }

  console.log(`[producer] Using input project JSON at ${inputProjectPath}`);
  const fileContents = await readFile(inputProjectPath, "utf8");
  const parsed = JSON.parse(fileContents) as unknown;
  const project = InputProjectV1Schema.parse(parsed);

  return {
    type: "inputProject",
    project,
  };
};

const buildTemplateInput = (): RenderJobDataV1["input"] => {
  const config = loadRuntimeConfig();
  const request = TemplateRequestV1Schema.parse({
    templateId: "honored_loop_edit",
    params: {
      character: "Gojo Satoru",
      themeColor: "#6f3cff",
      autoFetchImages: false,
      textLines: ["ONE", "HONORED"],
    },
    assets: {
      music:
        "C:\\Users\\emirh\\Music\\Music\\A\\Jujutsu KaisenOpening 2 Fullã€VIVID VICEã€by Who-ya Extended(MP3_16.mp3",
      userProvidedImages: [
        path.join(config.repoRoot, "examples", "image1.png"),
        path.join(config.repoRoot, "examples", "image2.png"),
        path.join(config.repoRoot, "examples", "image3.png"),
      ],
    },
  });

  return {
    type: "templateRequest",
    request,
  };
};

const resolveInputForQueue = async (): Promise<RenderJobDataV1["input"]> => {
  return loadProjectInputFromJson();
};

export async function addRenderJob(): Promise<string> {
  const connection = createRedisConnection("producer");
  const queue = new Queue<RenderJobDataV1, RenderJobResultV1, RenderJobNameV1>(RENDER_QUEUE_NAME, {
    connection,
    defaultJobOptions: {
      removeOnComplete: 25,
      removeOnFail: 50,
    },
  });

  try {
    const jobId = uuidv4();
    const input = await resolveInputForQueue();
    const data = RenderJobDataV1Schema.parse({ input });
    const job = await queue.add("render", data, { jobId });

    console.log(`[producer] Added render job ${job.id} from ${input.type}`);
    return job.id ?? jobId;
  } finally {
    await queue.close();
    await connection.quit();
  }
}

const run = async () => {
  const jobId = await addRenderJob();
  console.log(`[producer] Enqueued test render job ${jobId}`);
};

run().catch((error: unknown) => {
  console.error("[producer] Failed to enqueue render job");
  console.error(error);
  process.exitCode = 1;
});
