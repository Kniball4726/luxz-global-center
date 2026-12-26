import type { ServerEnv } from './env.ts';
import { getCachedExchangeRates } from './exchange-rates-service.ts';
import { jsonResponse, methodNotAllowed } from './http.ts';
import { createRedisClientFromEnv } from './redis-client.ts';

export type ExchangeRatesDeps = {
  fetchImpl?: typeof fetch;
  env?: ServerEnv;
};

// Cotizaciones públicas Binance P2P para mostrar equivalentes informativos (ARS, VES, COP).
// No procesa pagos ni necesita claves privadas.
export async function handleExchangeRates(
  method: string,
  deps: ExchangeRatesDeps = {}
): Promise<Response> {
  if (method !== 'GET') return methodNotAllowed('GET');

  const fetchImpl = deps.fetchImpl ?? fetch;
  const redis = deps.env ? createRedisClientFromEnv(deps.env) : null;
  const result = await getCachedExchangeRates(fetchImpl, redis);
  const anyRate = result.rates.ARS || result.rates.VES || result.rates.COP;

  return jsonResponse(result, anyRate ? 200 : 502, {
    'cache-control': anyRate ? 'public, max-age=60, s-maxage=60' : 'no-store',
    'access-control-allow-origin': '*'
  });
}
