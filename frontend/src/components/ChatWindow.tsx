import { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { getMessages } from '../api/conversations'
import { useAuthStore } from '../store/authStore'
import { useConversationStore } from '../store/conversationStore'
import { BASE_URL } from '../api/client'
import type { Message, User } from '../api/types'

const WS_BASE = BASE_URL.replace(/^http/, 'ws')
import MessageInput from './MessageInput'
import UserProfileCard from './UserProfileCard'

interface Props {
  conversationId: string
}

export default function ChatWindow({ conversationId }: Props) {
  const user = useAuthStore((s) => s.user)
  const token = useAuthStore((s) => s.token)
  const conversations = useConversationStore((s) => s.conversations)
  const conversation = conversations.find((c) => c.id === conversationId) ?? null

  const [messages, setMessages] = useState<Message[]>([])
  const [hasMore, setHasMore] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({})
  const [readStatus, setReadStatus] = useState<Record<string, string | null>>({})
  const [profileCard, setProfileCard] = useState<{ user: User; x: number; y: number } | null>(null)

  const bottomRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const typingTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const lastTypingSent = useRef(0)

  // Initialize read status from conversation participants
  useEffect(() => {
    if (!conversation) return
    const status: Record<string, string | null> = {}
    conversation.participants.forEach((p) => {
      status[p.user_id] = p.last_read_at
    })
    setReadStatus(status)
  }, [conversationId, conversation?.participants.length])

  useEffect(() => {
    setMessages([])
    setHasMore(true)
    setTypingUsers({})

    getMessages(conversationId).then((msgs) => {
      setMessages(msgs.reverse())
      setHasMore(msgs.length === 50)
      setTimeout(() => bottomRef.current?.scrollIntoView(), 0)
    })

    const ws = new WebSocket(`${WS_BASE}/ws/${conversationId}?token=${token}`)

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: 'read' }))
    }

    ws.onmessage = (event) => {
      const data = JSON.parse(event.data)

      if (data.type === 'message') {
        const message: Message = data
        setMessages((prev) => [...prev, message])
        setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 0)
        // mark as read if it's not my message
        if (data.sender?.id !== user?.id && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: 'read' }))
        }
      } else if (data.type === 'typing') {
        const { user_id, username } = data
        setTypingUsers((prev) => ({ ...prev, [user_id]: username }))
        clearTimeout(typingTimers.current[user_id])
        typingTimers.current[user_id] = setTimeout(() => {
          setTypingUsers((prev) => {
            const next = { ...prev }
            delete next[user_id]
            return next
          })
        }, 3000)
      } else if (data.type === 'read') {
        const { user_id, last_read_at } = data
        setReadStatus((prev) => ({ ...prev, [user_id]: last_read_at }))
      }
    }

    wsRef.current = ws

    return () => {
      ws.close()
      Object.values(typingTimers.current).forEach(clearTimeout)
    }
  }, [conversationId])

  function sendTyping() {
    const now = Date.now()
    if (now - lastTypingSent.current > 2000 && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'typing' }))
      lastTypingSent.current = now
    }
  }

  function sendMessage(content: string) {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'message', content }))
      wsRef.current.send(JSON.stringify({ type: 'read' }))
    }
  }

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore || messages.length === 0) return
    setLoadingMore(true)
    const oldest = messages[0]
    const older = await getMessages(conversationId, 50, oldest.id)
    setLoadingMore(false)
    if (older.length === 0) {
      setHasMore(false)
      return
    }
    const scroll = scrollRef.current
    const prevHeight = scroll?.scrollHeight ?? 0
    setMessages((prev) => [...older.reverse(), ...prev])
    setHasMore(older.length === 50)
    requestAnimationFrame(() => {
      if (scroll) scroll.scrollTop = scroll.scrollHeight - prevHeight
    })
  }, [conversationId, messages, loadingMore, hasMore])

  function handleScroll() {
    if (scrollRef.current?.scrollTop === 0) loadMore()
  }

  // Find the last message I sent that all other participants have read
  const seenMessageId = useMemo(() => {
    if (!user || !conversation) return null
    const others = conversation.participants.filter((p) => p.user_id !== user.id)
    if (others.length === 0) return null

    for (let i = messages.length - 1; i >= 0; i--) {
      const m = messages[i]
      if (m.sender.id !== user.id) continue
      const allRead = others.every((p) => {
        const readAt = readStatus[p.user_id]
        return readAt && new Date(readAt) >= new Date(m.created_at)
      })
      if (allRead) return m.id
    }
    return null
  }, [messages, readStatus, user, conversation])

  const typingNames = Object.values(typingUsers)

  return (
    <div className="flex flex-col flex-1 h-full bg-[#313338]">
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-2"
      >
        <div className="flex flex-col justify-end min-h-full gap-0">
          {loadingMore && (
            <p className="text-xs text-[#80848e] text-center py-2">Loading...</p>
          )}
          {messages.map((m) => {
            const isMe = m.sender.id === user?.id
            return (
              <div key={m.id} className="flex flex-col mt-4">
                <div className="flex items-baseline gap-2 mb-0.5">
                  <span
                    className={`text-sm font-semibold cursor-pointer hover:underline ${isMe ? 'text-[#00a8fc]' : 'text-[#f2f3f5]'}`}
                    onClick={(e) => setProfileCard({ user: m.sender, x: e.clientX, y: e.clientY })}
                  >
                    {m.sender.username}
                  </span>
                  <span className="text-xs text-[#4e5058]">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <p className="text-sm text-[#dbdee1] leading-relaxed">{m.content}</p>
                {m.id === seenMessageId && (
                  <p className="text-xs text-[#4e5058] mt-0.5 text-right">Seen</p>
                )}
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      {typingNames.length > 0 && (
        <div className="px-4 pb-1">
          <p className="text-xs text-[#80848e] italic">
            {typingNames.length === 1
              ? `${typingNames[0]} is typing...`
              : `${typingNames.slice(0, -1).join(', ')} and ${typingNames.at(-1)} are typing...`}
          </p>
        </div>
      )}

      <MessageInput onSend={sendMessage} onTyping={sendTyping} />

      {profileCard && (
        <UserProfileCard
          user={profileCard.user}
          position={{ x: profileCard.x, y: profileCard.y }}
          onClose={() => setProfileCard(null)}
        />
      )}
    </div>
  )
}
