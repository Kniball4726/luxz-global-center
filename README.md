# LUXZ GLOBAL CENTER

Tienda de recargas y productos digitales para Argentina, Venezuela y Colombia. El proyecto
combina un frontend estático con TypeScript/Vite, un Cloudflare Worker con Static Assets y
Supabase para autenticación y base de datos.

## Estado actual

- Catálogo de Free Fire, Roblox, PUBG Mobile, Mobile Legends, Blood Strike y Delta Force,
  con precios en USDT, ARS y equivalentes informativos para VES/COP.
- Cuentas con Supabase: registro, inicio/cierre de sesión, perfil, ajustes, pedidos, avisos
  y Luxz Gemas.
- Monedero expresado en USDT con solicitudes de depósito desde 0.10 USDT, código único por
  solicitud (`LXZ-XXXXXXXXXX`), vencimiento de 30 minutos e historial. El depósito queda
  **pendiente de verificación**; la web no acredita saldo automáticamente.
- **Pagos reales y gasto de saldo aún no habilitados.** El checkout copia un resumen del
  pedido y `/api/create-payment` responde `503` sin realizar cobros.

### Pendiente antes de recibir dinero real

- Integración oficial de Binance Pay con credenciales Merchant/API y verificación por
  webhook. El ID de Binance mostrado no confirma pagos ni lee notas automáticamente.
- Configurar datos de Mercado Pago y el procedimiento de comprobante.
- Proceso administrativo/backend seguro para verificar y aprobar depósitos.
- Conectar el uso del saldo al checkout mediante una operación atómica del servidor.

## Arquitectura

| Componente | Ubicación | Responsabilidad |
|---|---|---|
| Frontend | `public/`, `static/` | Interfaz, catálogo, cuenta y monedero; build Vite en `dist/` |
| Worker | `worker/index.ts` | Enrutamiento `/api/*` y entrega de assets estáticos |
| Servicios de servidor | `src/server/` | Lógica de endpoints sin dependencia del runtime |
| Base de datos | Supabase/PostgreSQL | Auth, RLS, pedidos, monedero y gemas |
| Configuración | `wrangler.jsonc` | Worker, assets y binding `ASSETS` |

