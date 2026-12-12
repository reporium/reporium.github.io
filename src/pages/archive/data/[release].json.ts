import type { APIRoute } from 'astro';
import { archive } from '../../../lib/archive';
export function getStaticPaths() {
  return archive.releases.map((release) => ({ params: { release: release.id }, props: { catalog: release.catalog } }));
}
export const GET: APIRoute = ({ props }) => new Response(JSON.stringify(props.catalog), {
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
});
