// Proxies exercise demo GIFs/thumbnails from the exercises-dataset GitHub
// repo instead of hotlinking raw.githubusercontent.com directly from <img>
// tags, and caches them at the edge/CDN with a long, immutable TTL since
// each filename is content-addressed (media id in the name never changes).

const BASE_URL = "https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main";
const ALLOWED_DIRS = new Set(["videos", "images"]);
const FILENAME_RE = /^[\w-]+\.(gif|jpg|jpeg|png)$/i;

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: segments = [] } = await params;

  if (segments.length !== 2 || !ALLOWED_DIRS.has(segments[0]) || !FILENAME_RE.test(segments[1])) {
    return new Response("Not found", { status: 404 });
  }

  const upstreamUrl = `${BASE_URL}/${segments[0]}/${segments[1]}`;
  const upstream = await fetch(upstreamUrl, {
    next: { revalidate: 60 * 60 * 24 * 30 },
  });

  if (!upstream.ok || !upstream.body) {
    return new Response("Not found", { status: 404 });
  }

  const contentType = upstream.headers.get("content-type") ?? "image/gif";
  return new Response(upstream.body, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
