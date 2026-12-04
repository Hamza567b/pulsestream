import pytest
from app import create_app, routes


@pytest.fixture
def client():
    routes._hits.clear()
    app = create_app({"TESTING": True, "SQLALCHEMY_DATABASE_URI": "sqlite://", "MSG_RATE_LIMIT": 3})
    return app.test_client()


def test_health(client):
    assert client.get("/api/health").json == {"status": "ok"}


def test_room_filters_and_404(client):
    assert len(client.get("/api/rooms?live=true").json) == 2
    assert client.get("/api/rooms?q=finals").json[0]["slug"] == "regional-finals"
    r = client.get("/api/rooms/nope")
    assert r.status_code == 404 and r.json["error"]["code"] == "not_found"


def test_clip_create_validation_and_upvote(client):
    url = "/api/rooms/regional-finals/clips"
    assert client.post(url, json={"title": "x", "created_by": "a", "timestamp_sec": -1}).status_code == 400
    ok = client.post(url, json={"title": "Nice", "created_by": "a", "timestamp_sec": 10})
    assert ok.status_code == 201
    assert client.post(f"/api/clips/{ok.json['id']}/upvote").json["upvotes"] == 1
    assert client.get(url + "?sort=upvotes").json[0]["upvotes"] == 7


def test_messages_polling_and_dedupe(client):
    url = "/api/rooms/regional-finals/messages"
    body = {"author_name": "Ali", "body": "gg", "client_nonce": "n1"}
    first = client.post(url, json=body)
    assert first.status_code == 201
    assert client.post(url, json=body).json["id"] == first.json["id"]
    polled = client.get(url + "?since_id=0").json
    assert len(polled["messages"]) == 1
    assert client.get(url + f"?since_id={polled['next_since_id']}").json["messages"] == []


def test_message_validation_and_rate_limit(client):
    url = "/api/rooms/regional-finals/messages"
    assert client.post(url, json={"author_name": "Ali", "body": "  "}).status_code == 400
    assert client.post(url, json={"author_name": "Ali", "body": "x" * 501}).status_code == 400
    codes = [client.post(url, json={"author_name": "Ali", "body": f"m{i}"}).status_code for i in range(4)]
    assert codes == [201, 201, 201, 429]
