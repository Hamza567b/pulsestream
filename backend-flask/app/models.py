from datetime import datetime, timezone
from sqlalchemy import CheckConstraint, UniqueConstraint
from . import db


def now():
    return datetime.now(timezone.utc)


class StreamRoom(db.Model):
    __tablename__ = "stream_rooms"
    id = db.Column(db.Integer, primary_key=True)
    slug = db.Column(db.String(80), unique=True, nullable=False)
    title = db.Column(db.String(200), nullable=False)
    host_name = db.Column(db.String(80), nullable=False)
    category = db.Column(db.String(40), nullable=False)
    is_live = db.Column(db.Boolean, default=False, nullable=False)
    viewer_count = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=now)
    __table_args__ = (db.Index("ix_room_live_cat", "is_live", "category"),)

    def to_dict(self):
        return {c: getattr(self, c) for c in
                ("id", "slug", "title", "host_name", "category", "is_live", "viewer_count")}


class TimestampClip(db.Model):
    __tablename__ = "timestamp_clips"
    id = db.Column(db.Integer, primary_key=True)
    room_id = db.Column(db.Integer, db.ForeignKey("stream_rooms.id", ondelete="CASCADE"), nullable=False)
    title = db.Column(db.String(120), nullable=False)
    timestamp_sec = db.Column(db.Integer, nullable=False)
    created_by = db.Column(db.String(40), nullable=False)
    upvotes = db.Column(db.Integer, default=0, nullable=False)
    created_at = db.Column(db.DateTime, default=now)
    __table_args__ = (CheckConstraint("timestamp_sec >= 0"),
                      db.Index("ix_clip_room_ts", "room_id", "timestamp_sec"))

    def to_dict(self):
        return {c: getattr(self, c) for c in
                ("id", "room_id", "title", "timestamp_sec", "created_by", "upvotes")}


class ChatMessage(db.Model):
    __tablename__ = "chat_messages"
    id = db.Column(db.Integer, primary_key=True)
    room_id = db.Column(db.Integer, db.ForeignKey("stream_rooms.id", ondelete="CASCADE"), nullable=False)
    author_name = db.Column(db.String(40), nullable=False)
    body = db.Column(db.String(500), nullable=False)
    client_nonce = db.Column(db.String(64))
    is_flagged = db.Column(db.Boolean, default=False, nullable=False)
    created_at = db.Column(db.DateTime, default=now)
    __table_args__ = (UniqueConstraint("room_id", "client_nonce"),
                      db.Index("ix_msg_room_id", "room_id", "id"))

    def to_dict(self):
        return {"id": self.id, "room_id": self.room_id, "author_name": self.author_name,
                "body": self.body, "client_nonce": self.client_nonce,
                "created_at": self.created_at.isoformat()}
