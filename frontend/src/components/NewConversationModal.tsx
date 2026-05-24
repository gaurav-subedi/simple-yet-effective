import { useState, useEffect, useRef } from 'react'
import { searchUsers } from '../api/users'
import { useConversationStore } from '../store/conversationStore'
import { useAuthStore } from '../store/authStore'
import type { User } from '../api/types'

interface Props {
  onClose: () => void
}

export default function NewConversationModal({ onClose }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<User[]>([])
  const [selected, setSelected] = useState<User[]>([])
  const [groupName, setGroupName] = useState('')
  const [searching, setSearching] = useState(false)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { conversations, create, setActiveId } = useConversationStore()
  const me = useAuthStore((s) => s.user)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    setSearching(true)
    const timer = setTimeout(async () => {
      try {
        const users = await searchUsers(query.trim())
        setResults(users.filter((u) => !selected.some((s) => s.id === u.id)))
      } finally {
        setSearching(false)
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [query, selected])

  function toggleUser(user: User) {
    setSelected((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    )
    setQuery('')
    setResults([])
    inputRef.current?.focus()
  }

  async function handleMessageSelf() {
    const existing = conversations.find((c) => c.participants.length === 1)
    if (existing) {
      setActiveId(existing.id)
      onClose()
      return
    }
    setCreating(true)
    try {
      const conversation = await create([], undefined)
      setActiveId(conversation.id)
      onClose()
    } catch {
      setError('Something went wrong.')
    } finally {
      setCreating(false)
    }
  }

  async function handleCreate() {
    if (selected.length === 0 || creating) return
    setError(null)

    if (selected.length === 1) {
      const targetId = selected[0].id
      const existing = conversations.find(
        (c) =>
          c.participants.length === 2 &&
          c.participants.some((p) => p.user_id === targetId || p.user.id === targetId)
      )
      if (existing) {
        setActiveId(existing.id)
        onClose()
        return
      }
    }

    setCreating(true)
    try {
      const participantIds = selected.map((u) => u.id)
      const name = selected.length > 1 && groupName.trim() ? groupName.trim() : undefined
      const conversation = await create(participantIds, name)
      setActiveId(conversation.id)
      onClose()
    } catch (err: unknown) {
      const res = (err as { response?: { data?: { detail?: unknown } } })?.response?.data?.detail
      if (Array.isArray(res)) {
        setError(res.map((d: { msg?: string }) => d.msg).join(', '))
      } else {
        setError(typeof res === 'string' ? res : 'Something went wrong. Please try again.')
      }
    } finally {
      setCreating(false)
    }
  }

  function handleBackdropClick(e: React.MouseEvent<HTMLDivElement>) {
    if (e.target === e.currentTarget) onClose()
  }

  const isGroup = selected.length > 1

  return (
    <div
      onClick={handleBackdropClick}
      className="fixed inset-0 bg-black/60 flex items-center justify-center z-50"
    >
      <div className="bg-[#2b2d31] rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="px-4 pt-4 pb-3 border-b border-[#1e1f22]">
          <h2 className="text-base font-semibold text-[#f2f3f5] mb-3">New Message</h2>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {selected.map((u) => (
                <span
                  key={u.id}
                  onClick={() => toggleUser(u)}
                  className="flex items-center gap-1 bg-[#5865f2] text-white text-xs px-2 py-1 rounded-full cursor-pointer hover:bg-[#4752c4]"
                >
                  {u.id === me?.id ? `${u.username} (you)` : u.username}
                  <span className="opacity-70">✕</span>
                </span>
              ))}
            </div>
          )}

          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={selected.length === 0 ? 'Find a user...' : 'Add more users...'}
            className="w-full bg-[#1e1f22] text-[#dbdee1] placeholder-[#4e5058] text-sm rounded px-3 py-2 focus:outline-none"
          />

          {isGroup && (
            <input
              type="text"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Group name (optional)"
              className="w-full bg-[#1e1f22] text-[#dbdee1] placeholder-[#4e5058] text-sm rounded px-3 py-2 focus:outline-none mt-2"
            />
          )}

          {error && <p className="text-xs text-red-400 mt-2">{error}</p>}
        </div>

        <div className="max-h-56 overflow-y-auto">
          {searching && (
            <p className="text-xs text-[#80848e] text-center py-4">Searching...</p>
          )}

          {!searching && query.trim() && results.length === 0 && (
            <p className="text-xs text-[#80848e] text-center py-4">No users found</p>
          )}
          {results.map((user) => (
            <button
              key={user.id}
              onClick={() => toggleUser(user)}
              className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[#35373c] transition-colors text-left"
            >
              <div className="w-8 h-8 rounded-full bg-[#5865f2] flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                {user.username[0].toUpperCase()}
              </div>
              <div>
                <p className="text-sm font-medium text-[#f2f3f5]">{user.username}</p>
                <p className="text-xs text-[#80848e]">{user.email}</p>
              </div>
            </button>
          ))}
        </div>

        <div className="px-4 py-3 border-t border-[#1e1f22] flex items-center justify-between">
          {selected.length === 0 && (
            <button
              onClick={handleMessageSelf}
              disabled={creating}
              className="text-xs text-[#80848e] hover:text-[#dbdee1] disabled:opacity-40 transition-colors"
            >
              Message yourself
            </button>
          )}
          <button
            onClick={handleCreate}
            disabled={selected.length === 0 || creating}
            className="bg-[#5865f2] hover:bg-[#4752c4] disabled:opacity-40 text-white text-sm font-medium px-4 py-1.5 rounded transition-colors ml-auto"
          >
            {creating ? 'Opening...' : isGroup ? 'Create Group' : 'Open DM'}
          </button>
        </div>
      </div>
    </div>
  )
}
