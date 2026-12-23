import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/app/AppShell'
import { ProtectedRoute, RoleRoute } from '@/features/auth/guards'
import { HomePage } from '@/pages/HomePage'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { InventoryPage } from '@/pages/InventoryPage'
import { LoginPage } from '@/pages/LoginPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { SalesPage } from '@/pages/SalesPage'
import { CustomersPage } from '@/pages/CustomersPage'
import { PurchasesPage } from '@/pages/PurchasesPage'
import { SuppliersPage } from '@/pages/SuppliersPage'
import { ProductsPage } from '@/pages/ProductsPage'
import { CategoriesPage } from '@/pages/CategoriesPage'
import { UsersPage } from '@/pages/UsersPage'
import { ProfilePage } from '@/pages/ProfilePage'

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
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route
            path="/sales"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'SELLER']}>
                <SalesPage />
              </RoleRoute>
            }
          />
          <Route
            path="/customers"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'SELLER']}>
                <CustomersPage />
              </RoleRoute>
            }
          />
          <Route
            path="/purchases"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <PurchasesPage />
              </RoleRoute>
            }
          />
          <Route
            path="/suppliers"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <SuppliersPage />
              </RoleRoute>
            }
          />
          <Route
            path="/products"
            element={
              <RoleRoute allowedRoles={['ADMIN']}>
                <ProductsPage />
              </RoleRoute>
            }
          />
          <Route
            path="/categories"
            element={
              <RoleRoute allowedRoles={['ADMIN']}>
                <CategoriesPage />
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
          <Route
            path="/inventory/adjustments"
            element={
              <RoleRoute allowedRoles={['ADMIN', 'WAREHOUSE']}>
                <InventoryPage adjustmentOpenOnMount />
              </RoleRoute>
            }
          />
          <Route path="/home" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  )
}
