import { NextResponse, type NextRequest } from "next/server";
import {
  isValidUnsubscribeToken,
  removeSubscriber,
} from "@repo/actions/server";

// Mail apps call this when somebody presses their unsubscribe button (RFC 8058).
// It has to be a POST: scanners open every link in a mail.
export async function POST(request: NextRequest): Promise<NextResponse> {
  const email = request.nextUrl.searchParams.get("email") ?? "";
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!isValidUnsubscribeToken(email, token)) {
    return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }
  await removeSubscriber(email);
  return NextResponse.json({ success: true });
}
