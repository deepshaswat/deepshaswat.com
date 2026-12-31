"use server";

import { requireAdmin } from "../common/require-admin";
import prisma from "@repo/db/client";

export interface EmailAnalyticsOverview {
  totalSent: number;
  totalDelivered: number;
  totalOpened: number;
  totalClicked: number;
  totalBounced: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
}

export interface NewsletterPerformance {
  postId: string;
  postTitle: string;
  sentAt: Date;
  totalSent: number;
  delivered: number;
  opened: number;
  uniqueOpens: number;
  clicked: number;
  bounced: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
}

/**
 * Fetch overall email analytics
 */
export async function fetchEmailAnalyticsOverview(): Promise<EmailAnalyticsOverview> {
  await requireAdmin();
  const [sent, delivered, opened, clicked, bounced] = await Promise.all([
    prisma.emailSend.count(),
    prisma.emailSend.count({
      where: { status: { in: ["DELIVERED", "OPENED", "CLICKED"] } },
    }),
    prisma.emailSend.count({
      where: { status: { in: ["OPENED", "CLICKED"] } },
    }),
    prisma.emailSend.count({ where: { status: "CLICKED" } }),
    prisma.emailSend.count({ where: { status: "BOUNCED" } }),
  ]);

  const totalSent = sent || 1; // Prevent division by zero

  return {
    totalSent: sent,
    totalDelivered: delivered,
    totalOpened: opened,
    totalClicked: clicked,
    totalBounced: bounced,
    deliveryRate: (delivered / totalSent) * 100,
    openRate: (opened / totalSent) * 100,
    clickRate: (clicked / totalSent) * 100,
    bounceRate: (bounced / totalSent) * 100,
  };
}

/**
 * Fetch newsletter performance for a specific post
 */
export async function fetchNewsletterPerformance(
  postId: string,
): Promise<NewsletterPerformance | null> {
  await requireAdmin();
  const post = await prisma.post.findUnique({
    where: { id: postId },
    include: {
      emailSends: {
        include: {
          recipients: true,
        },
      },
    },
  });

  if (!post || post.emailSends.length === 0) {
    return null;
  }

  const primarySend = post.emailSends[0];
  const totalSent = post.emailsSent || 1;

  return {
    postId: post.id,
    postTitle: post.title,
    sentAt: primarySend.sentAt,
    totalSent: post.emailsSent,
    delivered: post.emailsDelivered,
    opened: post.emailsOpened,
    uniqueOpens: post.uniqueOpens,
    clicked: primarySend.recipients.filter((r) => r.clicked).length,
    bounced: primarySend.recipients.filter((r) => r.bounced).length,
    deliveryRate: (post.emailsDelivered / totalSent) * 100,
    openRate: (post.uniqueOpens / totalSent) * 100,
    clickRate:
      (primarySend.recipients.filter((r) => r.clicked).length / totalSent) *
      100,
  };
}

/**
 * Fetch all newsletter performances
 */
export async function fetchAllNewsletterPerformances(): Promise<
  NewsletterPerformance[]
> {
  await requireAdmin();
  const posts = await prisma.post.findMany({
    where: {
      isNewsletter: true,
      emailsSent: { gt: 0 },
    },
    include: {
      emailSends: {
        include: {
          recipients: true,
        },
        take: 1,
        orderBy: { sentAt: "desc" },
      },
    },
    orderBy: { publishDate: "desc" },
  });

  return posts
    .filter((post) => post.emailSends.length > 0)
    .map((post) => {
      const primarySend = post.emailSends[0];
      const totalSent = post.emailsSent || 1;

      return {
        postId: post.id,
        postTitle: post.title,
        sentAt: primarySend.sentAt,
        totalSent: post.emailsSent,
        delivered: post.emailsDelivered,
        opened: post.emailsOpened,
        uniqueOpens: post.uniqueOpens,
        clicked: primarySend.recipients.filter((r) => r.clicked).length,
        bounced: primarySend.recipients.filter((r) => r.bounced).length,
        deliveryRate: (post.emailsDelivered / totalSent) * 100,
        openRate: (post.uniqueOpens / totalSent) * 100,
        clickRate:
          (primarySend.recipients.filter((r) => r.clicked).length / totalSent) *
          100,
      };
    });
}
