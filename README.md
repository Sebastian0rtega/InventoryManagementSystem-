# Inventory Management System

Plataforma web de gestión de inventario con una aplicación **React + TypeScript**
y una API **Node.js + Express + TypeScript**, respaldadas por **PostgreSQL**
(Sequelize ORM).

El frontend ofrece inicio de sesión y navegación por rol, consulta y ajuste de
inventario, administración del catálogo y contactos, registro e historial de
compras y ventas, y gestión de usuarios y perfil. Las operaciones respetan los
permisos y restricciones de tienda de la API. El resumen entrega accesos a los
módulos; todavía no presenta métricas agregadas porque la API no expone un
endpoint de reportes. La aplicación completa se puede ejecutar con Docker
Compose.

> 📌 **Sprint 1**: Para consultar la guía de la demostración mínima de 9 pasos y la colección de Postman, consulta el [README de Sprint 1](docs/README-sprint-1.md).

---

##  Requisitos Previos

Asegúrate de contar con los siguientes componentes instalados en tu sistema:
- **Node.js**: `v24` para el frontend; `v22` para construir la imagen del backend.
- **npm**: `v11` o superior para el frontend.
- **PostgreSQL**: `v15` o superior (o Docker / Docker Desktop).
- **Git**.

---

##  Instalación y Variables de Entorno

### 1. Clonar el repositorio
```bash
git clone https://github.com/Sebastian0rtega/InventoryManagementSystem-.git
cd InventoryManagementSystem-
```

### 2. Instalar dependencias
```bash
# Desde la raíz del repositorio
npm ci --prefix backend
npm ci --prefix frontend
```

### 3. Configurar variables de entorno
Copia el ejemplo que vive en `backend/` para crear `backend/.env`:
```bash
# Desde la raíz del repositorio
cp backend/.env.example backend/.env
```
En PowerShell puedes usar `Copy-Item backend\.env.example backend\.env`. Edita el archivo según tus credenciales locales. No subas `.env` al repositorio.

### Frontend
Desde la raíz, instala las dependencias del frontend y ejecuta sus verificaciones:
```bash
npm ci --prefix frontend
npm run verify
npm run test:e2e --prefix frontend
```

`npm run verify` desde la raíz delega en el paquete frontend y ejecuta lint,
comprobación Prettier, pruebas y build.

Para desarrollo interactivo, copia `frontend/.env.example` a `frontend/.env` y
ejecuta `npm run dev --prefix frontend`. La aplicación necesita una API
accesible en `VITE_API_BASE_URL`.

##  Comandos para Docker, Migraciones, Seeders y Servidor

### Observabilidad y cierre ordenado
`GET /api/health` es liveness y responde sin consultar PostgreSQL. `GET /api/health/database` es readiness y devuelve `503` si la base de datos no está disponible. Cada respuesta incluye `X-Request-Id`: se acepta un UUID válido recibido del proxy o se genera uno nuevo. Los logs se emiten como JSON con método, ruta (sin query string), estado, duración e identificador; los errores técnicos quedan solo en los logs del servidor.

Para consultar logs recientes o seguir una solicitud por su identificador:
```bash
docker compose logs --since=5m api
docker compose logs -f api | grep --line-buffered "UUID-DE-LA-RESPUESTA"
```

Para observar el cierre ordenado, el servidor deja de aceptar solicitudes, espera las conexiones HTTP activas y cierra Sequelize. El límite es 15 segundos:
```bash
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/health/database
docker compose stop --timeout 15 api
```

### Integración continua
El workflow `backend-ci` se ejecuta en cada Pull Request dirigido a `dev` y en cada push a `dev`. Instala las dependencias con `npm ci`, compila, ejecuta lint, prepara una base PostgreSQL exclusiva de CI, corre las pruebas y construye la imagen Docker. El check falla si hay menos de 7 suites o 82 pruebas aprobadas.

Para bloquear integraciones con CI rojo, en GitHub configura una regla de protección para `dev` que exija Pull Request y el check `backend-ci`; activa también la prohibición de force-push y borrado de la rama. La revisión humana sigue siendo obligatoria.

### Seguridad de dependencias
La revisión de npm audit, controles HTTP, imagen y política de actualización está documentada en [docs/semana-4-security-review.md](docs/semana-4-security-review.md). No ejecutes `npm audit fix --force`: un hallazgo moderado de Sequelize propone un downgrade incompatible.

