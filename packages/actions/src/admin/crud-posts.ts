"use server";

import { requireAdmin } from "../common/require-admin";
import { revalidatePath } from "next/cache";

import prisma from "@repo/db/client";
import { PostListType, PostStatus, PostType } from "../common/types";
import {
  sendBroadcastNewsletter,
  sendNewsletterToIndividuals,
} from "../common/resend";
import {
  invalidatePostCache,
  invalidateBlogContentCache,
} from "../common/post-cache";

// Normalize a comma-separated SEO keywords string: trim whitespace around each
// keyword and drop empty entries, so values like "a ,  b ," persist as "a, b".
function normalizeKeywords(keywords: string | undefined | null): string {
  if (!keywords) return "";
  return keywords
    .split(",")
    .map((keyword) => keyword.trim())
    .filter((keyword) => keyword.length > 0)
    .join(", ");
}

async function createPost(data: PostType) {
  await requireAdmin();
  try {
    const existingPost = await prisma.post.findUnique({
      where: { postUrl: data.postUrl },
    });

    if (existingPost) {
      console.log("Post URL already exists");
      return { error: "Post URL already exists" };
    }

    const newPost = await prisma.post.create({
      data: {
        title: data.title,
        content: data.content,
        postUrl: data.postUrl,
        publishDate: data.publishDate || undefined,
        excerpt: data.excerpt,
        featured: data.featured,
        featureImage: data.featureImage,
        author: {
          connect: { id: data.authorId },
        },
        metadataTitle: data.metaData.title,
        metadataDescription: data.metaData.description,
        metadataImageUrl: data.metaData.imageUrl,
        metadataKeywords: normalizeKeywords(data.metaData.keywords),
        metadataAuthorName: data.metaData.authorName,
        metadataCanonicalUrl: data.metaData.canonicalUrl,
        metadataOgTitle: data.metaData.ogTitle,
        metadataOgDescription: data.metaData.ogDescription,
        metadataOgImage: data.metaData.ogImage,
        metadataTwitterCard: data.metaData.twitterCard,
        metadataTwitterTitle: data.metaData.twitterTitle,
        metadataTwitterDescription: data.metaData.twitterDescription,
        metadataTwitterImage: data.metaData.twitterImage,
      },
    });

    if (data.tags && data.tags.length > 0) {
      await prisma.tagOnPost.createMany({
        data: data.tags.map((tag) => ({
          postId: newPost.id,
          tagId: tag.id,
        })),
      });
    }

    const updatedPost = await prisma.post.findUnique({
      where: { id: newPost.id },
      include: { tags: true },
    });

    if (updatedPost?.status === "PUBLISHED") {
      if (updatedPost.isNewsletter) {
        revalidatePath("/newsletter");
        await invalidatePostCache("newsletters");
        // Also invalidate the articles list so a reclassified post doesn't linger there.
        await invalidatePostCache("articles");
      } else {
        revalidatePath("/articles");
        await invalidatePostCache("articles");
        // Also invalidate the newsletters list so a reclassified post doesn't linger there.
        await invalidatePostCache("newsletters");
      }
      await invalidateBlogContentCache(updatedPost.postUrl);
    }

    return { post: updatedPost, success: true };
  } catch (error) {
    console.error("Error creating post:", error);
    return { error: "Error creating post" };
  }
}

