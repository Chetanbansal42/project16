import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Mic,
  MicOff,
  Clock,
  Send,
  ArrowRight,
  Flag,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import AppShell from '../components/AppShell';
import DemoBanner from '../components/DemoBanner';
import { api, getErrMsg } from '../lib/api';

const INTERVIEW_TYPES = ['Technical', 'HR', 'Behavioral', 'Coding', 'Resume-Based'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const EXP_LEVELS = ['Fresher', 'Junior (1-2 yrs)', 'Mid-Level (3-5 yrs)', 'Senior (5+ yrs)'];

export default function MockInterviewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedResume = searchParams.get('resumeId') || '';

  // Setup state
  const [jobRole, setJobRole] = useState('Full Stack Developer');
  const [experienceLevel, setExperienceLevel] = useState('Fresher');
  const [interviewType, setInterviewType] = useState(preselectedResume ? 'Resume-Based' : 'Technical');
  const [difficulty, setDifficulty] = useState('Medium');
  const [totalQuestions, setTotalQuestions] = useState(5);
  const [resumeId, setResumeId] = useState(preselectedResume);
  const [resumes, setResumes] = useState([]);

  // Session state
  const [session, setSession] = useState(null);
  const [currentQ, setCurrentQ] = useState(null);
  const [answer, setAnswer] = useState('');
  const [evaluatedQ, setEvaluatedQ] = useState(null);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Voice transcription state
  const [recording, setRecording] = useState(false);
  const [transcriptUsed, setTranscriptUsed] = useState(false);
  const [speechSupported] = useState(
    () => typeof window !== 'undefined' && Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
  const recognitionRef = useRef(null);

  useEffect(() => {
    api
      .get('/api/resume')
      .then((res) => setResumes(res.data.resumes || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session) return undefined;
    const id = setInterval(() => setElapsed((t) => t + 1), 1000);
    return () => clearInterval(id);
  }, [session]);

  const formatTime = (sec) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const toggleVoice = () => {
    if (!speechSupported) return;
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
      return;
    }

    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SpeechRec();
    rec.lang = 'en-US';
    rec.continuous = true;
    rec.interimResults = false;

    rec.onresult = (event) => {
      let added = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          added += event.results[i][0].transcript + ' ';
        }
      }
      if (added.trim()) {
        setTranscriptUsed(true);
        setAnswer((prev) => (prev ? `${prev.trim()} ${added.trim()}` : added.trim()));
      }
    };
    rec.onerror = () => setRecording(false);
    rec.onend = () => setRecording(false);

    recognitionRef.current = rec;
    rec.start();
    setRecording(true);
  };

  const startInterview = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await api.post('/api/interviews/start', {
        jobRole,
        experienceLevel,
        interviewType,
        difficulty,
        totalQuestions,
        resumeId: resumeId || null
      });
      setSession(res.data.interview);
      setCurrentQ(res.data.currentQuestion);
      setIsDemoMode(Boolean(res.data.isDemoMode));
      setElapsed(0);
      setEvaluatedQ(null);
      setAnswer('');
    } catch (err) {
      setError(getErrMsg(err, 'Could not start interview.'));
    } finally {
      setBusy(false);
    }
  };

  const submitAnswer = async () => {
    if (!answer.trim() || answer.trim().length < 3) {
      setError('Please enter at least 3 characters for your answer.');
      return;
    }
    if (recording && recognitionRef.current) {
      recognitionRef.current.stop();
      setRecording(false);
    }
    setError('');
    setBusy(true);
    try {
      const res = await api.post(`/api/interviews/${session._id}/answer`, {
        questionId: currentQ._id,
        answer,
        transcriptUsed,
        durationSeconds: elapsed
      });
      setEvaluatedQ(res.data.question);
    } catch (err) {
      setError(getErrMsg(err, 'Failed to submit answer.'));
    } finally {
      setBusy(false);
    }
  };

  const nextQuestion = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await api.post(`/api/interviews/${session._id}/next-question`);
      if (res.data.done) {
        await finishInterview();
        return;
      }
      setCurrentQ(res.data.currentQuestion);
      setEvaluatedQ(null);
      setAnswer('');
      setTranscriptUsed(false);
    } catch (err) {
      setError(getErrMsg(err, 'Failed to generate next question.'));
    } finally {
      setBusy(false);
    }
  };

  const finishInterview = async () => {
    setError('');
    setBusy(true);
    try {
      await api.post(`/api/interviews/${session._id}/finish`, { durationSeconds: elapsed });
      navigate(`/reports/${session._id}`);
    } catch (err) {
      setError(getErrMsg(err, 'Failed to finalize interview report.'));
      setBusy(false);
    }
  };

  if (!session) {
    return (
      <AppShell>
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">AI Mock Interview Studio</h1>
          <p className="mt-1 text-sm text-slate-400">
            Configure your role, difficulty, and interview format to begin an adaptive session.
          </p>
        </div>

        <form onSubmit={startInterview} className="iq-glass max-w-3xl rounded-2xl p-6 sm:p-8 space-y-6">
          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Job Role</label>
              <input
                required
                value={jobRole}
                onChange={(e) => setJobRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Experience Level</label>
              <select
                value={experienceLevel}
                onChange={(e) => setExperienceLevel(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              >
                {EXP_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Interview Type</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-5">
              {INTERVIEW_TYPES.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setInterviewType(t)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                    interviewType === t
                      ? 'border-blue-500 bg-blue-500/20 text-white'
                      : 'border-white/10 bg-[#090D18]/70 text-slate-400 hover:text-white'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Difficulty</label>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {DIFFICULTIES.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setDifficulty(d)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition ${
                      difficulty === d
                        ? 'border-violet-500 bg-violet-500/20 text-white'
                        : 'border-white/10 bg-[#090D18]/70 text-slate-400 hover:text-white'
                    }`}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Number of Questions
              </label>
              <select
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(Number(e.target.value))}
                className="mt-2 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2 text-sm text-white outline-none focus:border-blue-500"
              >
                {[3, 5, 8, 10].map((n) => (
                  <option key={n} value={n}>
                    {n} Questions
                  </option>
                ))}
              </select>
            </div>
          </div>

          {resumes.length > 0 && (
            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Link Uploaded Resume (Optional)
              </label>
              <select
                value={resumeId}
                onChange={(e) => setResumeId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-4 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              >
                <option value="">None</option>
                {resumes.map((r) => (
                  <option key={r._id} value={r._id}>
                    {r.fileName} ({r.targetRole})
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="iq-btn-primary w-full rounded-xl py-3.5 text-sm inline-flex items-center justify-center gap-2"
          >
            <Sparkles className="h-4 w-4" />
            {busy ? 'Generating First Question...' : 'Start Interview Session'}
          </button>
        </form>
      </AppShell>
    );
  }

  const progressPct = Math.round((currentQ.order / session.totalQuestions) * 100);
  const isLast = currentQ.order >= session.totalQuestions;

  return (
    <AppShell>
      <DemoBanner isDemoMode={isDemoMode} context="interview questions & evaluations" />

      {/* Live Header Bar */}
      <div className="iq-glass mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4 sm:px-6">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
            {session.interviewType} · {session.difficulty}
          </div>
          <h1 className="font-display text-lg font-bold text-white">{session.jobRole}</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#090D18] px-3.5 py-2 font-mono text-xs text-slate-200">
            <Clock className="h-4 w-4 text-cyan-400" />
            {formatTime(elapsed)}
          </div>
          <button
            type="button"
            onClick={finishInterview}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/35 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/25"
          >
            <Flag className="h-3.5 w-3.5" /> Finish Interview
          </button>
        </div>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="mb-1.5 flex justify-between text-xs text-slate-400">
          <span>
            Question {currentQ.order} of {session.totalQuestions}
          </span>
          <span>{progressPct}% complete</span>
        </div>
        <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-500 via-violet-500 to-cyan-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Question Card */}
      <div className="iq-glass rounded-2xl p-6 sm:p-8 space-y-5">
        <div>
          <span className="rounded-full border border-violet-500/30 bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
            {currentQ.topic}
          </span>
          <h2 className="mt-4 font-display text-xl font-bold leading-snug text-white sm:text-2xl">
            {currentQ.questionText}
          </h2>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Your Answer
            </label>
            {speechSupported ? (
              <button
                type="button"
                onClick={toggleVoice}
                disabled={Boolean(evaluatedQ)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                  recording
                    ? 'border-rose-500 bg-rose-500/20 text-rose-200 animate-pulse'
                    : 'border-white/10 bg-[#090D18] text-cyan-300 hover:border-cyan-400/40'
                }`}
              >
                {recording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
                {recording ? 'Stop Recording' : 'Voice Dictation'}
              </button>
            ) : (
              <span className="text-[11px] text-slate-500">
                Voice transcription unavailable in this browser — type your response below.
              </span>
            )}
          </div>

          <textarea
            rows={6}
            value={answer}
            disabled={Boolean(evaluatedQ)}
            onChange={(e) => setAnswer(e.target.value)}
            placeholder="Structure your answer clearly: state core concepts, trade-offs, and a concrete example..."
            className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 p-4 text-sm text-white outline-none focus:border-blue-500 disabled:opacity-75"
          />
        </div>

        {!evaluatedQ ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={submitAnswer}
              disabled={busy}
              className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
            >
              <Send className="h-4 w-4" />
              {busy ? 'Evaluating Answer...' : 'Submit Answer'}
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-cyan-500/25 bg-[#090D18]/80 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-cyan-300">
                <CheckCircle2 className="h-4 w-4" /> AI Evaluation Breakdown
              </span>
              <span className="text-[11px] text-slate-400">
                Evaluates technical accuracy, clarity &amp; relevance (no personality/emotion claims)
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: 'Technical', val: evaluatedQ.evaluation.technicalAccuracy },
                { label: 'Communication', val: evaluatedQ.evaluation.communicationQuality },
                { label: 'Relevance', val: evaluatedQ.evaluation.relevance },
                { label: 'Problem Solving', val: evaluatedQ.evaluation.problemSolving }
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-white/10 bg-[#111827] p-3 text-center">
                  <div className="text-[11px] text-slate-400">{s.label}</div>
                  <div className="mt-1 font-display text-xl font-bold text-white">{s.val}%</div>
                </div>
              ))}
            </div>

            <div className="text-xs leading-relaxed text-slate-300">
              <strong className="text-white">Feedback:</strong> {evaluatedQ.evaluation.feedback}
            </div>
            <div className="text-xs leading-relaxed text-slate-300">
              <strong className="text-emerald-300">Suggested Improved Answer:</strong>{' '}
              {evaluatedQ.evaluation.improvedAnswer}
            </div>

            <div className="flex justify-end pt-2">
              {isLast ? (
                <button
                  type="button"
                  onClick={finishInterview}
                  disabled={busy}
                  className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
                >
                  {busy ? 'Building Final Report...' : 'Generate Final Report'} <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={nextQuestion}
                  disabled={busy}
                  className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-6 py-3 text-sm"
                >
                  {busy ? 'Generating Follow-up...' : 'Next Question'} <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}
