export interface DiaryEntry {
  id: string
  content: string
  tag: string
  created_at: string
  embedding?: number[]
  /** One of the eight Plutchik groups; null when the writer picked none. */
  mood?: string | null
  /** 1..3, only meaningful together with `mood`. */
  mood_intensity?: number | null
}

export interface SearchResult {
  id: string
  content: string
  created_at: string
  /** Single tag on the entry; may be null for older rows */
  tag?: string | null
  /** RPC may omit when not returned */
  similarity?: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
}