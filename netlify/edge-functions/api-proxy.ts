/**
 * Forwards /api/* from the Netlify site to the PhishGuard Flask API.
 *
 * The browser only ever talks to the Netlify domain. This function adds two
 * headers the browser never sees:
 *   X-PhishGuard-Proxy-Secret  proves the request came through Netlify; Flask
 *                              answers 404 to any /api request without it.
 *   X-PhishGuard-Client-IP     the visitor's real IP, so Flask's rate limits
 *                              count per visitor rather than per Netlify server.
 *
 * Set in Netlify > Site configuration > Environment variables (scope: Functions):
 *   PHISHGUARD_BACKEND_URL   e.g. https://phishguard-api.onrender.com (no trailing /api)
 *   PHISHGUARD_PROXY_SECRET  same value as the backend's PHISHGUARD_PROXY_SECRET
 */
import type { Config, Context } from '@netlify/edge-functions';

const FORWARD_REQUEST_HEADERS = ['content-type', 'accept'];
const FORWARD_RESPONSE_HEADERS = [
  'content-type',
  'retry-after',
  'x-ratelimit-limit',
  'x-ratelimit-remaining',
  'x-ratelimit-reset',
];
// Render's free plan can take 30-50 s to wake; Netlify cuts edge functions off at 40 s.
const TIMEOUT_MS = 38_000;

function jsonError(status: number, error: string, code: string): Response {
  return Response.json({ error, code }, { status, headers: { 'cache-control': 'no-store' } });
}

export default async (request: Request, context: Context): Promise<Response> => {
  const backend = Netlify.env.get('PHISHGUARD_BACKEND_URL');
  const secret = Netlify.env.get('PHISHGUARD_PROXY_SECRET');
  if (!backend || !secret) {
    return jsonError(503, 'The PhishGuard API is not configured on this site yet.', 'PROXY_NOT_CONFIGURED');
  }

  const incoming = new URL(request.url);
  const target = new URL(incoming.pathname + incoming.search, backend);

  // Build headers from scratch: nothing the browser sends can set the secret or client IP.
  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set('X-PhishGuard-Proxy-Secret', secret);
  headers.set('X-PhishGuard-Client-IP', context.ip);

  let upstream: Response;
  try {
    upstream = await fetch(target, {
      method: request.method,
      headers,
      body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.arrayBuffer(),
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return jsonError(
      502,
      'The PhishGuard API is not responding right now. Please try again in a minute.',
      'UPSTREAM_UNAVAILABLE',
    );
  }

  const responseHeaders = new Headers({ 'cache-control': 'no-store' });
  for (const name of FORWARD_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) responseHeaders.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers: responseHeaders });
};

export const config: Config = { path: '/api/*' };
