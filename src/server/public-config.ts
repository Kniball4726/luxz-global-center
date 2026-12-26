// Expone únicamente valores públicos de Supabase. Nunca incluir service_role aquí.
import type { ServerEnv } from './env.ts';
import { jsonResponse, methodNotAllowed } from './http.ts';

export function handlePublicConfig(method: string, env: ServerEnv): Response {
  if (method !== 'GET') return methodNotAllowed('GET');

  const url = env.SUPABASE_URL?.trim() || '';
  const key = env.SUPABASE_PUBLISHABLE_KEY?.trim() || '';
  if (!url || !key) {
    return jsonResponse(
      { error: 'Falta configurar Supabase en el servidor.' },
      503,
      { 'cache-control': 'no-store' }
    );
  }

  return jsonResponse({ url, key }, 200, { 'cache-control': 'no-store' });
}
