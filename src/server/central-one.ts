import type { ServerEnv } from './env.ts';
import { jsonResponse, methodNotAllowed } from './http.ts';

const CENTRAL_ONE_BASE_URL = 'https://portal.centraloneglobal.com/api/v1';

type CentralOneFetchResult = {
  response: Response;
  data: unknown;
};

async function callCentralOne(path: string, apiKey: string): Promise<CentralOneFetchResult | null> {
  try {
    const response = await fetch(`${CENTRAL_ONE_BASE_URL}${path}`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json'
      }
    });
    const data = (await response.json()) as unknown;
    return { response, data };
  } catch {
    return null;
  }
}

export async function handleCentralOne(method: string, env: ServerEnv): Promise<Response> {
  if (method !== 'GET') return methodNotAllowed('GET');

  const apiKey = env.CENTRALONE_API_KEY;
  if (!apiKey) {
    return jsonResponse(
      { error: 'Falta configurar la API' },
      503,
      { 'cache-control': 'no-store' }
    );
  }

  const result = await callCentralOne('/player/validate/coverage', apiKey);
  if (!result) {
    return jsonResponse(
      { error: 'No se pudo consultar la cobertura' },
      502,
      { 'cache-control': 'no-store' }
    );
  }

  if (!result.response.ok) {
    return jsonResponse(result.data, result.response.status, { 'cache-control': 'no-store' });
  }

  return jsonResponse(result.data, 200, { 'cache-control': 'public, max-age=60' });
}

export async function handleCentralOneCatalog(method: string, env: ServerEnv): Promise<Response> {
  if (method !== 'GET') return methodNotAllowed('GET');

  const apiKey = env.CENTRALONE_API_KEY;
  if (!apiKey) {
    return jsonResponse(
      { error: 'Falta configurar la API' },
      503,
      { 'cache-control': 'no-store' }
    );
  }

  const result = await callCentralOne('/catalog', apiKey);
  if (!result) {
    return jsonResponse(
      { error: 'No se pudo consultar Central One' },
      502,
      { 'cache-control': 'no-store' }
    );
  }

  if (!result.response.ok) {
    return jsonResponse(
      { error: 'Central One rechazó la consulta' },
      502,
      { 'cache-control': 'no-store' }
    );
  }

  return jsonResponse(result.data, 200, { 'cache-control': 'public, max-age=60' });
}
