import client from './client'
import type { User } from './types'

export async function searchUsers(username: string): Promise<User[]> {
  const { data } = await client.get('/users', { params: { username } })
  return data
}
