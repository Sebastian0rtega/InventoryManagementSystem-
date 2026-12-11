import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useLocation, type Location } from 'react-router-dom'
import { z } from 'zod'
import { useSession } from '@/features/auth/sessionContext'
import type { LoginInput } from '@/shared/api/types'
import './LoginPage.css'

const loginSchema = z.object({
  email: z.email('Ingresa un correo electrónico válido.'),
  password: z.string().min(1, 'Ingresa tu contraseña.'),
})

type LoginRedirectState = {
  from: Pick<Location, 'pathname'> & Partial<Pick<Location, 'search' | 'hash'>>
}

function isLoginRedirectState(value: unknown): value is LoginRedirectState {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('from' in value) ||
    typeof value.from !== 'object' ||
    value.from === null ||
    !('pathname' in value.from) ||
    typeof value.from.pathname !== 'string' ||
    !value.from.pathname.startsWith('/')
  ) {
    return false
  }

  return true
}

function getDestination(state: unknown): string {
  if (!isLoginRedirectState(state) || state.from?.pathname === '/login') {
    return '/inventory'
  }

  const { pathname, search, hash } = state.from
  return `${pathname}${search ?? ''}${hash ?? ''}`
}

export function LoginPage() {
  const { login, token, user } = useSession()
  const location = useLocation()
  const [requestError, setRequestError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (token && user) {
    return <Navigate to={getDestination(location.state)} replace />
  }

  const submit = handleSubmit(async (input) => {
    setRequestError(null)
    try {
      await login(input)
    } catch (error: unknown) {
      setRequestError(
        error instanceof Error
          ? error.message
          : 'No se pudo iniciar sesión. Inténtalo de nuevo.',
      )
    }
  })

  return (
    <main className="login-screen">
      <section className="login-card" aria-labelledby="login-title">
        <aside className="login-aside">
          <div className="login-brand">
            <span className="login-brand-mark" aria-hidden="true">
              I
            </span>
            <span>
              <strong>Inventory</strong>
              <small>GESTIÓN DE STOCK</small>
            </span>
          </div>
          <div className="login-aside-copy">
            <span className="login-overline">CONTROL DE INVENTARIO</span>
            <h2>Todo en orden, desde un solo lugar.</h2>
            <p>
              Existencias, movimientos y operaciones conectadas para que tu equipo
              trabaje con claridad.
            </p>
          </div>
          <ul className="login-highlights">
            <li>Visibilidad de stock y movimientos</li>
            <li>Compras y ventas con trazabilidad</li>
            <li>Acceso según el rol de cada persona</li>
          </ul>
          <span className="login-aside-footer">Inventory Management System</span>
        </aside>

        <div className="login-panel">
          <header className="login-heading">
            <span className="login-overline">BIENVENIDO DE NUEVO</span>
            <h1 id="login-title">Iniciar sesión</h1>
            <p>Ingresa con tu cuenta para acceder al inventario.</p>
          </header>
          <form className="login-form" onSubmit={submit} noValidate>
            <div className="login-field">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                className="login-input"
                type="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={errors.email ? 'email-error' : undefined}
                {...register('email')}
              />
              {errors.email && (
                <p id="email-error" className="login-field-error" role="alert">
                  {errors.email.message}
                </p>
              )}
            </div>
            <div className="login-field">
              <label htmlFor="password">Contraseña</label>
              <input
                id="password"
                className="login-input"
                type="password"
                autoComplete="current-password"
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? 'password-error' : undefined}
                {...register('password')}
              />
              {errors.password && (
                <p id="password-error" className="login-field-error" role="alert">
                  {errors.password.message}
                </p>
              )}
            </div>
            {requestError && (
              <p className="login-request-error" role="alert">
                <span aria-hidden="true">!</span>
                {requestError}
              </p>
            )}
            <button className="login-submit" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Ingresando…' : 'Ingresar'}
              {!isSubmitting && <span aria-hidden="true">→</span>}
            </button>
          </form>
          <p className="login-security-note">
            Tu acceso está protegido y limitado por el rol de tu cuenta.
          </p>
        </div>
      </section>
    </main>
  )
}
