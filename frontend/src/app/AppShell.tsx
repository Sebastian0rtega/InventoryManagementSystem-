import { NavLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useSession } from '@/features/auth/sessionContext'
import {
  canAccessModule,
  canAdjustInventory,
  type ModulePermission,
  type UserRole,
} from '@/features/auth/permissions'
import './AppShell.css'

type AppShellProps = {
  children: ReactNode
}

type NavigationItem = {
  label: string
  to: string
  module: ModulePermission
}

function getNavigationItems(role: UserRole): NavigationItem[] {
  const items: NavigationItem[] = [
    { label: 'Resumen', to: '/', module: 'dashboard' },
    { label: 'Inventario', to: '/inventory', module: 'inventory' },
    { label: 'Ventas', to: '/sales', module: 'sales' },
    { label: 'Clientes', to: '/customers', module: 'customers' },
    { label: 'Compras', to: '/purchases', module: 'purchases' },
    { label: 'Proveedores', to: '/suppliers', module: 'suppliers' },
    { label: 'Productos', to: '/products', module: 'products' },
    { label: 'Categorías', to: '/categories', module: 'categories' },
    { label: 'Usuarios', to: '/users', module: 'users' },
  ]

  if (canAdjustInventory(role)) {
    items.push({
      label: 'Ajustes de inventario',
      to: '/inventory/adjustments',
      module: 'inventory',
    })
  }

  return items.filter((item) => canAccessModule(role, item.module))
}

export function AppShell({ children }: AppShellProps) {
  const { user, logout } = useSession()
  const navigationItems = user ? getNavigationItems(user.rol.nombre_rol) : []

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Navegación principal">
        <NavLink className="brand" to="/">
          <span className="brand-mark" aria-hidden="true">
            I
          </span>
          <span>
            <strong>Inventory</strong>
            <small>GESTIÓN DE STOCK</small>
          </span>
        </NavLink>

        <span className="nav-label">ESPACIO DE TRABAJO</span>
        <nav className="primary-nav">
          {navigationItems.map(({ label, to }) => (
            <NavLink
              key={to}
              className={({ isActive }) =>
                `nav-link${isActive ? ' nav-link-active' : ''}`
              }
              end={to === '/'}
              to={to}
            >
              <span className="nav-indicator" aria-hidden="true" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className="status-dot" aria-hidden="true" />
          <span>Entorno de desarrollo</span>
        </div>
      </aside>

      <div className="main-column">
        <header className="topbar">
          <span className="topbar-context">Plataforma de inventario</span>
          <div className="session-menu">
            <span className="avatar" aria-hidden="true">
              {user?.nombre.slice(0, 1).toUpperCase()}
            </span>
            <span className="user-label">
              {user?.nombre} · {user?.rol.nombre_rol}
            </span>
            <button type="button" onClick={logout}>
              Cerrar sesión
            </button>
          </div>
        </header>
        <main className="main-content">{children}</main>
        <footer className="page-footer">
          <span>Inventory Management System</span>
          <span>Frontend</span>
        </footer>
      </div>
    </div>
  )
}
