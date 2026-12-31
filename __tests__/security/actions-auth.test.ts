/**
 * Every function exported from a "use server" file is callable over HTTP by
 * anyone. This calls all of them signed out. Each must refuse before it touches
 * the database, the cache or the mail service, unless it is listed as public.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

const touched = vi.hoisted(() => [] as string[]);

vi.unmock("../../packages/actions/src/common/require-admin");

vi.mock("@clerk/nextjs/server", () => ({
  auth: () => Promise.resolve({ userId: null }),
  currentUser: () => Promise.resolve(null),
}));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirect:${to}`);
  },
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@repo/db/client", () => ({
  default: new Proxy(
    {},
    {
      get: (_target, model) => {
        touched.push(`db.${String(model)}`);
        throw new Error("the database was reached");
      },
    },
  ),
}));
vi.mock("@repo/db/redis", () => ({
  getRedisClient: () => {
    touched.push("redis");
    throw new Error("the cache was reached");
  },
}));
vi.mock("../../packages/actions/src/common/resend", () => {
  const send = (name: string) => () => {
    touched.push(`mail.${name}`);
    throw new Error("the mail service was reached");
  };
  return Object.fromEntries(
    [
      "sendEmail",
      "sendNewsletter",
      "sendBroadcastNewsletter",
      "resendNewsletter",
      "sendNewsletterToIndividuals",
      "addContactToAudience",
      "updateContactAudience",
      "deleteContactAudience",
    ].map((name) => [name, send(name)]),
  );
});

// Adding a name here makes it callable by anybody. Say why.
const PUBLIC = new Set([
  "contact", // contact form
  "subscribeToNewsletter", // newsletter form
  "unsubscribeMember", // unsubscribe form
  "fetchPublishedPosts", // published posts only
  "fetchPublishedPostsCount",
  "fetchPublishedPostsPaginated",
  "fetchPostByPostUrl",
  "fetchAllTagsFromTagOnPost", // tags of published posts
  "fetchTagsFromTagOnPost", // tags of one post
  "getArticlesCount", // read-only cache
  "getArticlesPosts",
  "getBlogContent",
  "getNewslettersCount",
  "getNewslettersPosts",
]);

const SRC = path.resolve(__dirname, "../../packages/actions/src");
const actionFiles = readdirSync(SRC, { recursive: true })
  .map(String)
  .filter((file) => /\.tsx?$/.test(file))
  .filter((file) =>
    /^\s*["']use server["']/.test(readFileSync(path.join(SRC, file), "utf8")),
  );

describe("server actions, signed out", () => {
  beforeEach(() => {
    touched.length = 0;
  });

  it("finds the action files", () => {
    expect(actionFiles.length).toBeGreaterThan(10);
  });

  it.each(actionFiles)(
    "%s refuses everything that is not public",
    async (file) => {
      const actions = (await import(path.join(SRC, file))) as Record<
        string,
        unknown
      >;
      for (const [name, action] of Object.entries(actions)) {
        if (typeof action !== "function" || PUBLIC.has(name)) continue;
        const outcome = await Promise.resolve()
          .then(() => action({}, {}, {}) as unknown)
          .then(
            (value) => JSON.stringify(value),
            (error: Error) => error.message,
          );
        expect(outcome, `${file} ${name}`).toMatch(
          /^redirect:\/sign-in$|No user found/,
        );
        expect(touched, `${file} ${name}`).toEqual([]);
      }
    },
  );
});
