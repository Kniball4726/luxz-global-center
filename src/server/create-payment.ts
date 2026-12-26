import {
  handleCreatePayment as handleCreatePaymentService,
  readCreatePaymentEnv
} from './create-payment-service.ts';
import type { ServerEnv } from './env.ts';
import { headersToRecord, toWebResponse } from './http.ts';

export async function handleCreatePayment(request: Request, env: ServerEnv): Promise<Response> {
  const body = request.method === 'POST' ? await request.text() : null;
  const result = await handleCreatePaymentService(
    {
      httpMethod: request.method,
      headers: headersToRecord(request.headers),
      body
    },
    readCreatePaymentEnv(env)
  );
  return toWebResponse(result);
}
