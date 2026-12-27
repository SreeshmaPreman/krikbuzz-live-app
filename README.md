# Krikbuzz Live
Node 24, `ws`, SQLite (built in) and Groq. One process serves the API, WebSocket hub, simulator and web client.

## Run
    npm install
    cp .env.example .env     # set secrets and GROQ_API_KEY
    node --env-file=.env server.js
    npm test
Without a Groq key, commentary uses templates, moderation uses a word list and Ask uses keyword matching.

## Deploy
Use the Dockerfile on any host with WebSocket support. Set the env vars, run ONE instance that never sleeps,
and point DB_PATH at a persistent volume.

## Rules chosen where the brief is open
- Overs are numbered 1-20. Only the next over can be predicted, once per fan.
- AI commentary is written in batches of 6 balls (`COMMENTARY_BATCH`) while fans are connected, so lines arrive
  a few seconds after the ball. Balls keep a template line if the LLM fails or its quota runs out.
- "3 for the next one" means the neighbouring bucket, on either side.
- The demo loops; `seq` keeps rising across loops. The leaderboard is all-time.
- `POST /simulate` takes `{"action":"start"|"pause"|"ball"}`.

## Walkthrough
**Missed balls:** the client sends its last `seq` as `since`. The server reads later balls and adds the socket
to the live set in one synchronous block, so there is no gap or duplicate. The client also ignores old seqs.
Only balls are replayed; a commentary update missed while offline is available from `/balls`.

**No invented stats:** for Ask, the model only picks an intent from a fixed list; code computes every number and
writes the sentence. Commentary and summaries are rejected if they contain a number absent from the input.
This checks digits only, not numbers written as words or non-numeric claims.

**What breaks first at 100,000 fans:** the single Node process: per-ball fan-out, memory and bandwidth.
Reconnect storms then hit synchronous SQLite replay, which blocks the event loop. Next steps: several socket
gateways behind a load balancer fed by Redis pub/sub, one leader running the simulator, Postgres, a cached
recent-ball buffer for replay, capped replay size, and a queue for LLM calls.

## Not included
Redis scale-out (G1), push, offline PWA and voice. Rate limits are in memory. LLM rate limits fall back to templates.
If the LLM is down, moderation only catches the word list.
