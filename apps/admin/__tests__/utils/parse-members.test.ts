import { describe, expect, it } from "vitest";
import { parseMembers } from "../../app/(auth)/_components/members/parse-members";

describe("parseMembers", () => {
  it("keeps an opt-out in a file with Windows line endings", () => {
    const members = parseMembers(
      "\uFEFFemail,first_name,subscribed_to\r\na@x.com,A,false\r\nb@x.com,B,true\r\n",
    );
    expect(members?.map((m) => [m.email, m.unsubscribed])).toEqual([
      ["a@x.com", true],
      ["b@x.com", false],
    ]);
  });

  it("refuses a file that doesn't say who is subscribed", () => {
    expect(parseMembers("email,first_name\na@x.com,A")).toBeNull();
  });
});
