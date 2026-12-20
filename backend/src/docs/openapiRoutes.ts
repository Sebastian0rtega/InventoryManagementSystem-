/**
 * @openapi
 * /api/health:
 *   get:
 *     tags: [Health]
 *     summary: Estado del servicio
 *     security: []
 *     responses:
 *       '200': { description: Servicio disponible }
 * /api/health/database:
 *   get:
 *     tags: [Health]
 *     summary: Estado de la conexión PostgreSQL
 *     security: []
 *     responses:
 *       '200': { description: Base de datos conectada }
 *       '503': { description: Base de datos no disponible }
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Registrar vendedor
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/RegistroInput' }
 *     responses:
 *       '201': { description: Usuario registrado }
 *       '400': { description: Datos inválidos }
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Iniciar sesión y obtener JWT
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/LoginInput' }
 *     responses:
 *       '200':
 *         description: Sesión iniciada
 *         headers:
 *           X-Request-Id: { $ref: '#/components/headers/RequestId' }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/LoginOutput' }
 *       '401':
 *         description: Credenciales inválidas
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '429': { description: Demasiados intentos de inicio de sesión }
 * /api/auth/me:
 *   get:
 *     tags: [Auth]
 *     summary: Obtener usuario autenticado
 *     responses:
 *       '200':
 *         description: Usuario actual
 *         headers:
 *           X-Request-Id: { $ref: '#/components/headers/RequestId' }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/UsuarioActual' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/users:
 *   get:
 *     tags: [Users]
 *     summary: Listar usuarios (ADMIN)
 *     responses:
 *       '200': { description: Usuarios paginados }
 *       '403': { description: Rol sin permiso }
 *   post:
 *     tags: [Users]
 *     summary: Crear usuario (ADMIN)
 *     responses:
 *       '201': { description: Usuario creado }
 *       '400': { description: Datos inválidos }
 *       '403': { description: Rol sin permiso }
 * /api/users/{id}:
 *   get:
 *     tags: [Users]
 *     summary: Obtener usuario por ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Usuario encontrado }
 *       '404': { description: Usuario no encontrado }
 *   patch:
 *     tags: [Users]
 *     summary: Actualizar usuario propio o como ADMIN
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Usuario actualizado }
 *       '403': { description: Rol sin permiso }
 *       '404': { description: Usuario no encontrado }
 * /api/users/{id}/status:
 *   patch:
 *     tags: [Users]
 *     summary: Activar o desactivar usuario (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Estado actualizado }
 *       '403': { description: Rol sin permiso }
 * /api/stores:
 *   get:
 *     tags: [Stores]
 *     summary: Listar tiendas disponibles según el rol
 *     description: ADMIN recibe todas las tiendas; SELLER y WAREHOUSE solo su tienda asignada.
 *     responses:
 *       '200':
 *         description: Listado de tiendas
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Tienda' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '403':
 *         description: Rol sin permiso
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/stores/{id}:
 *   get:
 *     tags: [Stores]
 *     summary: Obtener detalle de una tienda por ID
 *     description: SELLER y WAREHOUSE solo pueden consultar su propia tienda asignada.
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200':
 *         description: Tienda encontrada
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Tienda' }
 *       '400':
 *         description: ID inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '403':
 *         description: Sin permisos para acceder a esta tienda
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '404':
 *         description: Tienda no encontrada
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/dashboard/summary:
 *   get:
 *     tags: [Dashboard]
 *     summary: Resumen de métricas del dashboard filtrable por fecha y tienda
 *     description: ADMIN ve todas las métricas y tiendas; SELLER ve ventas e inventario de su tienda; WAREHOUSE ve compras e inventario de su tienda.
 *     parameters:
 *       - { in: query, name: storeId, schema: { type: integer } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *     responses:
 *       '200':
 *         description: Métricas resumidas y listas recientes
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/DashboardSummary' }
 *       '400':
 *         description: Parámetros de filtro inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/dashboard/export:
 *   get:
 *     tags: [Dashboard]
 *     summary: Exportar reporte real en formato Excel (.xlsx)
 *     description: Genera un libro Excel con las hojas permitidas según el rol del usuario autenticado.
 *     parameters:
 *       - { in: query, name: storeId, schema: { type: integer } }
 *       - { in: query, name: from, schema: { type: string, format: date } }
 *       - { in: query, name: to, schema: { type: string, format: date } }
 *     responses:
 *       '200':
 *         description: Archivo Excel descargable
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema: { type: string, format: binary }
 *       '400':
 *         description: Parámetros de filtro inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/categories:
 *   get:
 *     tags: [Categories]
 *     summary: Listar categorías
 *     responses:
 *       '200': { description: Categorías }
 *   post:
 *     tags: [Categories]
 *     summary: Crear categoría (ADMIN)
 *     responses:
 *       '201': { description: Categoría creada }
 *       '400': { description: Datos inválidos }
 * /api/categories/{id}:
 *   get:
 *     tags: [Categories]
 *     summary: Obtener categoría por ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Categoría encontrada }
 *       '404': { description: Categoría no encontrada }
 *   patch:
 *     tags: [Categories]
 *     summary: Actualizar categoría (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Categoría actualizada }
 *       '404': { description: Categoría no encontrada }
 *   delete:
 *     tags: [Categories]
 *     summary: Eliminar categoría (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Categoría eliminada }
 *       '409': { description: Categoría asociada a productos }
 * /api/products:
 *   get:
 *     tags: [Products]
 *     summary: Listar productos con filtros y paginación
 *     responses:
 *       '200': { description: Productos }
 *   post:
 *     tags: [Products]
 *     summary: Crear producto (ADMIN)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ProductoInput' }
 *     responses:
 *       '201': { description: Producto creado }
 *       '400': { description: Datos inválidos }
 * /api/products/{id}:
 *   get:
 *     tags: [Products]
 *     summary: Obtener producto por ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Producto encontrado }
 *       '404': { description: Producto no encontrado }
 *   patch:
 *     tags: [Products]
 *     summary: Actualizar producto (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Producto actualizado }
 *       '404': { description: Producto no encontrado }
 *   delete:
 *     tags: [Products]
 *     summary: Desactivar producto (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Producto desactivado }
 *       '404': { description: Producto no encontrado }
 * /api/suppliers:
 *   get:
 *     tags: [Suppliers]
 *     summary: Listar proveedores (ADMIN, WAREHOUSE)
 *     responses:
 *       '200': { description: Proveedores }
 *   post:
 *     tags: [Suppliers]
 *     summary: Crear proveedor (ADMIN)
 *     responses:
 *       '201': { description: Proveedor creado }
 *       '400': { description: Datos inválidos }
 * /api/suppliers/{id}:
 *   get:
 *     tags: [Suppliers]
 *     summary: Obtener proveedor por ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Proveedor encontrado }
 *       '404': { description: Proveedor no encontrado }
 *   patch:
 *     tags: [Suppliers]
 *     summary: Actualizar proveedor (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Proveedor actualizado }
 *       '404': { description: Proveedor no encontrado }
 *   delete:
 *     tags: [Suppliers]
 *     summary: Desactivar proveedor (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Proveedor desactivado }
 *       '404': { description: Proveedor no encontrado }
 * /api/customers:
 *   get:
 *     tags: [Customers]
 *     summary: Listar clientes (ADMIN, SELLER)
 *     responses:
 *       '200': { description: Clientes }
 *   post:
 *     tags: [Customers]
 *     summary: Crear cliente (ADMIN, SELLER)
 *     responses:
 *       '201': { description: Cliente creado }
 *       '400': { description: Datos inválidos }
 * /api/customers/{id}:
 *   get:
 *     tags: [Customers]
 *     summary: Obtener cliente por ID
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Cliente encontrado }
 *       '404': { description: Cliente no encontrado }
 *   patch:
 *     tags: [Customers]
 *     summary: Actualizar cliente (ADMIN, SELLER)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Cliente actualizado }
 *       '404': { description: Cliente no encontrado }
 *   delete:
 *     tags: [Customers]
 *     summary: Desactivar cliente (ADMIN)
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Cliente desactivado }
 *       '404': { description: Cliente no encontrado }
 * /api/purchases:
 *   post:
 *     tags: [Purchases]
 *     summary: Crear compra con entrada de stock atómica
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CrearCompraInput' }
 *     responses:
 *       '201': { description: Compra creada }
 *       '400': { description: Datos inválidos }
 *       '403': { description: WAREHOUSE solo puede comprar para su tienda }
 *       '409': { description: Documento duplicado }
 *   get:
 *     tags: [Purchases]
 *     summary: Listar compras; WAREHOUSE solo ve su tienda
 *     parameters:
 *       - { in: query, name: supplierId, schema: { type: integer } }
 *       - { in: query, name: storeId, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
 *     responses:
 *       '200': { description: Compras paginadas y limitadas por tienda para WAREHOUSE }
 *       '403': { description: Rol sin permiso }
 * /api/purchases/{id}:
 *   get:
 *     tags: [Purchases]
 *     summary: Obtener compra; WAREHOUSE solo consulta su tienda
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Compra con detalles }
 *       '404': { description: Compra no encontrada en el ámbito del usuario }
 * /api/sales:
 *   post:
 *     tags: [Sales]
 *     summary: Crear venta con salida de stock atómica
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/CrearVentaInput' }
 *     responses:
 *       '201': { description: Venta creada }
 *       '400': { description: Datos inválidos }
 *       '409': { description: Stock insuficiente }
 *   get:
 *     tags: [Sales]
 *     summary: Listar ventas
 *     parameters:
 *       - { in: query, name: storeId, schema: { type: integer } }
 *       - { in: query, name: customerId, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
 *     responses:
 *       '200': { description: Ventas paginadas }
 * /api/sales/{id}:
 *   get:
 *     tags: [Sales]
 *     summary: Obtener venta con detalles
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *     responses:
 *       '200': { description: Venta encontrada }
 *       '404': { description: Venta no encontrada }
 * /api/inventory:
 *   get:
 *     tags: [Inventory]
 *     summary: Listar stock con filtros y paginación
 *     parameters:
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: storeId, schema: { type: integer } }
 *       - { in: query, name: status, schema: { type: string, enum: [NORMAL, LOW, OUT] } }
 *       - { in: query, name: sort, schema: { type: string, enum: [stock_actual, '-stock_actual'] } }
 *     responses:
 *       '200':
 *         description: Inventario; SELLER y WAREHOUSE quedan limitados a su tienda
 *         headers:
 *           X-Request-Id: { $ref: '#/components/headers/RequestId' }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/InventarioListOutput' }
 *       '400':
 *         description: Parámetros inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '403':
 *         description: Rol sin permiso
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/inventory/adjustments:
 *   post:
 *     tags: [Inventory]
 *     summary: Ajustar stock manualmente y registrar dirección del movimiento
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AjusteInventarioInput' }
 *     responses:
 *       '201':
 *         description: Ajuste y movimiento AJUSTE_ENTRADA o AJUSTE_SALIDA registrados
 *         headers:
 *           X-Request-Id: { $ref: '#/components/headers/RequestId' }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/InventarioAdjustmentOutput' }
 *       '400':
 *         description: Datos inválidos
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '403':
 *         description: Rol sin permiso o tienda ajena
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '409':
 *         description: Stock insuficiente para una salida
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 * /api/inventory/{id}/movements:
 *   get:
 *     tags: [Inventory]
 *     summary: Consultar bitácora de movimientos de inventario
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: integer } }
 *       - { in: query, name: page, schema: { type: integer, minimum: 1, default: 1 } }
 *       - { in: query, name: limit, schema: { type: integer, minimum: 1, maximum: 100, default: 20 } }
 *     responses:
 *       '200':
 *         description: Movimientos paginados; solo lectura
 *         headers:
 *           X-Request-Id: { $ref: '#/components/headers/RequestId' }
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/InventarioMovementsOutput' }
 *       '401':
 *         description: Token ausente o inválido
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '403':
 *         description: Rol sin permiso o tienda ajena
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 *       '404':
 *         description: Inventario no encontrado
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
export const openapiRouteDocumentation = true;