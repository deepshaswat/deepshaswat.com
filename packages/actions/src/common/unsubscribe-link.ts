// Internal: no "use server" here.
import { createHmac, timingSafeEqual } from "node:crypto";

const SITE = "https://www.deepshaswat.com";

function sign(email: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(email.toLowerCase()).digest();
}

export function isValidUnsubscribeToken(email: string, token: string): boolean {
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (!secret) return false;
  const expected = sign(email, secret);
  const given = Buffer.from(token, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// The link in the text opens the page with the address filled in. It stands after
// the #, which a browser keeps to itself, so no log or analytics gets it.
// The headers give mail apps their own unsubscribe button. That one needs a
// signature, so without the secret there is only the link.
export function unsubscribeLink(email: string): {
  url: string;
  headers: Record<string, string>;
} {
  const query = new URLSearchParams({ email });
  const secret = process.env.EMAIL_UNSUBSCRIBE_SECRET;
  if (secret) query.set("token", sign(email, secret).toString("hex"));
  const url = `${SITE}/unsubscribe#${query.toString()}`;
  if (!secret) {
    return { url, headers: { "List-Unsubscribe": `<${SITE}/unsubscribe>` } };
  }
  return {
    url,
    headers: {
      "List-Unsubscribe": `<${SITE}/api/unsubscribe?${query.toString()}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}
