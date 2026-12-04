import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "./api";
import { formatTime } from "./format";
import type { Clip } from "./types";

interface Props { slug: string; handle: string; playhead: number; onSeek: (sec: number) => void }

export default function ClipTimeline({ slug, handle, playhead, onSeek }: Props) {
  const [clips, setClips] = useState<Clip[] | null>(null);
  const [sort, setSort] = useState<"timestamp" | "upvotes">("timestamp");
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(() => {
    api.clips(slug, sort).then((c) => { setClips(c); setError(""); })
      .catch((e: ApiError) => setError(e.message));
  }, [slug, sort]);
  useEffect(() => { setClips(null); load(); }, [load]);

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try { await api.addClip(slug, title.trim(), Math.floor(playhead), handle); setTitle(""); load(); }
    catch (err) { setError(err instanceof ApiError ? err.message : "Couldn't save clip."); }
  };

  const vote = async (id: number) => {
    setClips((cs) => cs && cs.map((c) => (c.id === id ? { ...c, upvotes: c.upvotes + 1 } : c))); // optimistic
    try { await api.upvote(id); } catch { load(); setError("Vote didn't go through."); } // rollback by refetch
  };

  return (
    <section className="clips" aria-label="Clips">
      <header>
        <h2>Clips</h2>
        <div role="group" aria-label="Sort clips">
          <button aria-pressed={sort === "timestamp"} onClick={() => setSort("timestamp")}>By time</button>
          <button aria-pressed={sort === "upvotes"} onClick={() => setSort("upvotes")}>Top voted</button>
        </div>
      </header>
      {error && <p role="alert" className="banner">{error}</p>}
      <form onSubmit={add} className="composer">
        <input aria-label="Clip title" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} placeholder={`Name this moment at ${formatTime(playhead)}`} />
        <button type="submit" disabled={!title.trim()}>Save clip</button>
      </form>
      {clips === null ? <div className="skeleton" aria-busy="true" /> : clips.length === 0 ? (
        <p className="empty">No clips yet. Save the first moment worth rewatching.</p>
      ) : (
        <ul>
          {clips.map((c) => (
            <li key={c.id}>
              <button className="seek" onClick={() => onSeek(c.timestamp_sec)}>{formatTime(c.timestamp_sec)}</button>
              <span>{c.title}<small> by {c.created_by}</small></span>
              <button className="vote" aria-label={`Upvote ${c.title}`} onClick={() => vote(c.id)}>▲ {c.upvotes}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
