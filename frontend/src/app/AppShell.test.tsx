import { cleanup, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { AppShell } from '@/app/AppShell'
import { renderWithSession } from '@/test/renderWithSession'

afterEach(cleanup)

describe('AppShell navigation', () => {
  it('shows sales and customers to seller but not inventory adjustments', () => {
    renderWithSession(<AppShell>Contenido</AppShell>, { role: 'SELLER' })

    expect(screen.getByRole('link', { name: 'Ventas' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Clientes' })).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Ajustes de inventario' }),
    ).not.toBeInTheDocument()
  })

  it('does not show sales or customers to warehouse users', () => {
    renderWithSession(<AppShell>Contenido</AppShell>, { role: 'WAREHOUSE' })

    expect(screen.queryByRole('link', { name: 'Ventas' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Clientes' })).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Ajustes de inventario' }),
    ).toBeInTheDocument()
  })

  it('shows users link only to admins', () => {
    renderWithSession(<AppShell>Contenido</AppShell>, { role: 'ADMIN' })
    expect(screen.getByRole('link', { name: 'Usuarios' })).toBeInTheDocument()
    cleanup()

    renderWithSession(<AppShell>Contenido</AppShell>, { role: 'SELLER' })
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
    cleanup()

    renderWithSession(<AppShell>Contenido</AppShell>, { role: 'WAREHOUSE' })
    expect(screen.queryByRole('link', { name: 'Usuarios' })).not.toBeInTheDocument()
  })
})
