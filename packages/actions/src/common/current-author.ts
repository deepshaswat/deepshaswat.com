// Internal: no "use server" here.
import { currentUser } from "@clerk/nextjs/server";
import prisma from "@repo/db/client";

// Finds the author who belongs to the signed-in Clerk user.
export async function findAuthor(clerkId: string) {
  const linked = await prisma.author.findUnique({ where: { clerkId } });
  if (linked) return linked;

  const user = await currentUser();
  const emails = (user?.emailAddresses ?? [])
    .filter(({ verification }) => verification?.status === "verified")
    .map(({ emailAddress }) => emailAddress);
  if (!user || emails.length === 0) return null;

  // Clerk gives everybody a new id in another instance, such as on the move
  // from test to production. A verified email says who it is. Only the id
  // changes, so the posts stay with their author.
  const known = await prisma.author.findFirst({
    where: { email: { in: emails } },
  });
  if (known) {
    return prisma.author.update({ where: { id: known.id }, data: { clerkId } });
  }

  // A new installation: the first person to sign in becomes its author.
  if ((await prisma.author.count()) === 0) {
    return prisma.author.create({
      data: {
        clerkId,
        name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
        email: emails[0],
        imageUrl: user.imageUrl || "",
        role: "ADMIN",
      },
    });
  }
  return null;
}
