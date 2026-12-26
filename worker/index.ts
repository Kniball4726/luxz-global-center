import { handleCentralOne, handleCentralOneCatalog } from '../src/server/central-one.ts';
import { handleCreatePayment } from '../src/server/create-payment.ts';
import type { ServerEnv } from '../src/server/env.ts';
import { handleExchangeRates } from '../src/server/exchange-rates.ts';
import { jsonResponse } from '../src/server/http.ts';
import { handlePublicConfig } from '../src/server/public-config.ts';

export type WorkerEnv = ServerEnv & {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
};

type ApiRoute = (request: Request, env: WorkerEnv) => Response | Promise<Response>;

const API_ROUTES: Record<string, ApiRoute> = {
  '/api/public-config': (request, env) => handlePublicConfig(request.method, env),
  '/api/exchange-rates': (request) => handleExchangeRates(request.method),
  '/api/central-one': (request, env) => handleCentralOne(request.method, env),
  '/api/centralone-catalog': (request, env) => handleCentralOneCatalog(request.method, env),
  '/api/create-payment': (request) => handleCreatePayment(request.method)
};

export async function handleWorkerRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const { pathname } = new URL(request.url);
  const route = API_ROUTES[pathname];

  if (route) return route(request, env);

  if (pathname.startsWith('/api/')) {
    return jsonResponse(
      { error: 'Ruta no encontrada' },
      404,
      { 'cache-control': 'no-store' }
    );
  }

  return env.ASSETS.fetch(request);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    return handleWorkerRequest(request, env);
  }
};