async function updatePost(data: PostType, postId: string) {
  await requireAdmin();
  const post: PostType = {
    title: data.title,
    content: data.content,
    postUrl: data.postUrl,
    publishDate: data.publishDate
      ? new Date(data.publishDate.toString())
      : null,
    excerpt: data.excerpt,
    featured: data.featured,
    featureImage: data.featureImage,
    tags: data.tags,
    authorId: data.authorId,
    metaData: {
      title: data.metaData.title,
      description: data.metaData.description,
      imageUrl: data.metaData.imageUrl,
      keywords: data.metaData.keywords,
      authorName: data.metaData.authorName,
      canonicalUrl: data.metaData.canonicalUrl,
      ogTitle: data.metaData.ogTitle,
      ogDescription: data.metaData.ogDescription,
      ogImage: data.metaData.ogImage,
      twitterCard: data.metaData.twitterCard,
      twitterTitle: data.metaData.twitterTitle,
      twitterDescription: data.metaData.twitterDescription,
      twitterImage: data.metaData.twitterImage,
    },
  };

  try {
    const existingPost = await prisma.post.findUnique({
      where: {
        postUrl: post.postUrl,
        NOT: {
          id: postId,
        },
      },
    });

    if (existingPost) {
      console.log("Post URL already exists");
      return { error: "Post URL already exists" };
    }

    // Capture the current slug before updating so we can invalidate the OLD
    // url's cache if the slug changes below.
    const currentPost = await prisma.post.findUnique({
      where: { id: postId },
      select: { postUrl: true },
    });
    const oldPostUrl = currentPost?.postUrl;

    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: {
        title: post.title,
        content: post.content,
        postUrl: post.postUrl,
        publishDate: post.publishDate || undefined,
        excerpt: post.excerpt,
        featured: post.featured,
        featureImage: post.featureImage,
        author: {
          connect: { id: post.authorId },
        },
        metadataTitle: post.metaData.title,
        metadataDescription: post.metaData.description,
        metadataImageUrl: post.metaData.imageUrl,
        metadataKeywords: normalizeKeywords(post.metaData.keywords),
        metadataAuthorName: post.metaData.authorName,
        metadataCanonicalUrl: post.metaData.canonicalUrl,
        metadataOgTitle: post.metaData.ogTitle,
        metadataOgDescription: post.metaData.ogDescription,
        metadataOgImage: post.metaData.ogImage,
        metadataTwitterCard: post.metaData.twitterCard,
        metadataTwitterTitle: post.metaData.twitterTitle,
        metadataTwitterDescription: post.metaData.twitterDescription,
        metadataTwitterImage: post.metaData.twitterImage,
      },
    });

    // After the update, so that a failed save leaves the old tags in place.
    await prisma.tagOnPost.deleteMany({
      where: { postId },
    });
    if (post.tags && post.tags.length > 0) {
      await prisma.tagOnPost.createMany({
        data: post.tags.map((tag) => ({
          postId: updatedPost.id,
          tagId: tag.id,
        })),
      });
    }

    const finalUpdatedPost = await prisma.post.findUnique({
      where: { id: updatedPost.id },
      include: { tags: true },
    });

    if (finalUpdatedPost?.status === "PUBLISHED") {
      if (finalUpdatedPost.isNewsletter) {
        revalidatePath("/newsletter");
        await invalidatePostCache("newsletters");
        // Also invalidate the articles list so a reclassified post doesn't linger there.
        await invalidatePostCache("articles");
      } else {
        revalidatePath("/articles");
        await invalidatePostCache("articles");
        // Also invalidate the newsletters list so a reclassified post doesn't linger there.
        await invalidatePostCache("newsletters");
      }
      revalidatePath(`/${finalUpdatedPost.postUrl}`);
      await invalidateBlogContentCache(finalUpdatedPost.postUrl);
    }

    // If the slug changed, invalidate the OLD url so stale content doesn't
    // linger at the previous path.
    if (oldPostUrl && oldPostUrl !== updatedPost.postUrl) {
      await invalidateBlogContentCache(oldPostUrl);
      revalidatePath(`/${oldPostUrl}`);
    }

    return { post: finalUpdatedPost, success: true };
  } catch (error) {
    console.error("Error updating post:", error);
    return { error: "Error updating post" };
  }
}

// For autosave. It writes nothing when the post is no longer a draft or when a
// newer version is stored, such as from another tab. It refreshes no page, or the
// open editor would lose what is typed meanwhile.
export async function saveDraft({
  postId,
  title,
  content,
  knownVersion,
}: {
  postId: string;
  title: string;
  content: string;
  knownVersion: Date;
}): Promise<{ savedAt: Date | null }> {
  await requireAdmin();
  const savedAt = new Date();
  const { count } = await prisma.post.updateMany({
    where: { id: postId, status: "DRAFT", updatedAt: knownVersion },
    data: { title, content, updatedAt: savedAt },
  });
  return { savedAt: count === 1 ? savedAt : null };
}

