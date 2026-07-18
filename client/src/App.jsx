import { useState } from 'react';
import Header from './components/Header';
import SetupScreen from './components/SetupScreen';
import QuizScreen from './components/QuizScreen';
import ResultsScreen from './components/ResultsScreen';
import Loader from './components/Loader';
import { generateQuiz, evaluateQuizStream } from './services/api';

const STAGE = { SETUP: 'setup', QUIZ: 'quiz', GRADING: 'grading', RESULTS: 'results' };

export default function App() {
  const [stage, setStage] = useState(STAGE.SETUP);
  const [quiz, setQuiz] = useState(null);
  const [genError, setGenError] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [results, setResults] = useState({ order: [], byId: {}, final: null });

  const reset = () => {
    setStage(STAGE.SETUP);
    setQuiz(null);
    setResults({ order: [], byId: {}, final: null });
    setGenError('');
  };

  const handleGenerate = async (config) => {
    setIsGenerating(true);
    setGenError('');
    try {
      const data = await generateQuiz(config);
      setQuiz(data);
      setStage(STAGE.QUIZ);
    } catch (err) {
      setGenError(err.message || 'Something went wrong generating the quiz.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (answerPayload) => {
    setStage(STAGE.RESULTS);
    setResults({ order: [], byId: {}, final: null });

    const optionsById = {};
    if (quiz.quizType === 'objective') {
      quiz.questions.forEach((q) => {
        optionsById[q.id] = q.options;
      });
    }

    try {
      await evaluateQuizStream({ quizId: quiz.quizId, answers: answerPayload }, (evt) => {
        setResults((prev) => {
          const next = { ...prev, byId: { ...prev.byId } };

          switch (evt.type) {
            case 'question-start': {
              next.order = [...prev.order, evt.questionId];
              next.byId[evt.questionId] = {
                question: evt.question,
                objective: quiz.quizType === 'objective',
                options: optionsById[evt.questionId],
                explanation: '',
                done: false,
                scored: false,
              };
              break;
            }
            case 'question-score': {
              const existing = next.byId[evt.questionId] || {};
              next.byId[evt.questionId] = {
                ...existing,
                scored: true,
                score: evt.score,
                maxScoreForQ: evt.maxScore,
                correct: evt.correct,
                verdict: evt.verdict,
                userAnswerIndex: evt.userAnswerIndex,
                userAnswerText: evt.userAnswerText,
                correctIndex: evt.correctIndex,
                correctAnswerText: evt.correctAnswerText,
              };
              break;
            }
            case 'explanation-chunk': {
              const existing = next.byId[evt.questionId] || {};
              next.byId[evt.questionId] = {
                ...existing,
                explanation: (existing.explanation || '') + evt.chunk,
              };
              break;
            }
            case 'question-end': {
              const existing = next.byId[evt.questionId] || {};
              next.byId[evt.questionId] = { ...existing, done: true };
              break;
            }
            case 'final': {
              next.final = {
                totalScore: evt.totalScore,
                maxScore: evt.maxScore,
                percentage: evt.percentage,
              };
              break;
            }
            case 'error': {
              next.final = next.final || { totalScore: 0, maxScore: 0, percentage: 0 };
              next.streamError = evt.message;
              break;
            }
            default:
              break;
          }
          return next;
        });
      });
    } catch (err) {
      setResults((prev) => ({ ...prev, streamError: err.message }));
    }
  };

  return (
    <div className="min-h-screen paper-grid">
      <Header onReset={reset} showReset={stage !== STAGE.SETUP} />

      <main>
        {stage === STAGE.SETUP && (
          <SetupScreen onGenerate={handleGenerate} isGenerating={isGenerating} error={genError} />
        )}

        {stage === STAGE.QUIZ && quiz && (
          <QuizScreen quiz={quiz} onSubmit={handleSubmit} isSubmitting={false} />
        )}

        {stage === STAGE.RESULTS && quiz && (
          results.order.length === 0 && !results.final ? (
            <Loader label="Marking your paper" />
          ) : (
            <ResultsScreen quiz={quiz} results={results} onRestart={reset} />
          )
        )}
      </main>

      <footer className="text-center py-8 text-xs font-mono text-ink-600">
        Built with Gemini · QuizGen AI
      </footer>
    </div>
  );
}
