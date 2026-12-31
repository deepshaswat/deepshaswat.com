"use server";

import { requireAdmin } from "../common/require-admin";
import prisma from "@repo/db/client";
import {
  cacheBlogContent,
  cachePostCount,
  cachePosts,
} from "../common/post-cache";
import { PostListType, PostStatus } from "../common/types";

// The public readers leave out the author's email, Clerk id and role.
const PUBLIC_AUTHOR = {
  select: { id: true, name: true, imageUrl: true },
} as const;

async function cachedList(option: string, posts: PostListType[]) {
  if (posts.length > 0) {
    await cachePosts(option, posts);
  }
  return posts;
}

const splitAndCapitalize = (item: string) => {
  const [firstWord] = item.split("-");
  return firstWord.toUpperCase();
};

export async function fetchAllPostsCount(
  postOption: string,
  tagOption: string,
) {
  await requireAdmin();
  // modify for based on postOption and tagOption
  if (postOption === "all-posts") {
    const posts = await prisma.post.count();
    return posts;
  } else if (postOption === "featured-posts") {
    const posts = await prisma.post.count({
      where: {
        featured: true,
      },
    });
    return posts;
  } else if (postOption === "newsletters") {
    const posts = await prisma.post.count({
      where: {
        isNewsletter: true,
      },
    });
    return posts;
  } else if (postOption === "articles") {
    const posts = await prisma.post.count({
      where: {
        status: "PUBLISHED",
        isNewsletter: false,
      },
    });
    return posts;
  } else {
    const posts = await prisma.post.count({
      where: {
        status: splitAndCapitalize(postOption) as PostStatus,
      },
    });
    return posts;
  }
}

export async function fetchPublishedPostsCount(postOption: string) {
  // modify for based on postOption and tagOption
  if (postOption === "all-posts") {
    const posts = await prisma.post.count({ where: { status: "PUBLISHED" } });
    return posts;
  } else if (postOption === "featured-posts") {
    const posts = await prisma.post.count({
      where: {
        featured: true,
        status: "PUBLISHED",
      },
    });
    return posts;
  } else if (postOption === "newsletters") {
    const posts = await prisma.post.count({
      where: {
        isNewsletter: true,
        status: "PUBLISHED",
      },
    });
    await cachePostCount("newsletters", posts);
    return posts;
  } else if (postOption === "articles") {
    const posts = await prisma.post.count({
      where: {
        status: "PUBLISHED",
        isNewsletter: false,
      },
    });
    await cachePostCount("articles", posts);
    return posts;
  }
  return 0;
}

export async function fetchAllPosts(
  postOption: string,
  tagOption: string,
  pageNumber: number,
) {
  await requireAdmin();
  const pageSize = 10;
  const offset = pageNumber * pageSize;

  if (postOption === "all-posts") {
    const posts = await prisma.post.findMany({
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: true,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  } else if (postOption === "featured-posts") {
    const posts = await prisma.post.findMany({
      where: {
        featured: true,
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: true,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  } else if (postOption === "newsletters") {
    const posts = await prisma.post.findMany({
      where: {
        isNewsletter: true,
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: true,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  } else if (postOption === "articles") {
    const posts = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        isNewsletter: false,
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: true,
      },
      orderBy: {
        publishDate: "desc",
      },
    });
    return posts as PostListType[];
  } else {
    const posts = await prisma.post.findMany({
      where: {
        status: splitAndCapitalize(postOption) as PostStatus,
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: true,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  }
}

export async function fetchPublishedPosts(postOption: string) {
  if (postOption === "featured-posts") {
    const posts = await prisma.post.findMany({
      where: {
        featured: true,
        status: "PUBLISHED",
        isNewsletter: false,
      },
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return cachedList(postOption, posts as PostListType[]);
  } else if (postOption === "newsletters") {
    const posts = await prisma.post.findMany({
      where: {
        isNewsletter: true,
        status: "PUBLISHED",
      },
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return cachedList(postOption, posts as PostListType[]);
  } else if (postOption === "articles") {
    const posts = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        isNewsletter: false,
      },
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });
    return cachedList(postOption, posts as PostListType[]);
  }
  return [];
}
export async function fetchPublishedPostsPaginated(
  postOption: string,
  pageNumber: number,
) {
  const pageSize = 10;
  const offset = pageNumber * pageSize;

  if (postOption === "featured-posts") {
    const posts = await prisma.post.findMany({
      where: {
        featured: true,
        status: "PUBLISHED",
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  } else if (postOption === "newsletters") {
    const posts = await prisma.post.findMany({
      where: {
        isNewsletter: true,
        status: "PUBLISHED",
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });

    return posts as PostListType[];
  } else if (postOption === "articles") {
    const posts = await prisma.post.findMany({
      where: {
        status: "PUBLISHED",
        isNewsletter: false,
      },
      skip: offset,
      take: pageSize,
      include: {
        tags: true,
        author: PUBLIC_AUTHOR,
      },
      orderBy: {
        publishDate: "desc",
      },
    });
    return posts as PostListType[];
  }
  return [];
}

export async function fetchPostById(id: string) {
  await requireAdmin();
  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      tags: true,
      author: true,
    },
  });

  return post;
}

export async function fetchPostByPostUrl(postUrl: string) {
  // Public web reader: only expose PUBLISHED posts. Use findFirst because status is non-unique
  // (findUnique rejects non-unique fields in where); returns null for drafts/scheduled/archived/deleted.
  const post = await prisma.post.findFirst({
    where: { postUrl, status: "PUBLISHED" },
    include: {
      tags: true,
      author: PUBLIC_AUTHOR,
    },
  });

  if (post) {
    await cacheBlogContent(postUrl, post);
  }
  return post;
}