### Endpoints del Worker

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/public-config` | Devuelve `SUPABASE_URL` y `SUPABASE_PUBLISHABLE_KEY` (nunca secretos) |
| GET | `/api/exchange-rates` | Cotizaciones públicas Binance P2P para VES y COP |
| GET | `/api/central-one` | Consulta cobertura de Central One (requiere `CENTRALONE_API_KEY`) |
| GET | `/api/centralone-catalog` | Consulta catálogo de Central One (requiere `CENTRALONE_API_KEY`) |
| POST | `/api/create-payment` | Placeholder deshabilitado (`503`, sin cobros) |

Las rutas desconocidas dentro de `/api/*` responden `404` JSON. El resto de peticiones se
delegan al binding `ASSETS` (`dist/`).

## Requisitos

- Node.js 22.18 o superior.
- Cuenta de Cloudflare para desplegar.
- Proyecto Supabase (las credenciales públicas se configuran como variables del Worker).

## Instalación y desarrollo local

```powershell
npm ci
Copy-Item .dev.vars.example .dev.vars
```

Completa los valores en `.dev.vars` (está ignorado por Git):

| Nombre | Tipo | Uso |
|---|---|---|
| `SUPABASE_URL` | Variable | URL pública del proyecto Supabase |
| `SUPABASE_PUBLISHABLE_KEY` | Variable | Clave publicable de Supabase |
| `CENTRALONE_API_KEY` | Secreto | Solo servidor; nunca se devuelve al navegador |

Ejecuta el sitio con assets y Worker juntos:

```powershell
npm run dev:cloudflare
```

Disponible en `http://localhost:8787`. Vite por sí solo (`npm run dev`) no ejecuta el Worker
ni los endpoints.

### Scripts

| Script | Descripción |
|---|---|
| `npm run dev` | Servidor Vite solo para desarrollo de interfaz |
| `npm run dev:cloudflare` | Compila el frontend y levanta Worker + assets en local con Wrangler |
| `npm run build` | Valida TypeScript público y genera `dist/` con Vite |
| `npm run build:worker` | Valida TypeScript del Worker y de `src/server/` |
| `npm run check` | Ejecuta `build` y `build:worker` |
| `npm run check:cloudflare` | Ejecuta `check` y `wrangler deploy --dry-run` |
| `npm test` | Pruebas unitarias con Vitest |
| `npm run smoke` | Smoke tests HTTP del frontend local |
| `npm run deploy:cloudflare` | Ejecuta `check` y publica con `wrangler deploy` |
| `npm run sync:memory` | Sincroniza el snapshot de `MEMORY.md` desde `AGENTS.md` |

## Despliegue en Cloudflare Workers

### Opción A — Wrangler desde tu equipo

```powershell
npx wrangler login
npm run deploy:cloudflare
```

La primera vez se crea el Worker `luxz-global-center`, disponible en `*.workers.dev`. Puedes
asociar un dominio personalizado desde el dashboard de Cloudflare.

### Opción B — Integración Git (Cloudflare Workers Builds)

1. Conecta el repositorio en Cloudflare Dashboard → Workers & Pages → Create → Workers.
2. Configura el comando de build `npm run check` (genera `dist/` y valida TypeScript).
3. Configura el comando de deploy `npx wrangler deploy`.
4. Agrega las variables y secretos de la tabla anterior en la configuración del Worker.

### Variables y secretos en Cloudflare

Configúralos en **Cloudflare Dashboard → Workers & Pages → luxz-global-center → Settings →
Variables and Secrets**, o con Wrangler:

```powershell
npx wrangler secret put CENTRALONE_API_KEY
```

No configures `SUPABASE_SERVICE_ROLE_KEY` como variable pública ni la incluyas en el
frontend. Si en el futuro se necesita del lado servidor, debe ser un secreto de Cloudflare que
nunca se devuelva en respuestas.

### Supabase Auth

Actualiza en Supabase (Authentication → URL Configuration) la **Site URL** y las **Redirect
URLs** al dominio de Cloudflare para que funcionen la confirmación de correo y los enlaces de
acceso.

## Base de datos y migraciones

Los archivos SQL se ejecutan manualmente en Supabase → SQL Editor y nunca se suben a
Cloudflare ni se ejecutan desde el navegador:

- `WALLET_MIGRATION.sql`: crea la estructura inicial del monedero. No repetir si ya se aplicó.
- `WALLET_CODES_MIGRATION.sql`: agrega códigos y vencimiento a la tabla existente. Ejecutar
  una sola vez si aún no se aplicó.
- `SUPABASE_SCHEMA.sql`: esquema base para una instalación nueva; no ejecutar sobre una base
  que ya tenga las migraciones aplicadas.

El navegador puede crear solicitudes de depósito pendientes y consultar solo sus propios
datos. No puede aprobar depósitos, insertar movimientos de saldo ni modificar privilegios.
Nunca acredites saldo basándote únicamente en una captura o referencia: verifica el ingreso
real.

## Validación automática

GitHub Actions (`.github/workflows/ci.yml`) ejecuta en cada `push`, pull request y ejecución
manual:

- Pruebas unitarias con Vitest.
- `npm run check`: TypeScript del frontend, build de producción Vite y TypeScript del Worker.
- `npm audit --audit-level=high`.
- Smoke tests HTTP de la página, estilos, módulos TypeScript y recursos estáticos.
- `wrangler deploy --dry-run` para empaquetar el Worker y los assets sin credenciales.

La CI no requiere secretos de producción ni modifica datos de Supabase.

## Documentación del proyecto

- `AGENTS.md`: reglas operativas y de gobernanza.
- `MEMORY.md`: snapshot del proyecto y handoffs operativos.
- `spec/constitution.md`: constitución y principios no negociables.
- `spec/contracts/deployment.contract.md`: contrato HTTP y de entorno de Cloudflare Workers.
- `spec/contracts/ci.contract.md`: contrato de validación continua.
- `spec/Feature-002/spec.md`: especificación del despliegue en Cloudflare.
