# Frontend

Aplicación React + TypeScript creada con Vite. La versión LTS de referencia es
Node 24 (ver `.nvmrc`).

## Inicio local

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Configura `VITE_API_BASE_URL` en `.env` con la URL accesible de la API. La
aplicación falla al arrancar con un mensaje explícito si falta o no es válida.

## Módulos disponibles

- **Inventario**: consulta, filtros, movimientos y ajustes autorizados por rol.
- **Ventas**: historial paginado, detalle y registro con cliente/productos; el
  servidor valida stock y calcula el total antes de confirmar la operación.
- **Clientes**: búsqueda, paginación, creación y edición para ADMIN/SELLER;
  ADMIN también puede desactivar clientes.

Las ventas y clientes se muestran solo a ADMIN y SELLER. Los usuarios ADMIN
seleccionan la tienda mediante su ID porque la API todavía no expone un listado
de tiendas; SELLER usa la tienda asignada por el backend.

## Comandos

```text
npm run dev          servidor local
npm run api:types    genera tipos desde la API local
npm run lint         ESLint
npm run format:check verificación de formato
npm test             pruebas Vitest
npm run test:e2e     smoke E2E con Playwright
npm run build        compilación de producción
npm run verify       lint, formato, pruebas y build
```

La carpeta `frontend/` tiene su propio `package.json` y `package-lock.json`; las
dependencias del backend en la raíz no se comparten.

## Tipos OpenAPI

Para regenerar los tipos no hace falta usar staging. Levanta el backend local
con `docker compose --env-file backend/.env up -d database api` desde la raíz y
ejecuta `npm run api:types` desde `frontend/`. El comando obtiene
`http://localhost:3000/api/docs.json` y actualiza
`src/shared/api/schema.d.ts`; revisa y versiona el resultado junto con cualquier
cambio de contrato del backend.

## Pruebas y accesibilidad

Las pruebas de integración usan MSW para interceptar la API sin depender de
staging. Vitest ejecuta pruebas unitarias, de componentes y accesibilidad con
Testing Library, `user-event` y `jest-axe`. La cobertura se genera como señal
diagnóstica, sin umbral que sustituya escenarios funcionales:

```powershell
npm test -- --coverage
npm run test:e2e
```

Playwright usa Chromium. Instálalo una vez antes de la primera ejecución:

```powershell
npx playwright install chromium
```

El workflow `frontend-ci.yml` prepara el backend local para regenerar los tipos,
ejecuta lint, pruebas y build, y publica el reporte de cobertura como artefacto.
Las pruebas E2E de Playwright cubren login, filtros y ajustes de inventario,
permisos por rol, respuestas 401/403, registro de ventas y creación de clientes.
Interceptan la API para que sean repetibles y no dependan de AWS ni de credenciales
reales; no sustituyen un smoke test del entorno de staging.
