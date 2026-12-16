// Shared CORS and JSON response helpers for RESTORA Supabase Edge Functions
// Configure ALLOWED_ORIGIN via `supabase secrets set ALLOWED_ORIGIN=https://your-app-domain`

export function buildCorsHeaders(req: Request): Record<string, string> {
  const configuredOrigin = Deno.env.get('ALLOWED_ORIGIN')?.trim();
  const requestOrigin = req.headers.get('Origin') ?? '';

  // Allow explicitly configured origin, Firebase Hosting origin, or local dev origin; never fall back to wildcard on authenticated routes
  const allowedOrigins = new Set<string>([
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'https://restora-8a4b9.web.app',
    'https://restora-8a4b9.firebaseapp.com',
  ]);
  if (configuredOrigin) {
    for (const origin of configuredOrigin.split(',')) {
      const trimmed = origin.trim();
      if (trimmed) allowedOrigins.add(trimmed);
    }
  }

  const resolvedOrigin = allowedOrigins.has(requestOrigin)
    ? requestOrigin
    : configuredOrigin?.split(',')[0]?.trim() || 'http://localhost:3000';

  return {
    'Access-Control-Allow-Origin': resolvedOrigin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

export function jsonResponse(
  req: Request,
  body: unknown,
  status = 200
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}
