import {
  handleAdminCatalogRequest,
  readAdminCatalogEnv
} from './admin-catalog-service.ts';
import type { ServerEnv } from './env.ts';
import { headersToRecord, queryParamsToRecord, toWebResponse } from './http.ts';

export async function handleAdminCatalog(request: Request, env: ServerEnv): Promise<Response> {
  const body = request.method === 'POST' ? await request.text() : null;
  const result = await handleAdminCatalogRequest(
    {
      httpMethod: request.method,
      headers: headersToRecord(request.headers),
      queryStringParameters: queryParamsToRecord(request.url),
      body
    },
    readAdminCatalogEnv(env)
  );
  return toWebResponse(result);
}
