import { Link } from 'react-router-dom'
import { useSession } from '@/features/auth/sessionContext'
import {
  canAccessCustomers,
  canAccessPurchases,
  canAccessSales,
  canAccessSuppliers,
  canAdjustInventory,
  canManageCatalog,
  canManageUsers,
} from '@/features/auth/permissions'

export function HomePage() {
  const { user } = useSession()
  const role = user?.rol.nombre_rol
  const cards = [
    {
      title: 'Inventario',
      description: 'Consulta existencias y movimientos.',
      to: '/inventory',
    },
    {
      title: 'Productos',
      description:
        role && canManageCatalog(role)
          ? 'Administra productos y categorías.'
          : 'Consulta los productos disponibles.',
      to: '/products',
    },
    ...(role && canAccessSales(role)
      ? [
          {
            title: 'Ventas',
            description: 'Registra ventas y consulta su historial.',
            to: '/sales',
          },
        ]
      : []),
    ...(role && canAccessPurchases(role)
      ? [
          {
            title: 'Compras',
            description: 'Registra compras y entradas de stock.',
            to: '/purchases',
          },
        ]
      : []),
    ...(role && canAccessCustomers(role)
      ? [
          {
            title: 'Clientes',
            description: 'Mantén actualizados los datos de clientes.',
            to: '/customers',
          },
        ]
      : []),
    ...(role && canAccessSuppliers(role)
      ? [
          {
            title: 'Proveedores',
            description: 'Consulta proveedores y sus datos.',
            to: '/suppliers',
          },
        ]
      : []),
    ...(role && canAdjustInventory(role)
      ? [
          {
            title: 'Ajustes',
            description: 'Registra entradas y salidas manuales.',
            to: '/inventory/adjustments',
          },
        ]
      : []),
    ...(role && canManageUsers(role)
      ? [
          {
            title: 'Usuarios',
            description: 'Administra accesos y roles.',
            to: '/users',
          },
        ]
      : []),
  ]

  return (
    <section className="management-page" aria-labelledby="welcome-title">
      <header className="management-heading">
        <div>
          <span className="management-overline">ESPACIO DE TRABAJO</span>
          <h1 id="welcome-title">Hola, {user?.nombre}</h1>
          <p>Accede a las herramientas disponibles para tu rol.</p>
        </div>
      </header>
      <div className="management-card-grid">
        {cards.map((card) => (
          <Link className="management-link-card" key={card.to} to={card.to}>
            <strong>{card.title}</strong>
            <span>{card.description}</span>
            <span className="management-card-action">Abrir módulo →</span>
          </Link>
        ))}
      </div>
    </section>
  )
}
