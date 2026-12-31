import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  isValidUnsubscribeToken,
  unsubscribeLink,
} from "../../packages/actions/src/common/unsubscribe-link";

beforeEach(() => {
  vi.stubEnv("EMAIL_UNSUBSCRIBE_SECRET", "test-secret");
});
afterEach(() => {
  vi.unstubAllEnvs();
});

const tokenFor = (email: string): string =>
  /token=([0-9a-f]+)/.exec(
    unsubscribeLink(email).headers["List-Unsubscribe"],
  )?.[1] ?? "";

it("accepts the signed link of that address only", () => {
  const token = tokenFor("jane@example.com");
  expect(isValidUnsubscribeToken("jane@example.com", token)).toBe(true);
  expect(isValidUnsubscribeToken("Jane@Example.com", token)).toBe(true);
  expect(isValidUnsubscribeToken("john@example.com", token)).toBe(false);
  expect(isValidUnsubscribeToken("jane@example.com", "")).toBe(false);
  expect(isValidUnsubscribeToken("jane@example.com", `${token}00`)).toBe(false);
});

it("without a secret nothing is valid and the mail still has a link", () => {
  vi.stubEnv("EMAIL_UNSUBSCRIBE_SECRET", "");
  const { url, headers } = unsubscribeLink("jane+news@example.com");
  expect(url).toBe(
    "https://www.deepshaswat.com/unsubscribe#email=jane%2Bnews%40example.com",
  );
  expect(headers).not.toHaveProperty("List-Unsubscribe-Post");
  expect(isValidUnsubscribeToken("jane+news@example.com", "")).toBe(false);
});
