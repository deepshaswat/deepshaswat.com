import Redis from "ioredis";

let redisClient: Redis | null = null;

export const getRedisClient = (): Redis => {
  if (!redisClient) {
    const useTls = process.env.REDIS_TLS !== "false";

    redisClient = new Redis({
      host: process.env.REDIS_HOST || "",
      port: parseInt(process.env.REDIS_PORT || "6379", 10),
      username: process.env.REDIS_USERNAME || "",
      password: process.env.REDIS_PASSWORD || "",
      ...(useTls ? { tls: {} } : {}),
      // It is a cache: give up fast and read the database instead.
      connectTimeout: 3000,
      commandTimeout: 2000,
      maxRetriesPerRequest: 1,
    });

    redisClient.on("error", (err) => {
      console.error("Redis client error:", err);
    });

    redisClient.on("connect", () => {
      // console.log("Connected to Redis");
    });
  }

  return redisClient;
};

export const closeRedisConnection = async (): Promise<void> => {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
};

export default getRedisClient;
