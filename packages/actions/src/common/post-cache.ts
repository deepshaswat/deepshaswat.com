// Internal: no "use server" here. Whatever is written to this cache is shown to
// every visitor, so only server code may write it.
import { getRedisClient } from "@repo/db/redis";
import type { PostListType } from "./types";

// A missed or failed del() heals by itself after a day.
const CACHE_TTL_SECONDS = 60 * 60 * 24;

// "v2" leaves behind the entries of the time when a browser could write them
// and when they held the author's email.
export const countKey = (option: string): string => `v2:${option}_count`;
export const postsKey = (option: string): string => `v2:${option}_posts`;
export const contentKey = (postUrl: string): string =>
  `v2:blog_content_${postUrl}`;

async function write(key: string, value: string): Promise<void> {
  try {
    await getRedisClient().set(key, value, "EX", CACHE_TTL_SECONDS);
  } catch (error) {
    console.error(`Error writing ${key} to Redis:`, error);
  }
}

export const cachePostCount = (option: string, count: number): Promise<void> =>
  write(countKey(option), count.toString());

export const cachePosts = (
  option: string,
  posts: PostListType[],
): Promise<void> => write(postsKey(option), JSON.stringify(posts));

export const cacheBlogContent = (
  postUrl: string,
  post: unknown,
): Promise<void> => write(contentKey(postUrl), JSON.stringify(post));

export async function invalidatePostCache(postType: string): Promise<void> {
  try {
    const redis = getRedisClient();
    await redis.del(countKey(postType));
    await redis.del(postsKey(postType));
    if (postType === "articles") {
      await redis.del(postsKey("featured-posts"));
    }
  } catch (error) {
    console.error(`Error invalidating ${postType} cache:`, error);
  }
}

export async function invalidateBlogContentCache(
  postUrl: string,
): Promise<void> {
  try {
    await getRedisClient().del(contentKey(postUrl));
  } catch (error) {
    console.error("Error invalidating blog content cache:", error);
  }
}
