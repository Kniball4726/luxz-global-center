# Feature-002 Tasks

1. [x] Registrar especificación y contrato de despliegue en Cloudflare Workers.
2. [x] Agregar tests de endpoints compartidos, Worker y rutas del frontend.
3. [x] Extraer servicios de servidor compartidos en `src/server/`.
4. [x] Crear Worker con Static Assets en `worker/index.ts` y `wrangler.jsonc`.
5. [x] Eliminar archivos, dependencias y configuración de plataformas de despliegue anteriores.
6. [x] Renombrar la configuración de tipos y scripts al Worker (`tsconfig.worker.json`, `build:worker`).
7. [x] Actualizar el frontend para consumir `/api/public-config` y `/api/exchange-rates`.
8. [x] Añadir scripts, `.dev.vars.example`, `.gitignore` y documentación de despliegue.
9. [x] Actualizar constitución, AGENTS.md, contratos y memoria sincronizada.
10. [x] Ejecutar tests, type-check, build, smoke y validación `wrangler deploy --dry-run`.