async function publishPost(
  postId: string,
  publishDate: Date,
  scheduleType: string,
  publishType: string,
  post: PostListType,
  markdown: string,
  // Leave it out to email every subscriber
  recipients?: string[],
) {
  await requireAdmin();

  if (publishType === "newsletter" && recipients) {
    if (recipients.length === 0) {
      return { error: "Choose at least one person" };
    }
    if (scheduleType !== "now") {
      return { error: "Mail to single people can't be scheduled" };
    }
  }

  let mailError: string | undefined;
  let data = {};
  if (publishType === "newsletter" && scheduleType === "now") {
    data = {
      status: "PUBLISHED",
      isNewsletter: true,
      publishDate: new Date(),
    };
  } else if (publishType === "newsletter" && scheduleType === "later") {
    data = {
      status: "SCHEDULED",
      publishDate: publishDate,
      isNewsletter: true,
    };
  } else if (publishType === "blog" && scheduleType === "now") {
    data = {
      status: "PUBLISHED",
      isNewsletter: false,
      publishDate: new Date(),
    };
  } else if (publishType === "blog" && scheduleType === "later") {
    data = {
      status: "SCHEDULED",
      publishDate: publishDate,
      isNewsletter: false,
    };
  }

  try {
    const updatedPost = await prisma.post.update({
      where: { id: postId },
      data: data,
    });

    if (publishType === "newsletter") {
      const sent = recipients
        ? await sendNewsletterToIndividuals({
            post: { ...post, isNewsletter: true, status: PostStatus.PUBLISHED },
            markdown,
            emails: recipients,
          })
        : await sendBroadcastNewsletter({ post, sendData: data, markdown });
      if ("error" in sent) {
        mailError = sent.error;
      }
    }

    if (updatedPost.status === "PUBLISHED") {
      if (publishType === "newsletter") {
        revalidatePath("/newsletter");
        await invalidatePostCache("newsletters");
        // Also invalidate the articles list so a reclassified post doesn't linger there.
        await invalidatePostCache("articles");
      } else {
        revalidatePath("/articles");
        await invalidatePostCache("articles");
        // Also invalidate the newsletters list so a reclassified post doesn't linger there.
        await invalidatePostCache("newsletters");
      }
      revalidatePath(`/${updatedPost.postUrl}`);
      await invalidateBlogContentCache(updatedPost.postUrl);
    }

    if (mailError) {
      return {
        error: `The post is saved, but no email went out. ${mailError}`,
      };
    }
    return { success: true };
  } catch (error) {
    console.error("Error publishing post:", error);
    return { error: "Error publishing post" };
  }
}

// Revert a post from PUBLISHED/SCHEDULED back to DRAFT and refresh all affected caches.
export async function unpublishPost(postId: string) {
  await requireAdmin();
  try {
    const existing = await prisma.post.findUnique({
      where: { id: postId },
      select: { status: true, postUrl: true },
    });

    if (!existing) {
      return { error: "Post not found" };
    }

    if (existing.status === "DELETED") {
      return { error: "Cannot unpublish a deleted post" };
    }

    const post = await prisma.post.update({
      where: { id: postId },
      data: { status: "DRAFT" },
      include: { tags: true, author: true },
    });

    await invalidatePostCache("articles");
    await invalidatePostCache("newsletters");
    await invalidateBlogContentCache(existing.postUrl);
    revalidatePath("/articles");
    revalidatePath("/newsletter");
    revalidatePath(`/${existing.postUrl}`);

    return { post };
  } catch (error) {
    console.error("Error unpublishing post:", error);
    return { error: "Error unpublishing post" };
  }
}

export { createPost, updatePost, publishPost };
