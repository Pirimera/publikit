import { catalog } from '../../catalog';

export function getStaticPaths() {
  return Object.keys(catalog().sources).map((id) => ({ params: { id } }));
}

export function GET({ params }: { params: { id: string } }) {
  return Response.json(catalog().sources[params.id]);
}
