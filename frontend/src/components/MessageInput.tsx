import { useState } from 'react'

interface Props {
  onSend: (content: string) => void
  onTyping?: () => void
}

export default function MessageInput({ onSend, onTyping }: Props) {
  const [text, setText] = useState('')

  function submit() {
    const trimmed = text.trim()
    if (!trimmed) return
    onSend(trimmed)
    setText('')
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); submit() }} className="px-4 pb-6 pt-2">
      <div className="flex items-end gap-2 bg-[#383a40] rounded-lg px-4 py-2">
        <textarea
          value={text}
          onChange={(e) => { setText(e.target.value); onTyping?.() }}
          onKeyDown={handleKeyDown}
          rows={1}
          placeholder="Message..."
          className="flex-1 resize-none bg-transparent text-[#dbdee1] placeholder-[#4e5058] text-sm focus:outline-none"
        />
        <button
          type="submit"
          disabled={!text.trim()}
          className="text-[#80848e] hover:text-[#dbdee1] disabled:opacity-30 transition-colors text-sm pb-0.5"
        >
          ↵
        </button>
      </div>
    </form>
  )
}
