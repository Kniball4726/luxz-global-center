// Mercado Pago Checkout Pro - plantilla segura para pruebas.
// Antes de habilitar: completar un catálogo de precios validado en el servidor.
// Nunca aceptar importes enviados por el navegador.
import { jsonResponse, methodNotAllowed } from './http.ts';

export function handleCreatePayment(method: string): Response {
  if (method !== 'POST') return methodNotAllowed('POST');

  return jsonResponse(
    {
      error: 'Checkout todavía no habilitado',
      message:
        'Falta configurar el catálogo de productos y validar precios en el servidor. No se realizó ningún cobro.'
    },
    503,
    { 'cache-control': 'no-store' }
  );
}