### Docker
El archivo `docker-compose.yaml` está en la raíz del repositorio. Para levantar
la aplicación completa en desarrollo, crea la configuración local a partir del
ejemplo y ejecuta los comandos desde la raíz:
```bash
cp backend/.env.example backend/.env
docker compose --env-file backend/.env build --no-cache
docker compose --env-file backend/.env up -d database
docker compose --env-file backend/.env run --rm migrate
docker compose --env-file backend/.env up -d api frontend
docker compose --env-file backend/.env ps
curl --fail http://localhost:3000/api/health/database
curl --fail http://localhost:8080/healthz
```

Compose exige `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET` y `PORT`; si falta una, informa que variable debe definirse. Dentro de la red, la API usa `database:5432`; PostgreSQL no publica su puerto en el host por defecto. El healthcheck de la API consulta `/api/health/database` y espera a que PostgreSQL este saludable. `backend/.env.example` usa `localhost` para ejecutar el backend directamente en el host; Compose reemplaza ese valor por `database`.

La interfaz queda disponible en `http://localhost:8080` y enruta las
solicitudes `/api/` al servicio `api` mediante Nginx. Para publicar el frontend
en otro origen, configura `VITE_API_BASE_URL` con una URL absoluta accesible
desde el navegador; para el proxy del mismo origen se usa `/api` (valor
predeterminado). `FRONTEND_PORT` permite cambiar el puerto publicado.

Al crear un volumen nuevo, `docker/db/init.sql` también crea `inventory_test_db` para las pruebas.

Los cambios de esquema se ejecutan explicitamente mediante el servicio one-shot `migrate`; no ejecuta seeders demo. Para desarrollo local, los seeders pueden aplicarse manualmente despues de configurar `ADMIN_PASSWORD`: `docker compose --env-file backend/.env run --rm migrate npm run db:seed`. No ejecutar seeders demo en produccion.

Los datos sobreviven a recrear `api` y a `docker compose down`, porque PostgreSQL usa el volumen nombrado `pgdata`. Para borrar intencionalmente ese volumen y todos sus datos locales, ejecutar `docker compose down -v`.

#### Imagen de producción del backend
Desde la raíz del repositorio, construye la imagen identificándola con el SHA del commit:
```bash
GIT_SHA=$(git rev-parse HEAD)
docker build \
  --pull \
  --build-arg VCS_REF="$GIT_SHA" \
  --tag inventory-backend:"$GIT_SHA" \
  --file backend/Dockerfile \
  backend
```

El Dockerfile instala dependencias con `npm ci`, compila sin incluir las pruebas y crea una imagen final con dependencias de producción, ejecutada como el usuario no root `node`. No copia archivos `.env` ni incorpora credenciales. Para ejecutarla, proporciona un archivo de variables seguro fuera de la imagen:
```bash
docker run --rm \
  --publish 3000:3000 \
  --env-file /ruta/segura/backend.env \
  inventory-backend:"$GIT_SHA"
```

El archivo debe definir las variables requeridas por la API (`PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` y `JWT_SECRET`). `DB_HOST` debe ser una dirección de PostgreSQL accesible desde el contenedor; `localhost` dentro del contenedor apunta al propio contenedor. Comprueba la API con `curl http://localhost:3000/api/health`.

#### Frontend
La imagen del frontend usa Node 24 para compilar y Nginx para servir el build
estático, con fallback de rutas SPA y proxy de `/api/` al backend. Compose la
construye junto con los demás servicios; verifica la página y el endpoint de
salud con `http://localhost:8080/` y `http://localhost:8080/healthz`.

###  Migraciones y Seeders (Sequelize CLI)
Para ejecutar las migraciones (creación de tablas) y popular los datos semilla (roles, tienda inicial y usuario admin y vendedor de demostracion): los comandos se ejecutan desde la carpeta backend/
```bash
# Ejecutar migraciones
npm run db:migrate

# Ejecutar seeders
npm run db:seed

# Deshacer seeders (opcional)
npm run db:seed:undo

# Compilar y revisar estilo
npm run build
npm run lint
```

