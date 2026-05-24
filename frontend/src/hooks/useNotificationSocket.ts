import { useEffect } from 'react'
import { useAuthStore } from '../store/authStore'
import { useConversationStore } from '../store/conversationStore'
import { BASE_URL } from '../api/client'

const WS_BASE = BASE_URL.replace(/^http/, 'ws')

export function useNotificationSocket() {
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)

  useEffect(() => {
    if (!user || !token) return

    const ws = new WebSocket(`${WS_BASE}/ws/notifications?token=${token}`)

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)
      const store = useConversationStore.getState()

      if (data.type === 'new_message') {
        if (data.conversation_id !== store.activeId) {
          store.markUnread(data.conversation_id)
        }
      } else if (data.type === 'online_users') {
        store.setOnlineUsers(data.user_ids)
      } else if (data.type === 'presence') {
        if (data.status === 'online') {
          store.setUserOnline(data.user_id)
        } else {
          store.setUserOffline(data.user_id)
        }
      }
    }

    ws.onerror = () => {}

    return () => ws.close()
  }, [user?.id, token])
}
