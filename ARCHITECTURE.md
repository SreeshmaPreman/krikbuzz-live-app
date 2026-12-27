Browser / Incognito Client
  ├── HTTP REST (/api/*, /) ──► Node.js HTTP Server (server.js)
  └── WebSocket (/ws?since=) ──► ws Hub (synchronous SQLite replay + fan-out)
                                       │
         ┌─────────────────────────────┼─────────────────────────────┐
         ▼                             ▼                             ▼
   Simulator (bowl)            SQLite WAL (krikbuzz.db)      Groq LLM (llm.js)
   - 2.5s tick, demo loop      - users, balls,               - batched commentary
   - over settlement             predictions, chat           - intent + moderation
   - innings summary                                         - innings summary

   ## Data Model (SQLite)
- `users(id, email UNIQUE, name, hash, role)` — salted `scrypt` password hashes; `fan` and `admin` roles.
- `balls(seq PRIMARY KEY, cycle, innings, over, data)` — indexed on `(cycle, innings, over)` for ordered replay and settlement.
- `predictions(user_id, cycle, innings, over, bucket, points)` — `UNIQUE(user_id, cycle, innings, over)` enforces one pick per over; scored 10 / 3 / 0.
- `chat(id, user_id, name, text, at)` — persisted fan messages.

## Trade-offs & Bottlenecks
- **Single-process + SQLite WAL:** Simple deployment and zero broker overhead, but per-ball fan-out and reconnect replay share one event loop. At 100,000 fans, socket gateways behind a load balancer with Redis pub/sub, Postgres, a recent-ball replay cache, and queued LLM workers are required.
- **Deterministic Ask + numeric checks:** Trades open-ended LLM phrasing for strict grounding; regex heuristics can occasionally over-refuse valid edge-case queries.
- **In-memory rate limits & fallback AI:** Fast with no extra infra, but resets on restart; without `GROQ_API_KEY`, commentary, moderation, and Ask fall back to templates, word lists, and keyword matching.