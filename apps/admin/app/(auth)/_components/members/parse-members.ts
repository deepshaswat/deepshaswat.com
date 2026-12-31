import type { MemberInput } from "@repo/actions";

// Returns null when a needed column is missing. Without subscribed_to nobody
// could tell who had opted out, and guessing would mail them again.
export function parseMembers(text: string): MemberInput[] | null {
  const [header, ...rows] = text.replace(/^\uFEFF/, "").split(/\r?\n/);
  const headers = header
    .toLowerCase()
    .split(",")
    .map((name) => name.trim());
  if (!headers.includes("email") || !headers.includes("subscribed_to")) {
    return null;
  }

  return rows
    .map((row) => {
      const values = row.split(",");
      const value = (name: string): string =>
        (values[headers.indexOf(name)] ?? "").trim();
      return {
        email: value("email"),
        firstName: value("first_name"),
        lastName: value("last_name"),
        // A blank counts as subscribed, only "false" as opted out
        unsubscribed: value("subscribed_to").toLowerCase() === "false",
        note: "",
        openRate: "N/A",
        location: "Unknown",
        imageUrl: "",
        resendContactId: "",
      };
    })
    .filter((member) => member.email);
}
