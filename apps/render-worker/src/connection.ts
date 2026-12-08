import { loadRuntimeConfig } from "@vedit/config";
import { Redis } from "ioredis";

export const RENDER_QUEUE_NAME = loadRuntimeConfig().queues.render;

export const createRedisConnection = (label: string) => {
  const config = loadRuntimeConfig();
  const connection = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    ...(config.redis.password ? { password: config.redis.password } : {}),
    ...(config.redis.db !== undefined ? { db: config.redis.db } : {}),
    maxRetriesPerRequest: null,
  });

  connection.on("connect", () => {
    console.log(`[${label}] Connected to Redis at redis://${config.redis.host}:${config.redis.port}`);
  });

  connection.on("error", (error: unknown) => {
    console.error(`[${label}] Redis connection error`);
    console.error(error);
  });

  return connection;
};
