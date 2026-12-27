// Preserve shared standalone demos, including their environment fragment.
export function GET() {
  return new Response('<!doctype html><html lang="en"><title>Publikit</title><meta name="robots" content="noindex"><script>location.replace("/frame/"+location.search+location.hash)</script><a href="/docs/">Publikit</a></html>', {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
