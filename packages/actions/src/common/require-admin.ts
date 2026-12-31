import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { findAuthor } from "./current-author";

// Every function exported from a "use server" file can be called over HTTP by
// anyone, from the public site too. Call this first in each one that is not
// meant for the public. A sign-in alone is not enough, the account has to belong
// to an author. The web app has no Clerk middleware, so there auth() throws and
// the call is refused as well.
export async function requireAdmin(): Promise<void> {
  const { userId } = await auth();
  if (!userId) {
    redirect("/sign-in");
  }
  if (!(await findAuthor(userId))) {
    throw new Error("This account is not an author of this site.");
  }
}
