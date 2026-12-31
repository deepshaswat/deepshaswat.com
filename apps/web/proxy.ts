import { NextResponse, type NextRequest } from "next/server";

// Until 31 December 2026 browsers were told to keep every page for a year.
// Those saved pages come from Next 14 and call functions that are gone, so their
// lists stay empty. Their function ids have 40 characters, today's have 42.
// Such a page follows x-action-redirect with a full page load, and
// Clear-Site-Data makes the browser forget the other pages it had saved.
// This can go in January 2028, when the last of them has expired.
export function proxy(request: NextRequest): NextResponse {
  return new NextResponse(null, {
    headers: {
      "Clear-Site-Data": '"cache"',
      "x-action-redirect": `${request.nextUrl.pathname}?fresh=1`,
    },
  });
}

export const config = {
  matcher: [
    {
      source: "/:path*",
      has: [{ type: "header", key: "next-action", value: "[0-9a-f]{40}" }],
    },
  ],
};
