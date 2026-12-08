import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadDotenv } from "dotenv";

import {
  getEnvInteger,
  getEnvString,
  getOptionalEnvString,
} from "./env.js";

export type VeditEnvironment = "development" | "production" | "test";

export type RuntimeConfig = {
  env: VeditEnvironment;
  repoRoot: string;
  workspaceRoot: string;
  outputRoot: string;
  cacheRoot: string;
  redis: {
    host: string;
    port: number;
    password?: string;
    db?: number;
  };
  queues: {
    render: string;
  };
  python: {
    executable: string;
    analyzeScriptPath: string;
  };
  render: {
    browserExecutable?: string;
    concurrency: number;
    compositionId: string;
  };
};

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const defaultRepoRoot = path.resolve(__dirname, "../../..");
let dotenvInitialized = false;
let runtimeConfigLogged = false;

const resolveFromRepoRoot = (repoRoot: string, value: string): string => {
  return path.isAbsolute(value) ? value : path.resolve(repoRoot, value);
};

const parseEnvironment = (value: string): VeditEnvironment => {
  if (value === "development" || value === "production" || value === "test") {
    return value;
  }

  throw new Error(`VEDIT_ENV must be one of: development, production, test. Received "${value}".`);
};

const initializeDotenv = (): void => {
  if (dotenvInitialized) {
    return;
  }

  const configuredRepoRoot = process.env.VEDIT_REPO_ROOT;
  const dotenvRoot =
    configuredRepoRoot && configuredRepoRoot.trim().length > 0
      ? configuredRepoRoot.trim()
      : defaultRepoRoot;
  const dotenvPath = path.join(dotenvRoot, ".env");
  const result = loadDotenv({
    path: dotenvPath,
    override: false,
  });

  dotenvInitialized = true;

  if (process.env.VEDIT_DEBUG_CONFIG === "1") {
    if (result.error) {
      console.warn(`[config] .env not loaded from ${dotenvPath}: ${result.error.message}`);
    } else {
      console.log(`[config] .env loaded from ${dotenvPath}`);
    }
  }
};

export const loadRuntimeConfig = (): RuntimeConfig => {
  initializeDotenv();

  const repoRoot = resolveFromRepoRoot(
    defaultRepoRoot,
    getEnvString("VEDIT_REPO_ROOT", defaultRepoRoot),
  );
  const env = parseEnvironment(getEnvString("VEDIT_ENV", "development"));
  const redisPassword = getOptionalEnvString("VEDIT_REDIS_PASSWORD");
  const redisDb = getOptionalEnvString("VEDIT_REDIS_DB")
    ? getEnvInteger("VEDIT_REDIS_DB", 0)
    : undefined;
  const browserExecutable = getOptionalEnvString("VEDIT_BROWSER_EXECUTABLE");

  const runtimeConfig: RuntimeConfig = {
    env,
    repoRoot,
    workspaceRoot: resolveFromRepoRoot(
      repoRoot,
      getEnvString("VEDIT_WORKSPACE_ROOT", "runtime/workspaces"),
    ),
    outputRoot: resolveFromRepoRoot(
      repoRoot,
      getEnvString("VEDIT_OUTPUT_ROOT", "runtime/outputs"),
    ),
    cacheRoot: resolveFromRepoRoot(
      repoRoot,
      getEnvString("VEDIT_CACHE_ROOT", "runtime/cache"),
    ),
    redis: {
      host: getEnvString("VEDIT_REDIS_HOST", "127.0.0.1"),
      port: getEnvInteger("VEDIT_REDIS_PORT", 6379),
      ...(redisPassword ? { password: redisPassword } : {}),
      ...(redisDb !== undefined ? { db: redisDb } : {}),
    },
    queues: {
      render: getEnvString("VEDIT_RENDER_QUEUE_NAME", "vedit.render.v1"),
    },
    python: {
      executable: getEnvString("VEDIT_PYTHON_EXECUTABLE", "python"),
      analyzeScriptPath: resolveFromRepoRoot(
        repoRoot,
        getEnvString("VEDIT_ANALYZE_SCRIPT_PATH", "apps/intelligence/src/analyze.py"),
      ),
    },
    render: {
      ...(browserExecutable ? { browserExecutable } : {}),
      concurrency: getEnvInteger("VEDIT_RENDER_CONCURRENCY", 1),
      compositionId: getEnvString("VEDIT_COMPOSITION_ID", "VeditComposition"),
    },
  };

  if (process.env.VEDIT_DEBUG_CONFIG === "1" && !runtimeConfigLogged) {
    runtimeConfigLogged = true;
    console.log("[config] Runtime config resolved", {
      env: runtimeConfig.env,
      repoRoot: runtimeConfig.repoRoot,
      workspaceRoot: runtimeConfig.workspaceRoot,
      outputRoot: runtimeConfig.outputRoot,
      cacheRoot: runtimeConfig.cacheRoot,
      redis: {
        host: runtimeConfig.redis.host,
        port: runtimeConfig.redis.port,
        db: runtimeConfig.redis.db,
        hasPassword: Boolean(runtimeConfig.redis.password),
      },
      queues: runtimeConfig.queues,
      python: runtimeConfig.python,
      render: runtimeConfig.render,
    });
  }

  return runtimeConfig;
};
