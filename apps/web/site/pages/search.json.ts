import { summaries } from '../content/summaries';
import { catalog } from '../catalog';

export function GET() {
  return Response.json(catalog().demos.map(({ id, title, entry, components, examples }) => ({
    id, title, entry, summaries: summaries[id], names: components.map((item) => item.name),
    stories: examples.map(({ id, story }) => [id, story]),
  })));
}
