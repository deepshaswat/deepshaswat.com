// Internal: no "use server" here. The public form reaches this through
// web/subscribe.ts and the admin through admin/crud-member.ts.
import prisma from "@repo/db/client";
import type { Member } from "./types";
import { addContactToAudience, updateContactAudience } from "./resend";

type NewMember = Pick<Member, "email" | "unsubscribed"> & Partial<Member>;

export async function saveMember(member: NewMember) {
  try {
    const existingMember = await prisma.member.findUnique({
      where: { email: member.email },
    });

    if (existingMember) {
      if (existingMember.unsubscribed) {
        await prisma.member.update({
          where: { id: existingMember.id },
          data: { unsubscribed: false },
        });
        if (existingMember.resendContactId) {
          await updateContactAudience({
            id: existingMember.resendContactId,
            unsubscribed: false,
          });
        }
      }
      return existingMember;
    }

    const newMember = await prisma.member.create({ data: member });

    const { data } = await addContactToAudience({
      email: member.email,
      firstName: member.firstName || "",
      lastName: member.lastName || "",
      unsubscribed: member.unsubscribed,
    });

    if (data?.id) {
      await prisma.member.update({
        where: { id: newMember.id },
        data: { resendContactId: data.id },
      });
    }

    return newMember;
  } catch (error) {
    console.error("Error creating member:", error);
    throw error;
  }
}

export async function removeSubscriber(email: string): Promise<void> {
  const member = await prisma.member.findFirst({
    where: { email: { in: [email, email.toLowerCase()] } },
  });
  if (!member || member.unsubscribed) return;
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
