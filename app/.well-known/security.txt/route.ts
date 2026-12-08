export const dynamic = "force-static";
export const runtime = "nodejs";

/** Authorized disclosure route for this independent project. */
const TEXT = `Contact: https://andrewaliela.com/privacy/
Expires: 2027-11-29T00:00:00Z
Preferred-Languages: en, sw, fr, es, de, ja, pt
Canonical: https://osint.andrewaliela.com/.well-known/security.txt
`;

export function GET(): Response {
  return new Response(TEXT, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
