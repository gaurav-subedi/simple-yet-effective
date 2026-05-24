import client from './client'
import type { Conversation, Message } from './types'

export async function getConversations(): Promise<Conversation[]> {
  const { data } = await client.get('/conversations')
  return data
}

export async function createConversation(participantIds: string[], name?: string): Promise<Conversation> {
  const { data } = await client.post('/conversations', { participant_ids: participantIds, name })
  return data
}

export async function getMessages(
  conversationId: string,
  limit = 50,
  before?: string,
): Promise<Message[]> {
  const { data } = await client.get(`/conversations/${conversationId}/messages`, {
    params: { limit, ...(before && { before }) },
  })
  return data
}
