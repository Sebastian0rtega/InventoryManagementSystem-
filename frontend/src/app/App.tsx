import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/app/AppShell'
import { ProtectedRoute, RoleRoute } from '@/features/auth/guards'
import { HomePage } from '@/pages/HomePage'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { InventoryPage } from '@/pages/InventoryPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { CatalogPage } from '@/pages/CatalogPage'
import { ContactsPage } from '@/pages/ContactsPage'
import { ProfilePage } from '@/pages/ProfilePage'
import { TransactionsPage } from '@/pages/TransactionsPage'
import { UsersPage } from '@/pages/UsersPage'

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forbidden" element={<ForbiddenPage />} />
      <Route element={<ProtectedRoute />}>
        <Route
          element={
            <AppShell>
              <Outlet />
            </AppShell>
          }
        >
          <Route path="/" element={<HomePage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route
            path="/inventory/adjustments"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <InventoryPage adjustmentOpenOnMount />
              </RoleRoute>
            }
          />
          <Route path="/products" element={<CatalogPage />} />
          <Route path="/customers" element={<ContactsPage kind="customers" />} />
          <Route
            path="/suppliers"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <ContactsPage kind="suppliers" />
              </RoleRoute>
            }
          />
          <Route
            path="/sales"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'SELLER']}>
                <TransactionsPage kind="sales" />
              </RoleRoute>
            }
          />
          <Route
            path="/purchases"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <TransactionsPage kind="purchases" />
              </RoleRoute>
            }
          />
          <Route
            path="/users"
            element={
              <RoleRoute allowedRoles={['ADMIN']}>
                <UsersPage />
              </RoleRoute>
            }
          />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