### Pruebas automatizadas
Desde `backend/`, con PostgreSQL disponible y `DB_NAME_TEST` apuntando a una base aislada:
```bash
npm run db:test:setup
npm test
```
`db:test:setup` revierte migraciones, vuelve a migrar y ejecuta seeders **solo en `DB_NAME_TEST`**. No lo ejecutes contra la base de producción. Jest usa valores locales de prueba para las variables de aplicación si no hay `.env`, pero las pruebas de integración fallan explícitamente si PostgreSQL no está disponible.

### Swagger y Bruno
- Swagger UI: `http://localhost:3000/api/docs`; especificación: `http://localhost:3000/api/docs.json`.
- En Bruno, ejecuta primero los requests de `setup/` para obtener `tokenWarehouse`. La carpeta `inventory/` incluye listado, ajustes de entrada/salida, consulta de movimientos y casos de autorización.

###  Servidor de Desarrollo y Producción
```bash
# Iniciar servidor de desarrollo con recarga automática (ts-node-dev)
npm run dev

# Compilar proyecto a JavaScript (TypeScript build)
npm run build

# Iniciar servidor compilado en modo producción
npm start
```

---

## 📂 Estructura del Backend

```
backend/
├── .env.example
├── package.json
├── tsconfig.json
├── src/
│   ├── server.ts
│   ├── app.ts
│   ├── config/
│   ├── config/           # Entorno y conexiones de base de datos
│   ├── controllers/      # auth, users, categories, products, suppliers,
│   │                     # customers, purchases, sales e inventory
│   ├── docs/             # OpenAPI y anotaciones de rutas
│   ├── middlewares/      # Autenticación, autorización, validación y errores
│   ├── migrations/       # Migraciones de Sequelize
│   ├── models/           # Modelos y relaciones de Sequelize
│   ├── routes/           # Rutas Express por módulo
│   ├── seeders/          # Datos iniciales y de demostración
│   ├── services/         # Lógica de negocio por módulo
│   ├── types/            # Extensiones de tipos de Express
│   ├── utils/            # Errores y utilidades compartidas
│   ├── validators/       # Esquemas de validación de compras, ventas e inventario
│   └── __tests__/        # Pruebas unitarias y de integración
```

---

##  Listado de Endpoints y Roles

### Roles de Usuario Canónicos
- **`ADMIN`**: Administrador Global. Acceso total a usuarios, categorías y gestión de catálogo.
- **`SELLER`**: Vendedor. Acceso a consulta de productos y ventas (Rol asignado por defecto al registrarse).
- **`WAREHOUSE`**: Bodeguero. Acceso a gestión de inventarios y movimientos de stock.

### Tabla de Endpoints API

| Método | Ruta | Propósito | Acceso |
| :--- | :--- | :--- | :--- |
| **GET** | `/api/health` | Estado del servicio web | Público |
| **GET** | `/api/health/database` | Estado de conexión a PostgreSQL | Público |
| **POST** | `/api/auth/register` | Registrar usuario (aprendizaje) | Público |
| **POST** | `/api/auth/login` | Validar credenciales y obtener JWT | Público |
| **GET** | `/api/auth/me` | Obtener usuario autenticado y su rol | Token |
| **GET** | `/api/users` | Listar usuarios del sistema | Admin |
| **GET** | `/api/users/:id` | Obtener usuario por ID | Token |
| **POST** | `/api/users` | Crear usuario con rol específico | Admin |
| **PATCH** | `/api/users/:id` | Actualizar datos de usuario | Token (Propio/Admin) |
| **PATCH** | `/api/users/:id/status` | Activar/Desactivar usuario | Admin |
| **GET** | `/api/categories` | Listar categorías | Token |
| **POST** | `/api/categories` | Crear categoría | Admin |
| **PATCH** | `/api/categories/:id` | Editar categoría | Admin |
| **DELETE** | `/api/categories/:id` | Eliminar categoría | Admin |
| **GET** | `/api/products` | Listar productos (Paginación/Búsqueda) | Token |
| **GET** | `/api/products/:id` | Obtener detalle de un producto | Token |
| **POST** | `/api/products` | Crear nuevo producto | Admin |
| **PATCH** | `/api/products/:id` | Actualizar producto | Admin |
| **DELETE** | `/api/products/:id` | Desactivar producto (Soft delete) | Admin |
| **GET/POST** | `/api/suppliers` | Listar y crear proveedores | Admin / Warehouse lectura; Admin creación |
| **GET/PATCH/DELETE** | `/api/suppliers/:id` | Ver, editar y desactivar proveedor | Admin / Warehouse lectura; Admin escritura |
| **GET/POST** | `/api/customers` | Listar y crear clientes | Admin / Seller |
| **GET/PATCH/DELETE** | `/api/customers/:id` | Ver, editar y desactivar cliente | Admin / Seller lectura y edición; Admin desactivación |
| **POST/GET** | `/api/purchases` | Crear y listar compras con paginación | Admin / Warehouse (solo su tienda) |
| **GET** | `/api/purchases/:id` | Obtener compra con detalles | Admin / Warehouse (solo su tienda) |
| **POST/GET** | `/api/sales` | Crear y listar ventas con paginación | Admin / Seller |
| **GET** | `/api/sales/:id` | Obtener venta con detalles | Admin / Seller |
| **GET** | `/api/inventory` | Consultar stock, búsqueda y filtros | Admin / Seller / Warehouse (tienda propia para Seller/Warehouse) |
| **POST** | `/api/inventory/adjustments` | Ajustar stock y registrar entrada o salida | Admin / Warehouse |
| **GET** | `/api/inventory/:id/movements` | Consultar bitácora de movimientos | Admin / Warehouse (tienda propia) |
| **GET** | `/api/docs` | Swagger UI | Público |
| **GET** | `/api/docs.json` | Especificación OpenAPI | Público |

