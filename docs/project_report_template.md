# Project Report — QuizGen AI

> Fill in the bracketed sections with your own details, screenshots, and
> reflections before submission. Sections already describe the actual
> implementation so you can adapt rather than write from scratch.

## 1. Application Overview & Tech Stack

QuizGen AI is a full-stack, AI-powered quiz generator and tutor.

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend | Node.js, Express |
| AI model | Google Gemini (`gemini-2.5-flash`) |
| Streaming | Newline-delimited JSON (NDJSON) over a chunked HTTP response |
| Containerization | Docker (multi-stage build, single runtime image) |
| Cloud deployment | AWS App Runner (or Elastic Beanstalk — Docker platform) |
| Security | Helmet security headers, express-rate-limit, server-only secrets |

**Live URL:** `[paste your AWS URL here]`

## 2. Prompting Strategy & Frameworks Used

Three separate prompt templates (in `server/services/prompts.js`), each with
a dedicated **system prompt** to constrain role/format and a **user prompt**
built from structured request data:

1. **Quiz generation** — system prompt fixes the model's role as an
   "expert exam-setter" and forces strict JSON output with no markdown
   fences. The user prompt varies by quiz type:
   - *Objective*: `[subject]` at `[difficulty]` → N four-option MCQs with
     `correctIndex`, explicitly instructing variety in where the correct
     option sits (to avoid an "always A" bias).
   - *Subjective*: N written-answer questions plus a hidden `keyPoints`
     rubric and `maxScore`, used later for grading — never shown to the
     learner up front.

   Sample prompt (subjective, condensed):
   ```
   Create 5 subjective questions on the subject "Operating Systems" at
   "Medium" difficulty. For each, also provide 3-5 concise "keyPoints"...
   Respond with ONLY this JSON shape: { "questions": [...] }
   ```

2. **Subjective grading** — system prompt casts the model as a "fair,
   rigorous examiner"; the user prompt supplies the question, the rubric
   key points, the max score, and the student's raw answer, and demands a
   strict JSON verdict (`score`, `verdict`, `coveredPoints`, `missedPoints`).

3. **AI tutor explanation** — system prompt asks for a "warm, encouraging"
   tutor voice, 3–6 sentences, no markdown headers. The user prompt is
   assembled differently for objective vs. subjective questions (objective:
   compares the student's choice against the correct option; subjective:
   references which rubric points were covered vs. missed) so the
   explanation is genuinely personalized to what the learner actually
   answered — not a generic answer-key dump.

**Why this structure:** separating "generate strict JSON" prompts from the
"stream free text" tutor prompt let us use low temperature + JSON-only
instructions where correctness matters (quiz content, grading) and a higher
temperature, conversational prompt where personality and clarity matter
(the tutor voice) — and only the tutor prompt needs to be streamed
token-by-token, since it's the one place progressive rendering actually
helps the user.

## 3. Phase-by-Phase Development Summary

1. **Phase 1 — Requirements & architecture design.** Defined the two quiz
   modes, the client/server boundary (answer key never sent to the
   browser), and the streaming approach (NDJSON instead of SSE, so a single
   `fetch()` + `ReadableStream` on the client could carry both score events
   and streamed text without the GET-only limitation of `EventSource`).
2. **Phase 2 — Backend implementation.** Built the Express API
   (`/api/quiz/generate`, `/api/quiz/evaluate`, `/api/quiz/subjects`), the
   Gemini SDK wrapper (`complete` for one-shot JSON calls, `streamCompletion`
   for token-streamed tutor text), the in-memory quiz store with TTL, and
   defensive JSON parsing for LLM output.
3. **Phase 3 — Frontend implementation.** Built the setup → quiz → results
   flow in React: subject picker with suggested chips, format/difficulty/
   question-count controls, a one-question-at-a-time quiz-taking screen
   with a progress bar, and a results screen that renders question cards
   as NDJSON events arrive, with a blinking-cursor effect while each tutor
   explanation is still streaming in.
4. **Phase 4 — Styling & responsiveness.** Applied a custom "exam paper"
   design system (Tailwind config: ink/amber/coral/sage palette, Fraunces +
   Inter type pairing) and verified mobile breakpoints (stacked layout,
   larger tap targets, `overflow` handling on long questions).
5. **Phase 5 — Containerization.** Wrote the multi-stage `Dockerfile`
   (build client → install server deps → copy both into a slim non-root
   runtime image), added a healthcheck hitting `/api/health`, and verified
   `docker compose up --build` served the whole app on one port locally.
6. **Phase 6 — AWS deployment.** Pushed the image to ECR and deployed via
   App Runner, setting only `GEMINI_API_KEY` as an environment variable;
   verified the public HTTPS URL end-to-end (generate → take → submit →
   streamed grading).

## 4. Application Architecture

```
┌─────────────────────────────┐        ┌───────────────────────────────┐
│         Browser (SPA)       │  HTTPS │        AWS App Runner          │
│  React + Vite + Tailwind    │◄──────►│  (single Docker container)     │
│  - SetupScreen              │        │                                 │
│  - QuizScreen                │        │  Express (Node.js)              │
│  - ResultsScreen (streaming) │        │  ├─ /api/quiz/generate          │
└─────────────────────────────┘        │  ├─ /api/quiz/evaluate (NDJSON) │
                                        │  ├─ /api/quiz/subjects          │
                                        │  ├─ in-memory quiz store (TTL) │
                                        │  └─ static React build (public)│
                                        └───────────────┬─────────────────┘
                                                         │ HTTPS
                                                         ▼
                                        ┌───────────────────────────────┐
                                        │      Google Gemini API      │
                                        │  (quiz gen / grading / tutor)  │
                                        └───────────────────────────────┘
```

- Frontend and backend ship in **one image** — the Express server serves the
  built React static files *and* the JSON API, so App Runner only needs to
  expose a single port and a single HTTPS endpoint.
- The answer key / grading rubric lives only in the server's in-memory
  store, keyed by `quizId`, and is never serialized to the client until
  after the learner submits.

## 5. Challenges Encountered & How They Were Resolved

- **Challenge:** `EventSource` (native SSE) only supports GET requests, but
  evaluation needs to POST the learner's answers.
  **Resolution:** Used a plain `fetch()` POST with a streamed response body
  (`Content-Type: application/x-ndjson`) and manually parsed newline-
  delimited JSON on the client via `ReadableStream.getReader()` — full
  control over the protocol without extra libraries.

- **Challenge:** LLMs occasionally wrap JSON in markdown fences or add
  stray commentary despite instructions.
  **Resolution:** Added a defensive `extractJson()` helper that strips code
  fences and extracts the outermost `{...}` block before `JSON.parse`,
  plus a graceful fallback grading object if subjective-grading JSON ever
  fails to parse.

- **Challenge:** Keeping the correct answers secret from the client so the
  quiz can't be "solved" by inspecting network responses.
  **Resolution:** Server-side in-memory store keyed by a UUID `quizId`;
  only sanitized question data (no `correctIndex` / `keyPoints`) is ever
  sent to the browser on generation.

- **Challenge:** [Add your own — e.g. a specific AWS permission error,
  Docker build issue, or CORS problem you hit during deployment, and how
  you fixed it.]

## 6. Key Learnings & Reflection

- [Your reflection: what you learned about prompt engineering for
  structured JSON vs. free-text generation, streaming UX, or AWS container
  deployment.]
- [Any trade-offs you'd revisit — e.g. moving the in-memory store to
  DynamoDB for multi-instance scaling, adding authentication, or adding a
  persistent history of past quizzes.]
