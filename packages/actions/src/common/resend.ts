"use server";

import { Resend } from "resend";
import { EmailTemplate, NewsletterTemplate } from "./email-template";
import { PostListType } from "./types";
import { createEmailSendRecord } from "../admin/email-analytics";
import prisma from "@repo/db/client";

const resendApiKey = process.env.RESEND_API_KEY;

if (!resendApiKey) {
  throw new Error("RESEND_API_KEY is not defined in environment variables");
}

const resend = new Resend(resendApiKey);
const audience = process.env.RESEND_AUDIENCE_ID;

if (!audience) {
  throw new Error("RESEND_AUDIENCE_ID is not defined in environment variables");
}

const audienceId = audience;

export const sendEmail = async (
  name: string,
  email: string,
  message: string,
) => {
  const { data, error } = await resend.emails.send({
    from: "Shaswat Deep <contact@mail.deepshaswat.com>",
    to: "hi@deepshaswat.com",
    subject: "Email from: " + name,
    replyTo: email,
    react: EmailTemplate({ name, email, message }),
  });

  if (error) {
    console.log(error);
    return {
      error: "Something went wrong!",
    };
  }

  return {
    success: "Message sent!",
    data: data,
  };
};

interface SendNewsletterProps {
  post: PostListType;
  sendData: any;
  markdown: string;
}

