import {
  handleAdminRequest,
  readAdminEnv
} from './admin-service.ts';
import type { ServerEnv } from './env.ts';
import { headersToRecord, toWebResponse } from './http.ts';

export async function handleAdminOps(request: Request, env: ServerEnv): Promise<Response> {
  const body = request.method === 'POST' ? await request.text() : null;
  const result = await handleAdminRequest(
    {
      httpMethod: request.method,
      headers: headersToRecord(request.headers),
      body
    },
    readAdminEnv(env)
  );
  return toWebResponse(result);
}
