import { useEffect, useState } from "react";
import { api, ApiError } from "./api";
import ChatPanel from "./ChatPanel";
import ClipTimeline from "./ClipTimeline";
import { formatTime } from "./format";
import type { Room } from "./types";

const HANDLE = "viewer_" + Math.floor(Math.random() * 900 + 100);

export default function App() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  const [query, setQuery] = useState("");
  const [slug, setSlug] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [playhead, setPlayhead] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => {
      api.rooms(query).then((r) => { setRooms(r); setError(""); setSlug((s) => s ?? r[0]?.slug ?? null); })
        .catch((e: ApiError) => setError(e.message));
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  const room = rooms?.find((r) => r.slug === slug) ?? null;
  useEffect(() => { setPlayhead(0); }, [slug]);
  useEffect(() => {
    if (!room?.is_live) return;
    const t = setInterval(() => setPlayhead((p) => p + 1), 1000);
    return () => clearInterval(t);
  }, [room?.slug, room?.is_live]);

  return (
    <div className="shell">
      <aside>
        <h1>PulseStream</h1>
        <input aria-label="Search rooms" placeholder="Search rooms" value={query} onChange={(e) => setQuery(e.target.value)} />
        {error && <p role="alert" className="banner">{error}</p>}
        {rooms === null && !error && <div className="skeleton" aria-busy="true" />}
        {rooms?.length === 0 && <p className="empty">No rooms match "{query}".</p>}
        <nav>
          {rooms?.map((r) => (
            <button key={r.slug} aria-current={r.slug === slug} onClick={() => setSlug(r.slug)}>
              <span className={r.is_live ? "dot live" : "dot"} />
              <span>{r.title}<small>{r.is_live ? `${r.viewer_count.toLocaleString()} watching` : "Offline"}</small></span>
            </button>
          ))}
        </nav>
      </aside>
      <main>
        {room ? (
          <>
            <div className="stage">
              <div className="screen">
                <strong>{room.title}</strong>
                <span>{room.host_name} · {room.category}</span>
                {!room.is_live && <em>This room is offline. Clips and chat stay open.</em>}
              </div>
              <div className="playhead">{room.is_live ? "Live" : "Replay"} · {formatTime(playhead)}</div>
            </div>
            <div className="panels">
              <ClipTimeline slug={room.slug} handle={HANDLE} playhead={playhead} onSeek={setPlayhead} />
              <ChatPanel slug={room.slug} handle={HANDLE} />
            </div>
          </>
        ) : <p className="empty">Pick a room to start watching.</p>}
      </main>
    </div>
  );
}
