# QuizGen AI

Generate a quiz on **any subject**, in **objective (MCQ)** or **subjective (written)**
format, of any length you choose. Submit it and an **AI tutor** grades every
answer and explains it to you — live, streaming in as it writes, right on the
results page.

Built with **React + Vite + Tailwind** (frontend) and **Node.js + Express**
(backend), powered by the **free-tier Google Gemini API**, packaged as a
**single Docker container** ready for AWS.

---

## 1. What you need to set up

This app is designed so that **the only thing you configure is environment
variables** — no code changes required.

| Variable | Required | Description |
|---|---|---|
| `GEMINI_API_KEY` | ✅ Yes | Your free key from https://aistudio.google.com/apikey |
| `GEMINI_MODEL` | No | Defaults to `gemini-2.5-flash` (free-tier friendly) |
| `PORT` | No | Defaults to `8080` (AWS injects this automatically on App Runner/Beanstalk) |
| `CLIENT_ORIGIN` | No | CORS origin allow-list. Default `*` is fine for the single-container deploy |
| `QUIZ_TTL_MINUTES` | No | How long a generated quiz stays valid in memory. Default `60` |

> **Getting a free Gemini key:** go to https://aistudio.google.com/apikey,
> sign in with a Google account, and click **Create API key**. The free
> tier is enough to build and demo this whole app at no cost — just be
> mindful of the requests-per-minute limit if you hammer it with rapid quiz
> generations back to back.

See `server/.env.example` / `.env.example`.

---

## 2. Run it locally (no Docker)

```bash
# Terminal 1 — backend
cd server
cp .env.example .env      # then paste your GEMINI_API_KEY into .env
npm install
npm run dev                # http://localhost:8080

# Terminal 2 — frontend (dev server with hot reload)
cd client
npm install
npm run dev                 # http://localhost:5173 (proxies /api to :8080)
```

Open **http://localhost:5173** while developing (this is what you'll edit).
`npm run dev` in `/server` uses `node --watch` for auto-restart.

---

## 3. Run it locally with Docker (production-style, single container)

```bash
cp .env.example .env         # then paste your GEMINI_API_KEY into .env
docker compose up --build
# open http://localhost:8080
```

This builds the React app, copies the static bundle into the Express
server's `public/` folder, and serves everything — frontend + API — from one
container on one port. This is exactly how it runs on AWS.

Or without compose:

```bash
docker build -t quizgen-ai .
docker run --rm -p 8080:8080 --env-file .env quizgen-ai
```

---

## 4. Deploy to AWS

See **[DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)** for full step-by-step
instructions for both:
- **AWS App Runner** (recommended — simplest, auto-scaling, HTTPS out of the box)
- **AWS Elastic Beanstalk** (Docker platform)

Both only require you to set `GEMINI_API_KEY` as an environment variable
in the AWS console — no other setup.

---

## 5. Project structure

```
quizgen-app/
├── client/                  # React + Vite + Tailwind frontend
│   └── src/
│       ├── components/      # SetupScreen, QuizScreen, ResultsScreen, ...
│       ├── services/api.js  # fetch + NDJSON stream parsing
│       └── App.jsx          # setup -> quiz -> results state machine
├── server/                  # Node.js + Express backend
│   ├── routes/quiz.js       # /api/quiz/generate, /api/quiz/evaluate (streamed)
│   ├── services/
│   │   ├── geminiClient.js       # Gemini SDK wrapper (complete + streamCompletion)
│   │   ├── prompts.js           # all prompt templates
│   │   ├── store.js             # in-memory quiz + answer-key store (TTL)
│   │   └── parseJson.js         # robust JSON extraction from model output
│   └── index.js             # Express app, serves API + built frontend
├── Dockerfile                # multi-stage build -> single runtime image
├── docker-compose.yml
├── docs/
│   ├── concept_note.md
│   └── project_report_template.md
└── DEPLOYMENT_GUIDE.md
```

## 6. How the AI features work

- **Quiz generation** (`POST /api/quiz/generate`): Gemini is called with
  `responseMimeType: "application/json"` to return strict JSON — questions +
  options + correct answer (objective) or questions + grading key-points
  (subjective). The answer key is kept **server-side only**, in memory,
  keyed by a `quizId` — it is never sent to the browser until after you
  submit.
- **Evaluation & AI tutor** (`POST /api/quiz/evaluate`): responds with a
  **streamed, newline-delimited JSON** body (not a single JSON blob). For
  each question the server sends a score event immediately, then streams the
  AI tutor's explanation token-by-token as Gemini generates it (via
  `generateContentStream`), so the explanation visibly "types" onto the
  results page instead of appearing all at once after a delay.
- Objective quizzes are scored deterministically on the server (no AI
  guessing); Gemini is only used to *explain* the answer. Subjective quizzes
  are graded by Gemini (JSON mode) against a rubric of key points, then
  explained in free text.

## 7. Security notes

- `GEMINI_API_KEY` never touches the frontend bundle or version control —
  it's read only inside `server/services/geminiClient.js` from
  `process.env`.
- `.env` is git-ignored; only `.env.example` (no real secrets) is committed.
- Basic rate limiting (`express-rate-limit`) and `helmet` security headers
  are applied to all `/api` routes.
- The Docker image runs as a non-root user.
