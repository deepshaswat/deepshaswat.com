// Internal: no "use server" here. The public form reaches this through
// web/subscribe.ts and the admin through admin/crud-member.ts.
import prisma from "@repo/db/client";
import type { Member } from "./types";
import {
  addContactToAudience,
  sendEmail,
  updateContactAudience,
} from "./resend";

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

// Returns whether anybody with this address is on the list. Addresses are stored
// as typed, so the same one can be there twice in different letters.
export async function removeSubscriber(email: string): Promise<boolean> {
  const members = await prisma.member.findMany({
    where: { email: { in: [email, email.toLowerCase()] } },
  });
  for (const member of members) {
    if (member.unsubscribed) continue;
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
  return members.length > 0;
}

// For a signed link. The owner can mail people who are not on the list by typing
// their address, so for those the owner has to know.
export async function removeRecipient(email: string): Promise<void> {
  if (await removeSubscriber(email)) return;
  await sendEmail(
    "Newsletter",
    email,
    `${email} does not want your newsletter. This address is not on your list, so please don't type it in again.`,
  );
}
