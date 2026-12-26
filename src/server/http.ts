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
