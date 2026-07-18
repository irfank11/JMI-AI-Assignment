# Project Concept Note

## Project Title
**QuizGen AI** — An AI-Powered Adaptive Quiz Generator & Tutor

## Application Name
QuizGen AI

## Problem Statement / Objective
Students and self-learners preparing for exams or interviews need quick,
subject-specific practice material, but writing good quiz questions (and
grading written answers) is time-consuming for teachers and simply
unavailable for independent learners. Off-the-shelf question banks are
limited to a fixed set of subjects and don't explain *why* an answer is
right or wrong.

QuizGen AI solves this by using a large language model (Google Gemini) to generate
a fresh, subject-specific quiz on demand — for **any** subject the learner
types in — in either objective (MCQ) or subjective (written) format, of any
length. After submission, it grades the learner instantly and an **AI
tutor** explains every single answer, turning a static quiz into a
personalized learning loop.

## Target User & Use Case
- **Students** revising for school/college exams who want unlimited practice
  on a specific topic (e.g. "Photosynthesis", "Data Structures — Trees").
- **Job seekers / interview candidates** practicing subject knowledge
  (e.g. "Java Collections Framework", "DBMS Normalization").
- **Self-learners** who want to test understanding of something they just
  read, with an explanation-driven feedback loop rather than a bare score.

**Primary use case flow:** type/select a subject → choose objective or
subjective format and number of questions → take the quiz → submit → see a
live-streaming, per-question AI tutor breakdown and an overall score.

## LLM Model & API Used
- **Google Gemini API** (`gemini-2.5-flash` model, configurable via the
  `GEMINI_MODEL` environment variable), accessed with a free API key from
  Google AI Studio.
- Three distinct prompted tasks against the same model:
  1. **Quiz generation** — structured JSON output (questions, options,
     correct answers / grading rubric).
  2. **Subjective answer grading** — JSON verdict + score against a rubric
     of expected key points.
  3. **AI tutor explanation** — free-form streamed natural-language text
     explaining each answer.

## Key Features
- Subject input: free-text **or** one-click suggested subject chips.
- Two quiz formats: **Objective (MCQ)** and **Subjective (written answer)**.
- Adjustable question count (1–20) and difficulty (Easy / Medium / Hard).
- Deterministic, instant scoring for objective quizzes; AI-rubric grading
  for subjective quizzes.
- **Streaming AI tutor explanations** — text appears progressively
  (token-by-token) on the results page instead of a blocking wait.
- Fully responsive UI — usable on mobile, tablet, and desktop.
- Answer key / grading rubric is **never exposed to the client** before
  submission — kept server-side only.
- Single Docker container, deployable to AWS App Runner or Elastic
  Beanstalk, with only environment variables to configure.

## Expected User Experience & Outcomes
A learner should be able to go from "I want to practice X" to a fully
graded, explained quiz in under two minutes, with no sign-up and no manual
setup beyond typing a subject. The AI tutor's live-streaming explanations
are designed to feel like a real teacher walking through the answer key
immediately after a test — reinforcing the concept while it's still fresh,
rather than just returning a percentage score.

## Live Application URL
> _Paste your deployed AWS App Runner / Elastic Beanstalk HTTPS URL here
> before submission, e.g._
> `https://xxxxxxx.ap-south-1.awsapprunner.com`
