import { inventory } from '../inventory';

export function GET() {
  return Response.json(inventory());
}
