from . import db
from .models import StreamRoom, TimestampClip


def seed():
    if StreamRoom.query.first():
        return
    rooms = [
        StreamRoom(slug="regional-finals", title="Regional Finals: Game 5", host_name="Zara", category="gaming", is_live=True, viewer_count=1280),
        StreamRoom(slug="lofi-code-night", title="Lo-fi coding night", host_name="Bilal", category="music", is_live=True, viewer_count=312),
        StreamRoom(slug="street-food-tour", title="Lahore street food tour", host_name="Hira", category="food", is_live=False, viewer_count=0),
    ]
    db.session.add_all(rooms)
    db.session.flush()
    db.session.add_all([
        TimestampClip(room_id=rooms[0].id, title="Clutch save", timestamp_sec=142, created_by="viewer_01", upvotes=7),
        TimestampClip(room_id=rooms[0].id, title="Opening draft", timestamp_sec=35, created_by="viewer_02", upvotes=2),
    ])
    db.session.commit()
