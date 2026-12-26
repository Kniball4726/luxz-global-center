# Feature-002: Despliegue en Cloudflare Workers con Static Assets

**Estado**: Aprobada

**Fecha**: 2026-12-26

## Requisito

Preparar LUXZ GLOBAL CENTER para desplegarse en Cloudflare Workers con Static Assets,
sirviendo el frontend compilado por Vite desde `dist/` y exponiendo los endpoints de
servidor existentes bajo `/api/*`, sin cambiar el comportamiento funcional, financiero ni
de seguridad del sitio. Cloudflare Workers es el único destino de despliegue del servidor.

## Criterios de aceptación observables

1. `npm run build` genera el frontend estático en `dist/`.
2. `wrangler.jsonc` declara el Worker (`worker/index.ts`), el directorio de assets (`./dist`)
   y el binding `ASSETS`.
3. El Worker expone las rutas:
   - `GET /api/public-config`
   - `GET /api/exchange-rates`
   - `GET /api/central-one`
   - `GET /api/centralone-catalog`
   - `POST /api/create-payment`
4. El frontend consume `/api/public-config` y `/api/exchange-rates` mediante
   `public/api-endpoints.ts`; no existen rutas de funciones de otras plataformas en los
   módulos del navegador.
5. Las peticiones a rutas estáticas o desconocidas fuera de `/api/*` se delegan al binding
   `ASSETS`; las rutas desconocidas dentro de `/api/*` responden JSON 404 con
   `Cache-Control: no-store`.
6. Los endpoints validan el método HTTP y responden `405` con cabecera `Allow` cuando no
   corresponde.
7. `public-config` devuelve únicamente `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY`; responde
   `503` si faltan y nunca incluye `SUPABASE_SERVICE_ROLE_KEY` aunque exista en el entorno.
8. `CENTRALONE_API_KEY` se usa solo del lado servidor. Ningún secreto se versiona ni se
   expone en respuestas del navegador.
9. `npm run check` valida TypeScript del frontend, build de Vite y TypeScript del Worker.
   `wrangler deploy --dry-run` empaqueta el Worker sin credenciales de producción.
10. El despliegue local con `npm run dev:cloudflare` sirve assets y endpoints usando
    `.dev.vars` (ignorado por Git) documentado en `.dev.vars.example`.

## Seguridad e integridad

- No se habilita ningún pago real, aprobación de depósitos ni mutación de saldos.
- Las migraciones SQL siguen ejecutándose manualmente en Supabase; no se suben a Cloudflare.
- `SUPABASE_SERVICE_ROLE_KEY`, si se usa en el futuro, solo puede configurarse como secreto
  de servidor y nunca devolverse al navegador.
- El Worker no requiere `nodejs_compat` porque los servicios usan APIs Web estándar.

## Migración y rollback

- Migración: agregar Worker, configuración de Wrangler, scripts y variables de entorno
  documentadas; mover la lógica de servidor a módulos compartidos en `src/server/` y
  mantener `worker/index.ts` como enrutador delgado.
- Rollback: revertir los archivos del Worker y la configuración de Wrangler; no hay
  migraciones de datos implicadas.
