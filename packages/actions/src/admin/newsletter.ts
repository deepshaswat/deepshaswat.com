"use server";

import { requireAdmin } from "../common/require-admin";
import * as mail from "../common/resend";

export async function resendNewsletter(
  input: Parameters<typeof mail.resendNewsletter>[0],
) {
  await requireAdmin();
  return mail.resendNewsletter(input);
}

export async function sendNewsletterToIndividuals(
  input: Parameters<typeof mail.sendNewsletterToIndividuals>[0],
) {
  await requireAdmin();
  return mail.sendNewsletterToIndividuals(input);
}
