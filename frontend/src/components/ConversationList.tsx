import { useEffect, useState } from 'react'
import { useConversationStore } from '../store/conversationStore'
import { useAuthStore } from '../store/authStore'
import type { Conversation, User } from '../api/types'
import NewConversationModal from './NewConversationModal'
import UserProfileCard from './UserProfileCard'

function conversationLabel(conversation: Conversation, myId: string): string {
  const others = conversation.participants.filter((p) => p.user_id !== myId && p.user.id !== myId)
  if (others.length === 0) return 'You'
  if (others.length === 1) return others[0].user.username
  return conversation.name ?? others.map((p) => p.user.username).join(', ')
}

export default function ConversationList() {
  const { conversations, activeId, setActiveId, load, unreadIds, onlineUserIds } = useConversationStore()
  const user = useAuthStore((s) => s.user)
  const logout = useAuthStore((s) => s.logout)
  const [showModal, setShowModal] = useState(false)
  const [profileCard, setProfileCard] = useState<{ user: User; x: number; y: number } | null>(null)

  useEffect(() => {
    load()
  }, [])

  return (
    <>
      <aside className="w-60 flex flex-col bg-[#2b2d31]">
        <div className="px-3 pt-4 pb-2 flex items-center justify-between">
          <p className="text-xs font-semibold text-[#80848e] uppercase tracking-wide px-2">
            Direct Messages
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="text-[#80848e] hover:text-[#dbdee1] transition-colors px-2 text-lg leading-none"
            title="New message"
          >
            +
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2">
          {conversations.length === 0 && (
            <p className="text-xs text-[#4e5058] text-center mt-6">No conversations yet</p>
          )}
          {conversations.map((c) => {
            const myId = user?.id ?? ''
            const others = c.participants.filter((p) => p.user_id !== myId && p.user.id !== myId)
            const isOnline = others.length === 1 && onlineUserIds.has(others[0].user_id)

            return (
              <button
                key={c.id}
                onClick={() => setActiveId(c.id)}
                className={`w-full text-left px-2 py-1.5 rounded text-sm transition-colors mb-0.5 flex items-center gap-2 ${
                  activeId === c.id
                    ? 'bg-[#404249] text-[#f2f3f5]'
                    : unreadIds.has(c.id)
                    ? 'text-[#f2f3f5] font-semibold hover:bg-[#35373c]'
                    : 'text-[#80848e] hover:bg-[#35373c] hover:text-[#dbdee1]'
                }`}
              >
                <span className="relative flex-shrink-0">
                  <span className="text-[#80848e]">@</span>
                  {isOnline && (
                    <span className="absolute -bottom-0.5 -right-1 w-2 h-2 rounded-full bg-green-500 border-2 border-[#2b2d31]" />
                  )}
                </span>
                {conversationLabel(c, myId)}
              </button>
            )
          })}
        </div>

        <div className="p-3 bg-[#232428] flex items-center justify-between">
          <span
            className="text-sm font-medium text-[#f2f3f5] cursor-pointer hover:text-white transition-colors"
            onClick={(e) => user && setProfileCard({ user, x: e.clientX, y: e.clientY })}
          >
            {user?.username}
          </span>
          <button
            onClick={logout}
            className="text-xs text-[#80848e] hover:text-[#dbdee1] transition-colors"
          >
            Sign out
          </button>
        </div>
      </aside>

      {showModal && <NewConversationModal onClose={() => setShowModal(false)} />}
      {profileCard && (
        <UserProfileCard
          user={profileCard.user}
          position={{ x: profileCard.x, y: profileCard.y }}
          onClose={() => setProfileCard(null)}
        />
      )}
    </>
  )
}
