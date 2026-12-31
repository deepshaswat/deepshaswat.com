"use server";

import { auth } from "@clerk/nextjs/server";
import { findAuthor } from "../common/current-author";

export async function createAuthor() {
  const { userId } = await auth();
  if (!userId) {
    console.error("No user found");
    return { error: "No user found" };
  }

  try {
    const author = await findAuthor(userId);
    if (!author) {
      return { error: "This account is not an author of this site" };
    }
    return {
      id: author.id,
      name: author.name,
      email: author.email,
      imageUrl: author.imageUrl,
      role: author.role,
    };
  } catch (error) {
    console.error("Error finding author:", error);
    return { error: "Error finding author" };
  }
}
