import {
  handleVerifyBinanceDeposit as handleVerifyBinanceDepositService,
  readVerifyDepositEnv
} from './verify-binance-deposit-service.ts';
import type { ServerEnv } from './env.ts';
import { headersToRecord, toWebResponse } from './http.ts';

export async function handleVerifyBinanceDeposit(
  request: Request,
  env: ServerEnv
): Promise<Response> {
  const body = request.method === 'POST' ? await request.text() : null;
  const result = await handleVerifyBinanceDepositService(
    {
      httpMethod: request.method,
      headers: headersToRecord(request.headers),
      body
    },
    readVerifyDepositEnv(env)
  );
  return toWebResponse(result);
}
