import { NextResponse, type NextRequest } from "next/server";

/**
 * Page URLs keep the canonical trailing slash (trailingSlash: true), while
 * /api/feeds/{id} is served exactly as written and answers 200 directly.
 * Static files and .well-known paths are exempt, as in Next's default policy.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/") || pathname.endsWith("/")) return NextResponse.next();
  // 308 matches Next's original permanent trailing-slash redirect (SEO parity).
  return NextResponse.redirect(new URL(`${pathname}/`, request.nextUrl), 308);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|apple-touch-icon\\.png|og-image\\.png|.*\\..*$).*)",
  ],
};
