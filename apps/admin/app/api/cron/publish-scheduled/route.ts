import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import prisma from "@repo/db/client";
import {
  invalidatePostCache,
  invalidateBlogContentCache,
} from "@repo/actions/server";

// Mark this route as dynamic
export const dynamic = "force-dynamic";

// Logging helper for cron job - intentionally using console for server-side logging
const cronLog = (message: string): void => {
  // eslint-disable-next-line no-console -- Cron jobs need server-side logging
  console.log(`[CRON:PUBLISH] ${message}`);
};

const cronError = (message: string, err?: unknown): void => {
  // eslint-disable-next-line no-console -- Cron jobs need server-side logging
  console.error(`[CRON:PUBLISH:ERROR] ${message}`, err ?? "");
};

export async function GET(request: Request): Promise<NextResponse> {
  // Authenticate the way Vercel Cron does: reject anything missing the shared secret.
  // Without the secret set, "Bearer undefined" must not open the door.
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  try {
    cronLog("Starting scheduled post publishing check...");

    // Get current time in UTC
    const now = new Date();
    const utcNow = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate(),
        now.getUTCHours(),
        now.getUTCMinutes(),
        now.getUTCSeconds(),
      ),
    );

    cronLog(`Current UTC time: ${utcNow.toISOString()}`);
    cronLog(`Current Local time: ${now.toString()}`);

    // Find all scheduled posts where publishDate is in the past.
    // Select postUrl + isNewsletter so their caches can be invalidated below.
    const postsToPublish = await prisma.post.findMany({
      where: {
        status: "SCHEDULED",
        publishDate: {
          lte: utcNow,
        },
      },
      select: {
        id: true,
        postUrl: true,
        isNewsletter: true,
      },
    });

    cronLog(`Found ${postsToPublish.length} posts to publish`);

    if (postsToPublish.length > 0) {
      const updateResult = await prisma.post.updateMany({
        where: {
          id: {
            in: postsToPublish.map((post) => post.id),
          },
          status: "SCHEDULED",
        },
        data: {
          status: "PUBLISHED",
        },
      });

      // Invalidate caches so newly-published posts actually appear on the site.
      await invalidatePostCache("articles");
      await invalidatePostCache("newsletters");
      await Promise.all(
        postsToPublish.map((post) => invalidateBlogContentCache(post.postUrl)),
      );
      postsToPublish.forEach((post) => {
        revalidatePath(`/${post.postUrl}`);
      });
      revalidatePath("/articles");
      revalidatePath("/newsletter");

      cronLog(`Successfully published ${updateResult.count} scheduled posts`);
      return NextResponse.json({
        success: true,
        message: `Published ${updateResult.count} posts`,
        count: updateResult.count,
      });
    }
    cronLog("No scheduled posts found to publish");
    return NextResponse.json({
      success: false,
      message: `No posts to publish`,
    });
  } catch (err) {
    cronError("Failed to publish scheduled posts", err);
    return NextResponse.json(
      { error: "Failed to publish scheduled posts" },
      { status: 500 },
    );
  }
}
