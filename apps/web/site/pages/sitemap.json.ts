import { sitePaths } from '../routes';
import { catalog } from '../catalog';

// An origin-independent inventory until the deployment domain is confirmed.
export function GET() {
  return Response.json(sitePaths(catalog().demos.map((item) => item.id))
    .map(({ params }) => params.path ? '/' + params.path + '/' : '/').concat('/sitemap/'));
}
