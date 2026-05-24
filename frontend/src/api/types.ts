export interface User {
  id: string
  email: string
  username: string
  is_active: boolean
  created_at: string
}

export interface Participant {
  user_id: string
  user: User
  joined_at: string
  last_read_at: string | null
}

export interface Conversation {
  id: string
  name: string | null
  created_at: string
  participants: Participant[]
}

export interface Message {
  id: string
  conversation_id: string
  sender: User
  content: string
  created_at: string
}
