import { z } from 'zod'

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().refine((value) => {
    if (value.startsWith('/') && !value.startsWith('//')) {
      return true
    }

    try {
      new URL(value)
      return true
    } catch {
      return false
    }
  }, 'VITE_API_BASE_URL debe ser una URL absoluta o una ruta del mismo origen.'),
})

export function parseFrontendEnv(
  environment: Record<string, unknown>,
  origin = 'http://localhost',
) {
  const result = envSchema.safeParse(environment)

  if (!result.success) {
    const details = result.error.issues.map(({ message }) => message).join(' ')

    throw new Error(
      `Configuración del frontend inválida: ${details} Copia .env.example a .env y configura la URL de la API.`,
    )
  }

  return {
    apiBaseUrl: new URL(result.data.VITE_API_BASE_URL, origin)
      .toString()
      .replace(/\/+$/, ''),
  }
}

const origin =
  typeof window === 'undefined' ? 'http://localhost' : window.location.origin
export const env = parseFrontendEnv(import.meta.env, origin)
