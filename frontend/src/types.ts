export interface Room { id: number; slug: string; title: string; host_name: string; category: string; is_live: boolean; viewer_count: number }
export interface Clip { id: number; room_id: number; title: string; timestamp_sec: number; created_by: string; upvotes: number }
export interface Message { id: number; room_id: number; author_name: string; body: string; client_nonce: string | null; created_at: string }
export interface MessagePage { messages: Message[]; next_since_id: number }
export interface ApiErrorBody { error: { code: string; message: string } }
export interface PendingMessage { nonce: string; author_name: string; body: string; status: "sending" | "failed"; error?: string }
