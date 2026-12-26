export type ServiceHttpResponse = {
  statusCode: number;
  headers?: Record<string, string | number | boolean>;
  body: string;
};

export function jsonResponse(
  payload: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      ...headers
    }
  });
}

export function methodNotAllowed(allow: string): Response {
  return jsonResponse(
    { error: 'Método no permitido' },
    405,
    { allow, 'cache-control': 'no-store' }
  );
}

export function headersToRecord(headers: Headers): Record<string, string> {
  const result: Record<string, string> = {};
  headers.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

export function queryParamsToRecord(url: string): Record<string, string> {
  const result: Record<string, string> = {};
  new URL(url).searchParams.forEach((value, key) => {
    result[key] = value;
  });
  return result;
}

export function toWebResponse(result: ServiceHttpResponse): Response {
  const headers = new Headers();
  for (const [key, value] of Object.entries(result.headers ?? {})) {
    headers.set(key, String(value));
  }
  if (!headers.has('content-type')) {
    headers.set('content-type', 'application/json; charset=utf-8');
  }
  return new Response(result.body, {
    status: result.statusCode,
    headers
  });
}