export const sendNewsletter = async ({
  post,
  sendData,
  markdown,
}: SendNewsletterProps) => {
  let sendDate;
  if (sendData.status === "PUBLISHED") {
    // Fix: 100*60 ms was only 6s; schedule 1 minute out so the "send now" case is valid.
    sendDate = new Date(Date.now() + 60 * 1000).toISOString();
  } else {
    sendDate = new Date(sendData.publishDate).toISOString();
  }

  try {
    const { data, error } = await resend.emails.send({
      from: "Shaswat Deep <contact@mail.deepshaswat.com>",
      to: "deepshaswat@gmail.com",
      replyTo: "hi@deepshaswat.com",
      subject: post.title,
      react: NewsletterTemplate({ post, markdown }),
      headers: {
        "List-Unsubscribe": "<https://www.deepshaswat.com/unsubscribe>",
      },
      scheduledAt: sendDate,
    });

    if (error) {
      console.log(error);
      return {
        error: "Something went wrong!",
      };
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Error sending newsletter:", error);
    return {
      error: "Failed to send newsletter",
    };
  }
};

// TODO: Uncomment this when we have a proper audience list
export const sendBroadcastNewsletter = async ({
  post,
  sendData,
  markdown,
}: SendNewsletterProps) => {
  let sendDate;
  if (sendData.status === "PUBLISHED") {
    // Fix: 100*60 ms was only 6s; schedule 1 minute out so the "send now" case is valid.
    sendDate = new Date(Date.now() + 60 * 1000).toISOString();
  } else {
    sendDate = new Date(sendData.publishDate).toISOString();
  }

  try {
    // Fix: store the REAL subscribed-member count instead of a hardcoded 100 (audiences.get exposes no count).
    let recipientCount = 0;
    try {
      recipientCount = await prisma.member.count({
        where: { unsubscribed: false },
      });
    } catch (e) {
      console.warn("Could not count subscribed members:", e);
    }
    // Guard against 0/undefined so stored emailsSent stays a sensible analytics denominator.
    if (!recipientCount || recipientCount < 1) recipientCount = 1;

    // Resend limits the broadcast `name` field to 70 characters, so cap it.
    // The name is only an internal label in the Resend dashboard, not shown to
    // subscribers, so a hard truncation is safe.
    const broadcastName = `Newsletter: ${post.title}`.slice(0, 70);

    // Fetch the contacts from the audience list
    const { data: broadcastData, error: broadcastError } =
      await resend.broadcasts.create({
        from: "Shaswat Deep <contact@mail.deepshaswat.com>",
        audienceId,
        replyTo: "hi@deepshaswat.com",
        subject: post.title,
        react: NewsletterTemplate({ post, markdown }),
        name: broadcastName,
      });

    if (broadcastError) {
      console.error("Error creating broadcast:", broadcastError);
      return {
        error: "Failed to create broadcast",
      };
    }

    const { data: broadcastSendData, error: broadcastSendError } =
      await resend.broadcasts.send(broadcastData?.id || "", {
        scheduledAt: sendDate,
      });

    if (broadcastSendError) {
      console.error("Error sending broadcast:", broadcastSendError);
      return {
        error: "Failed to send broadcast",
      };
    }

    // Record the email send in database for analytics tracking
    if (broadcastData?.id) {
      try {
        await createEmailSendRecord(
          broadcastData.id, // Use broadcast ID as resendEmailId
          broadcastData.id,
          post.id || null,
          post.title,
          "Shaswat Deep <contact@mail.deepshaswat.com>",
          recipientCount,
        );
      } catch (e) {
        // Don't fail the send if analytics tracking fails
        console.error("Failed to create email send record:", e);
      }
    }

    return {
      success: true,
      data: broadcastSendData,
    };
  } catch (error) {
    console.error("Error sending newsletter:", error);
    return {
      error: "Failed to send newsletter",
    };
  }
};

// Re-broadcast an already-published newsletter to the whole audience (same path as publish-now).
export const resendNewsletter = async ({
  post,
  markdown,
}: {
  post: PostListType;
  markdown: string;
}) => {
  if (!post.isNewsletter) {
    return { error: "Post is not a newsletter" };
  }
  if (post.status !== "PUBLISHED") {
    return { error: "Newsletter must be published first" };
  }

  return sendBroadcastNewsletter({
    post,
    sendData: { status: "PUBLISHED", publishDate: new Date().toISOString() },
    markdown,
  });
};

// Send a published newsletter directly to a specified list of individual email addresses.
export const sendNewsletterToIndividuals = async ({
  post,
  markdown,
  emails,
}: {
  post: PostListType;
  markdown: string;
  emails: string[];
}) => {
  if (!post.isNewsletter) {
    return { error: "Post is not a newsletter" };
  }
  if (post.status !== "PUBLISHED") {
    return { error: "Newsletter must be published first" };
  }

  const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  const validEmails = emails
    .map((email) => email.trim())
    .filter((email) => emailRegex.test(email));

  if (validEmails.length === 0) {
    return { error: "No valid email addresses" };
  }

  let sent = 0;
  let failed = 0;
  const errors: string[] = [];

  for (const email of validEmails) {
    try {
      // eslint-disable-next-line no-await-in-loop -- sequential sends respect Resend rate limits
      const { error } = await resend.emails.send({
        from: "Shaswat Deep <contact@mail.deepshaswat.com>",
        to: email,
        replyTo: "hi@deepshaswat.com",
        subject: post.title,
        react: NewsletterTemplate({ post, markdown }),
      });

      if (error) {
        failed += 1;
        errors.push(`${email}: ${error.message}`);
      } else {
        sent += 1;
      }
    } catch (err) {
      failed += 1;
      errors.push(
        `${email}: ${err instanceof Error ? err.message : "Unknown error"}`,
      );
    }
  }

  return { success: true, sent, failed, errors };
};

interface AddContactToAudienceProps {
  email: string;
  firstName: string;
  lastName: string;
  unsubscribed: boolean;
}

export const addContactToAudience = async ({
  email,
  firstName,
  lastName,
  unsubscribed,
}: AddContactToAudienceProps) => {
  try {
    const { data, error } = await resend.contacts.create({
      email,
      firstName,
      lastName,
      audienceId,
      unsubscribed,
    });

    if (error) {
      console.log(error);
      return {
        error: "Something went wrong!",
      };
    }

    return {
      success: true,
      data,
    };
  } catch (error) {
    console.error("Error adding contact to audience:", error);
    return {
      error: "Failed to add contact to audience",
    };
  }
};

export const updateContactAudience = async ({
  id,
  firstName,
  lastName,
  unsubscribed,
}: {
  id: string;
  firstName?: string;
  lastName?: string;
  unsubscribed?: boolean;
}) => {
  try {
    await resend.contacts.update({
      id,
      firstName,
      lastName,
      audienceId,
      unsubscribed,
    });
  } catch (error) {
    console.error("Error updating contact audience:", error);
    return {
      error: "Failed to update contact audience",
    };
  }
};

export const deleteContactAudience = async (id: string) => {
  try {
    const { data, error } = await resend.contacts.get({
      id,
      audienceId,
    });
    if (data) {
      await resend.contacts.remove({
        id,
        audienceId,
      });
    }
    return {
      success: true,
    };
  } catch (error) {
    console.error("Error deleting contact audience:", error);
    return {
      error: "Failed to delete contact audience",
    };
  }
};
