import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import type { Message, PendingMessage } from "./types";

export function ChatComposer({ onSend }: { onSend: (body: string) => void }) {
  const [body, setBody] = useState("");
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    onSend(text);
    setBody("");
  };
  return (
    <form className="composer" onSubmit={submit}>
      <input aria-label="Message" value={body} maxLength={500} onChange={(e) => setBody(e.target.value)} placeholder="Say something about the stream" />
      <button type="submit" disabled={!body.trim()}>Send</button>
    </form>
  );
}

export default function ChatPanel({ slug, handle }: { slug: string; handle: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [pending, setPending] = useState<PendingMessage[]>([]);
  const [pollError, setPollError] = useState(false);
  const lastId = useRef(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages([]); setPending([]); lastId.current = 0;
    let stopped = false;
    const poll = async () => {
      try {
        const page = await api.messages(slug, lastId.current);
        if (stopped) return;
        lastId.current = page.next_since_id;
        if (page.messages.length) setMessages((m) => [...m, ...page.messages.filter((n) => !m.some((o) => o.id === n.id))]);
        setPollError(false);
      } catch { if (!stopped) setPollError(true); }
    };
    poll();
    const t = setInterval(poll, 3000);
    return () => { stopped = true; clearInterval(t); };
  }, [slug]);

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight }); }, [messages, pending]);

  const send = async (body: string, nonce = crypto.randomUUID()) => {
    setPending((p) => [...p.filter((x) => x.nonce !== nonce), { nonce, author_name: handle, body, status: "sending" }]);
    try {
      const saved = await api.sendMessage(slug, handle, body, nonce);
      setPending((p) => p.filter((x) => x.nonce !== nonce));
      setMessages((m) => (m.some((o) => o.id === saved.id) ? m : [...m, saved]));
      lastId.current = Math.max(lastId.current, saved.id);
    } catch (e) {
      const msg = e instanceof ApiError ? e.message : "Message failed.";
      setPending((p) => p.map((x) => (x.nonce === nonce ? { ...x, status: "failed", error: msg } : x)));
    }
  };

  return (
    <section className="chat" aria-label="Chat">
      <h2>Chat</h2>
      {pollError && <p role="alert" className="banner">Chat is reconnecting…</p>}
      <div className="messages" ref={listRef}>
        {messages.length === 0 && pending.length === 0 && <p className="empty">No messages yet. Start the conversation.</p>}
        {messages.map((m) => (<p key={m.id}><b>{m.author_name}</b> {m.body}</p>))}
        {pending.map((p) => (
          <p key={p.nonce} className={`pending ${p.status}`}>
            <b>{p.author_name}</b> {p.body}{" "}
            {p.status === "sending" ? <i>Sending…</i> : (
              <span role="alert">{p.error} <button onClick={() => send(p.body, p.nonce)}>Retry</button></span>
            )}
          </p>
        ))}
      </div>
      <ChatComposer onSend={(b) => send(b)} />
    </section>
  );
}
