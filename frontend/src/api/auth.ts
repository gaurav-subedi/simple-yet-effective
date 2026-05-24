import client, { BASE_URL } from './client'
import axios from 'axios'
import type { User } from './types'

export async function register(username: string, email: string, password: string): Promise<User> {
  const { data } = await client.post('/auth/register', { username, email, password })
  return data
}

export async function login(username: string, password: string): Promise<{ access_token: string; refresh_token: string }> {
  const { data } = await client.post(
    '/auth/login',
    new URLSearchParams({ username, password }),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  )
  return { access_token: data.access_token, refresh_token: data.refresh_token }
}

export async function refreshTokens(refreshToken: string): Promise<{ access_token: string; refresh_token: string }> {
  const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refresh_token: refreshToken })
  return { access_token: data.access_token, refresh_token: data.refresh_token }
}

export async function getMe(): Promise<User> {
  const { data } = await client.get('/auth/me')
  return data
}
