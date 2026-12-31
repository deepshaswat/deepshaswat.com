"use server";

// Public: the newsletter forms call these without a sign-in. They return no
// member data, so nobody can look up who is on the list.
import * as z from "zod";
import prisma from "@repo/db/client";
import { saveMember } from "../common/members";
import { checkRateLimit, getClientIp } from "../common/rate-limit";
import { updateContactAudience } from "../common/resend";

const Email = z.string().trim().email().max(254);
const Subscriber = z.object({
  email: Email,
  firstName: z.string().trim().max(100).optional(),
  lastName: z.string().trim().max(100).optional(),
});

async function limitPerIp(action: string): Promise<void> {
  const ip = await getClientIp();
  const { allowed } = await checkRateLimit(`${action}:${ip}`, 10, 60 * 60);
  if (!allowed) {
    throw new Error("Too many requests. Please try again later.");
  }
}

export async function subscribeToNewsletter(
  input: z.input<typeof Subscriber>,
): Promise<{ success: true }> {
  // Zod drops every other field, so a visitor can't set notes or scores.
  const subscriber = Subscriber.parse(input);
  await limitPerIp("subscribe");
  await saveMember({ ...subscriber, unsubscribed: false });
  return { success: true };
}

export async function unsubscribeMember(
  email: string,
): Promise<{ success: true }> {
  const address = Email.parse(email);
  await limitPerIp("unsubscribe");
  const member = await prisma.member.findUnique({ where: { email: address } });
  if (member && !member.unsubscribed) {
    await prisma.member.update({
      where: { id: member.id },
      data: { unsubscribed: true },
    });
    if (member.resendContactId) {
      await updateContactAudience({
        id: member.resendContactId,
        unsubscribed: true,
      });
    }
  }
  return { success: true };
}
