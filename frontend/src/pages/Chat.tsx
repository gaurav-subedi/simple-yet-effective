import ConversationList from '../components/ConversationList'
import ChatWindow from '../components/ChatWindow'
import { useConversationStore } from '../store/conversationStore'
import { useNotificationSocket } from '../hooks/useNotificationSocket'

export default function Chat() {
  useNotificationSocket()
  const activeId = useConversationStore((s) => s.activeId)

  return (
    <div className="flex h-screen">
      <ConversationList />
      <main className="flex-1 flex bg-[#313338] overflow-hidden">
        {activeId ? (
          <ChatWindow key={activeId} conversationId={activeId} />
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-[#4e5058] text-sm">Select a conversation to start chatting</p>
          </div>
        )}
      </main>
    </div>
  )
}
