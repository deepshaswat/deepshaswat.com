import { beforeEach, describe, expect, it, vi } from "vitest";

const { db, session } = vi.hoisted(() => ({
  db: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    update: vi.fn(),
    create: vi.fn(),
    count: vi.fn(),
  },
  session: { user: null as unknown },
}));
vi.unmock("../../packages/actions/src/common/require-admin");
vi.mock("@repo/db/client", () => ({ default: { author: db } }));
vi.mock("@clerk/nextjs/server", () => ({
  auth: () => Promise.resolve({ userId: "user_new" }),
  currentUser: () => Promise.resolve(session.user),
}));

import { requireAdmin } from "../../packages/actions/src/common/require-admin";

const signIn = (emailAddress: string, status: string) => {
  session.user = {
    id: "user_new",
    firstName: "A",
    lastName: "B",
    imageUrl: "",
    emailAddresses: [{ emailAddress, verification: { status } }],
  };
};

describe("who counts as an admin", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    db.findUnique.mockResolvedValue(null);
    db.count.mockResolvedValue(1);
    // The one author on file still has the id of the old Clerk instance
    db.findFirst.mockImplementation(({ where }) =>
      Promise.resolve(
        where.email.in.includes("owner@example.com")
          ? { id: "author-1", clerkId: "user_old" }
          : null,
      ),
    );
    db.update.mockResolvedValue({ id: "author-1", clerkId: "user_new" });
  });

  it("moves the author to the new Clerk id by verified email", async () => {
    signIn("owner@example.com", "verified");
    await requireAdmin();
    expect(db.update).toHaveBeenCalledWith({
      where: { id: "author-1" },
      data: { clerkId: "user_new" },
    });
    expect(db.create).not.toHaveBeenCalled();
  });

  it("refuses the owner's email while it is not verified", async () => {
    signIn("owner@example.com", "unverified");
    await expect(requireAdmin()).rejects.toThrow("not an author");
    expect(db.update).not.toHaveBeenCalled();
  });

  it("refuses a stranger who signed up", async () => {
    signIn("stranger@example.com", "verified");
    await expect(requireAdmin()).rejects.toThrow("not an author");
    expect(db.create).not.toHaveBeenCalled();
  });

  it("makes the first person the author of an empty installation", async () => {
    db.count.mockResolvedValue(0);
    db.create.mockResolvedValue({ id: "author-1" });
    signIn("first@example.com", "verified");
    await requireAdmin();
    expect(db.create).toHaveBeenCalledOnce();
  });
});
