"use server";

// Public: visitors' browsers call these. Read only, the writers are in
// common/post-cache.ts.
import { getRedisClient } from "@repo/db/redis";
import { contentKey, countKey, postsKey } from "../common/post-cache";
import { PostListType } from "../common/types";

async function read(key: string): Promise<string | null> {
  try {
    return await getRedisClient().get(key);
  } catch (error) {
    console.error(`Error reading ${key} from Redis:`, error);
    return null;
  }
}

export async function getArticlesCount(): Promise<number | null> {
  const count = await read(countKey("articles"));
  return count ? parseInt(count) : null;
}

export async function getArticlesPosts(
  option: string,
): Promise<PostListType[] | null> {
  const posts = await read(postsKey(option));
  return posts ? JSON.parse(posts) : null;
}

export async function getBlogContent(
  postUrl: string,
): Promise<PostListType | null> {
  const post = await read(contentKey(postUrl));
  return post ? JSON.parse(post) : null;
}

export async function getNewslettersCount(): Promise<number | null> {
  const count = await read(countKey("newsletters"));
  return count ? parseInt(count) : null;
}

export async function getNewslettersPosts(): Promise<PostListType[] | null> {
  const posts = await read(postsKey("newsletters"));
  return posts ? JSON.parse(posts) : null;
}
