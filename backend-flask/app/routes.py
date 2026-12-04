import time
from collections import defaultdict, deque
from flask import Blueprint, current_app, jsonify, request
from sqlalchemy.exc import IntegrityError
from . import db
from .models import ChatMessage, StreamRoom, TimestampClip

api = Blueprint("api", __name__, url_prefix="/api")
_hits = defaultdict(deque)  # (ip, room) -> recent message timestamps


def err(code, message, status):
    return jsonify({"error": {"code": code, "message": message}}), status


def clean(value, max_len):
    value = value.strip() if isinstance(value, str) else ""
    return value if 0 < len(value) <= max_len else None


def get_room(slug):
    return StreamRoom.query.filter_by(slug=slug).first()


@api.get("/health")
def health():
    return jsonify({"status": "ok"})


@api.get("/rooms")
def list_rooms():
    q = StreamRoom.query
    if request.args.get("category"):
        q = q.filter_by(category=request.args["category"])
    if request.args.get("live") in ("true", "false"):
        q = q.filter_by(is_live=request.args["live"] == "true")
    if request.args.get("q"):
        q = q.filter(StreamRoom.title.ilike(f"%{request.args['q']}%"))
    return jsonify([r.to_dict() for r in q.order_by(StreamRoom.viewer_count.desc())])


@api.get("/rooms/<slug>")
def room_detail(slug):
    room = get_room(slug)
    return jsonify(room.to_dict()) if room else err("not_found", "Room not found.", 404)


@api.get("/rooms/<slug>/clips")
def list_clips(slug):
    room = get_room(slug)
    if not room:
        return err("not_found", "Room not found.", 404)
    order = TimestampClip.upvotes.desc() if request.args.get("sort") == "upvotes" else TimestampClip.timestamp_sec
    return jsonify([c.to_dict() for c in TimestampClip.query.filter_by(room_id=room.id).order_by(order)])


@api.post("/rooms/<slug>/clips")
def create_clip(slug):
    room = get_room(slug)
    if not room:
        return err("not_found", "Room not found.", 404)
    data = request.get_json(silent=True) or {}
    title, by, ts = clean(data.get("title"), 120), clean(data.get("created_by"), 40), data.get("timestamp_sec")
    if not title or not by:
        return err("invalid_input", "Title and created_by are required.", 400)
    if not isinstance(ts, int) or isinstance(ts, bool) or ts < 0:
        return err("invalid_timestamp", "timestamp_sec must be a non-negative integer.", 400)
    clip = TimestampClip(room_id=room.id, title=title, created_by=by, timestamp_sec=ts)
    db.session.add(clip)
    db.session.commit()
    return jsonify(clip.to_dict()), 201


@api.post("/clips/<int:clip_id>/upvote")
def upvote(clip_id):
    clip = db.session.get(TimestampClip, clip_id)
    if not clip:
        return err("not_found", "Clip not found.", 404)
    clip.upvotes += 1
    db.session.commit()
    return jsonify(clip.to_dict())


@api.get("/rooms/<slug>/messages")
def list_messages(slug):
    room = get_room(slug)
    if not room:
        return err("not_found", "Room not found.", 404)
    since = request.args.get("since_id", 0, type=int)
    limit = min(max(request.args.get("limit", 50, type=int), 1), 100)
    rows = (ChatMessage.query.filter(ChatMessage.room_id == room.id, ChatMessage.id > since)
            .order_by(ChatMessage.id.desc()).limit(limit).all())[::-1]
    return jsonify({"messages": [m.to_dict() for m in rows],
                    "next_since_id": rows[-1].id if rows else since})


@api.post("/rooms/<slug>/messages")
def post_message(slug):
    room = get_room(slug)
    if not room:
        return err("not_found", "Room not found.", 404)
    data = request.get_json(silent=True) or {}
    author, body = clean(data.get("author_name"), 40), clean(data.get("body"), 500)
    if not author or not body:
        return err("invalid_input", "Name and message are required (message max 500 characters).", 400)
    nonce = data.get("client_nonce")
    if nonce:  # idempotent retry: return the original message
        old = ChatMessage.query.filter_by(room_id=room.id, client_nonce=str(nonce)).first()
        if old:
            return jsonify(old.to_dict()), 201
    window, limit = current_app.config["MSG_RATE_WINDOW"], current_app.config["MSG_RATE_LIMIT"]
    hits, t = _hits[(request.remote_addr, room.id)], time.time()
    while hits and t - hits[0] > window:
        hits.popleft()
    if len(hits) >= limit:
        return err("rate_limited", "You're sending messages too fast. Wait a few seconds.", 429)
    hits.append(t)
    msg = ChatMessage(room_id=room.id, author_name=author, body=body, client_nonce=str(nonce) if nonce else None)
    db.session.add(msg)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return err("duplicate", "Duplicate message.", 400)
    return jsonify(msg.to_dict()), 201
