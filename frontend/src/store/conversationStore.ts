import { create } from 'zustand'
import type { Conversation } from '../api/types'
import { getConversations, createConversation } from '../api/conversations'

interface ConversationState {
  conversations: Conversation[]
  activeId: string | null
  unreadIds: Set<string>
  onlineUserIds: Set<string>
  setActiveId: (id: string) => void
  markUnread: (id: string) => void
  markRead: (id: string) => void
  setOnlineUsers: (ids: string[]) => void
  setUserOnline: (id: string) => void
  setUserOffline: (id: string) => void
  load: () => Promise<void>
  create: (participantIds: string[], name?: string) => Promise<Conversation>
}

export const useConversationStore = create<ConversationState>((set) => ({
  conversations: [],
  activeId: null,
  unreadIds: new Set<string>(),
  onlineUserIds: new Set<string>(),

  setOnlineUsers: (ids) => set({ onlineUserIds: new Set(ids) }),

  setUserOnline: (id) =>
    set((state) => ({ onlineUserIds: new Set([...state.onlineUserIds, id]) })),

  setUserOffline: (id) =>
    set((state) => ({
      onlineUserIds: new Set([...state.onlineUserIds].filter((x) => x !== id)),
    })),

  setActiveId: (id) =>
    set((state) => ({
      activeId: id,
      unreadIds: new Set([...state.unreadIds].filter((x) => x !== id)),
    })),

  markUnread: (id) =>
    set((state) => ({ unreadIds: new Set([...state.unreadIds, id]) })),

  markRead: (id) =>
    set((state) => ({
      unreadIds: new Set([...state.unreadIds].filter((x) => x !== id)),
    })),

  load: async () => {
    const conversations = await getConversations()
    set({ conversations })
  },

  create: async (participantIds, name) => {
    const conversation = await createConversation(participantIds, name)
    set((state) => ({ conversations: [conversation, ...state.conversations] }))
    return conversation
  },
}))
