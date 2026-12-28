import { catalog } from './catalog';
import { sitePaths } from './routes';

export function inventory() {
  return sitePaths(catalog().demos.map(item => item.id))
    .map(({ params }) => params.path ? '/' + params.path + '/' : '/').concat('/sitemap/');
}
