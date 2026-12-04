import type { ApiErrorBody, Clip, Message, MessagePage, Room } from "./types";

export class ApiError extends Error {
  constructor(public code: string, message: string, public status: number) { super(message); }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, { headers: { "Content-Type": "application/json" }, ...init });
  } catch {
    throw new ApiError("network", "Can't reach the server. Check your connection.", 0);
  }
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ApiErrorBody | null;
    throw new ApiError(body?.error.code ?? "unknown", body?.error.message ?? "Something went wrong.", res.status);
  }
  return res.json() as Promise<T>;
}

const post = (body: unknown): RequestInit => ({ method: "POST", body: JSON.stringify(body) });

export const api = {
  rooms: (q = "") => request<Room[]>(`/rooms?q=${encodeURIComponent(q)}`),
  clips: (slug: string, sort: "timestamp" | "upvotes") => request<Clip[]>(`/rooms/${slug}/clips?sort=${sort}`),
  addClip: (slug: string, title: string, timestamp_sec: number, created_by: string) =>
    request<Clip>(`/rooms/${slug}/clips`, post({ title, timestamp_sec, created_by })),
  upvote: (id: number) => request<Clip>(`/clips/${id}/upvote`, { method: "POST" }),
  messages: (slug: string, sinceId: number) => request<MessagePage>(`/rooms/${slug}/messages?since_id=${sinceId}`),
  sendMessage: (slug: string, author_name: string, body: string, client_nonce: string) =>
    request<Message>(`/rooms/${slug}/messages`, post({ author_name, body, client_nonce })),
};
