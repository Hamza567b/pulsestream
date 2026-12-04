# PulseStream
Live-stream watch room + timestamped clip hub. React + TypeScript frontend, Flask + SQLAlchemy backend, tests on both sides.

## Run
```bash
# backend (port 5000)
cd backend-flask && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && python run.py
pytest            # backend tests

# frontend (port 5173, proxies /api to :5000)
cd frontend && npm install && npm run dev
npm test          # frontend tests
```
## API
GET /api/health · GET /api/rooms?category=&live=&q= · GET /api/rooms/<slug>
GET|POST /api/rooms/<slug>/clips (?sort=timestamp|upvotes) · POST /api/clips/<id>/upvote
GET|POST /api/rooms/<slug>/messages (?since_id=&limit=) — POST rate-limited (429), deduped by client_nonce.
Errors always look like `{"error": {"code", "message"}}`.
