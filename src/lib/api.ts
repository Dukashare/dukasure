import type { User } from 'firebase/auth'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
    this.name = 'ApiError'
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  user?: User | null,
): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body && !headers.has('content-type')) headers.set('content-type', 'application/json')
  if (user) headers.set('authorization', `Bearer ${await user.getIdToken()}`)

  const response = await fetch(`${API_BASE_URL}/api/v1${path}`, { ...options, headers })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const message = typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string'
      ? body.error
      : `API request failed with status ${response.status}`
    throw new ApiError(message, response.status)
  }
  return body as T
}