---

##  Credenciales de Demostración (Sin secretos reales)

> [!NOTE]
> Estas credwenciales son únicamente para entornos de prueba locales/desarrollo y se alimentan de la semilla (`db:seed`).

- **Administrador Global (Admin)**:
  - **Email**: `admin@inventory.com`
  - **Password**: valor de `ADMIN_PASSWORD` en tu `.env`
- **Vendedor Demo (Seller)**:
  - **Email**: `vendedor.demo@example.com`
  - **Password**: valor de `ADMIN_PASSWORD` en tu `.env` con sufijo `-seller`
- **Bodeguero Demo (Warehouse)**:
  - **Email**: `bodega@empresa.com`
  - **Password**: valor de `ADMIN_PASSWORD` en tu `.env` con sufijo `-warehouse`

En Bruno, configura `adminPassword`, `sellerPassword` y `warehousePassword` en el
environment `local` para que coincidan con `ADMIN_PASSWORD` y sus sufijos.

---

##  Problemas Conocidos y Decisiones Técnicas

1. **Arquitectura en Capas Decoplada (Controladores vs. Servicios)**:
   - Toda la lógica de negocio se encuentra en la capa `services/`. Los controladores en `controllers/` son delgados y únicamente se encargan del parseo HTTP y respuestas.
2. **Propiedades de Modelos en TypeScript (`declare`)**:
   - Se utiliza la palabra clave `declare` en la definición de propiedades de los modelos Sequelize (`export class Usuario extends Model { declare email: string; }`) para evitar el "class property shadowing" al compilar TypeScript con `target: ES2022`.
3. **Manejo de Duplicados en Base de Datos**:
   - En lugar de confiar únicamente en verificaciones previas (`findOne`), se capturan las excepciones `SequelizeUniqueConstraintError` para garantizar la seguridad ante solicitudes concurrentes (*race-condition safe*), retornando un código `409 Conflict`.
4. **Respuesta Estándar de Errores**:
   - Todos los errores devuelven una estructura uniforme:
     ```json
     {
       "success": false,
       "error": {
         "code": "VALIDATION_ERROR | CONFLICT | UNAUTHORIZED | FORBIDDEN | NOT_FOUND | INTERNAL_SERVER_ERROR",
         "message": "Mensaje comprensible",
         "details": []
       }
     }
     ```
5. **Desactivación Lógica de Productos (*Soft Delete*)**:
   - Los productos eliminados mediante `DELETE /api/products/:id` no se borran físicamente de la base de datos para no romper la trazabilidad histórica de compras y ventas. En su lugar, se actualiza el atributo `activo: false`.
6. **Tienda del rol WAREHOUSE**:
  - Las compras creadas, listadas o consultadas por WAREHOUSE quedan limitadas a la tienda asignada al usuario; el `storeId` de la petición no amplía ese ámbito.
7. **Dirección de ajustes manuales**:
  - La bitácora persiste `AJUSTE_ENTRADA` o `AJUSTE_SALIDA`. El valor histórico `AJUSTE` se conserva permitido para no invalidar registros antiguos.
