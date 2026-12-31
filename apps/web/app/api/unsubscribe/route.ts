import { NextResponse, type NextRequest } from "next/server";
import { isValidUnsubscribeToken, removeRecipient } from "@repo/actions/server";

// Mail apps call this when somebody presses their unsubscribe button (RFC 8058).
export async function POST(request: NextRequest): Promise<NextResponse> {
  const email = request.nextUrl.searchParams.get("email") ?? "";
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!isValidUnsubscribeToken(email, token)) {
    return NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }
  await removeRecipient(email);
  return NextResponse.json({ success: true });
}

// Older mail apps open the address in a browser, and scanners open every link in
// a mail. So this changes nothing and shows the page with the form.
export function GET(request: NextRequest): NextResponse {
  const page = new URL("/unsubscribe", request.url);
  page.hash = request.nextUrl.searchParams.toString();
  return NextResponse.redirect(page);
}
