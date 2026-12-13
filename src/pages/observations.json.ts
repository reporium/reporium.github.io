import type { APIRoute } from 'astro';
import { observationVersions } from '../lib/observation-versions';

export const prerender = true;

export const GET: APIRoute = () => new Response(
  JSON.stringify({ schemaVersion: 1, observations: observationVersions }),
  { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
);
