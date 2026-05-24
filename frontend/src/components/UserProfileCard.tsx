import { useEffect, useRef } from 'react'
import type { User } from '../api/types'

interface Props {
  user: User
  position: { x: number; y: number }
  onClose: () => void
}

export default function UserProfileCard({ user, position, onClose }: Props) {
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (cardRef.current && !cardRef.current.contains(e.target as Node)) {
        onClose()
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [onClose])

  const CARD_HEIGHT = 200
  const overflowsBottom = position.y + CARD_HEIGHT + 8 > window.innerHeight

  const style: React.CSSProperties = {
    position: 'fixed',
    left: Math.min(position.x, window.innerWidth - 240),
    top: overflowsBottom ? position.y - CARD_HEIGHT - 8 : position.y + 8,
    zIndex: 100,
  }

  return (
    <div ref={cardRef} style={style} className="w-56 bg-[#1e1f22] rounded-xl shadow-2xl overflow-hidden">
      <div className="h-12 bg-[#5865f2]" />
      <div className="px-4 pb-4">
        <div className="w-14 h-14 rounded-full bg-[#313338] border-4 border-[#1e1f22] flex items-center justify-center -mt-7 mb-2">
          <span className="text-xl font-bold text-white">
            {user.username[0].toUpperCase()}
          </span>
        </div>
        <p className="text-base font-bold text-[#f2f3f5]">{user.username}</p>
        <div className="mt-3 pt-3 border-t border-[#2b2d31]">
          <p className="text-xs font-semibold text-[#80848e] uppercase tracking-wide mb-1">Email</p>
          <p className="text-sm text-[#dbdee1]">{user.email}</p>
        </div>
      </div>
    </div>
  )
}
