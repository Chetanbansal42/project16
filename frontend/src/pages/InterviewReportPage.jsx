import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { CheckCircle2, AlertCircle, BookOpen, ArrowLeft, Map } from 'lucide-react';
import AppShell from '../components/AppShell';
import DemoBanner from '../components/DemoBanner';
import { api } from '../lib/api';

export default function InterviewReportPage() {
  const { id } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/api/interviews/${id}/report`)
      .then((res) => setReport(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <AppShell>
        <div className="iq-glass rounded-2xl p-8 text-sm text-slate-400">Loading evaluation report...</div>
      </AppShell>
    );
  }

  if (!report?.feedback) {
    return (
      <AppShell>
        <div className="iq-glass rounded-2xl p-8 text-center">
          <p className="text-sm text-slate-300">Evaluation report not found.</p>
          <Link to="/history" className="mt-4 inline-block text-xs font-semibold text-cyan-400 hover:underline">
            Back to History
          </Link>
        </div>
      </AppShell>
    );
  }

  const { interview, questions = [], feedback } = report;
  const scoreMetrics = [
    { metric: 'Technical', score: feedback.technicalScore },
    { metric: 'Communication', score: feedback.communicationScore },
    { metric: 'Problem Solving', score: feedback.problemSolvingScore },
    { metric: 'Relevance', score: feedback.relevanceScore }
  ];

  return (
    <AppShell>
      <div className="mb-4">
        <Link to="/history" className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-400 hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Interview History
        </Link>
      </div>

      <DemoBanner isDemoMode={feedback.isDemoMode} context="interview report insights" />

      {/* Summary Banner */}
      <div className="iq-glass mb-6 rounded-2xl p-6 sm:p-8 flex flex-wrap items-center justify-between gap-6">
        <div>
          <span className="rounded-full border border-blue-500/30 bg-blue-500/15 px-3 py-1 text-xs font-semibold text-blue-300">
            {interview.interviewType} · {interview.difficulty}
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
            {interview.jobRole} — Evaluation Report
          </h1>
          <p className="mt-1 text-sm text-slate-400 max-w-2xl">{feedback.summaryNote}</p>
        </div>
        <div className="rounded-2xl border border-cyan-500/30 bg-[#090D18]/80 px-6 py-4 text-center">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">Overall Score</div>
          <div className="mt-1 font-display text-4xl font-bold text-cyan-400">
            {feedback.overallScore}
            <span className="text-base text-slate-500">/100</span>
          </div>
        </div>
      </div>

      {/* 4 Sub-score cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {scoreMetrics.map((m) => (
          <div key={m.metric} className="iq-glass rounded-2xl p-5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">{m.metric}</div>
            <div className="mt-2 font-display text-3xl font-bold text-white">{m.score}/100</div>
            <div className="mt-3 h-1.5 rounded-full bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                style={{ width: `${m.score}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="mb-6 grid gap-6 lg:grid-cols-2">
        <div className="iq-glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">Competency Radar</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={scoreMetrics}>
                <PolarGrid stroke="rgba(255,255,255,0.12)" />
                <PolarAngleAxis dataKey="metric" stroke="#cbd5e1" fontSize={12} />
                <PolarRadiusAxis domain={[0, 100]} stroke="#64748b" fontSize={10} />
                <Radar dataKey="score" stroke="#22D3EE" fill="#3B82F6" fillOpacity={0.35} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="iq-glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">Score Breakdown</h2>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreMetrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="metric" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px'
                  }}
                />
                <Bar dataKey="score" fill="#8B5CF6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Strengths, Weak Areas, Study Topics & Roadmap */}
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <div className="iq-glass rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-300 mb-3">
            <CheckCircle2 className="h-4 w-4" /> Strong Points
          </h3>
          <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
            {(feedback.strongPoints || []).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>

        <div className="iq-glass rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-amber-300 mb-3">
            <AlertCircle className="h-4 w-4" /> Weak Areas
          </h3>
          <ul className="space-y-2 text-xs text-slate-300 list-disc pl-4">
            {(feedback.weakAreas || []).map((p, i) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        </div>

        <div className="iq-glass rounded-2xl p-5">
          <h3 className="flex items-center gap-2 text-sm font-bold text-cyan-300 mb-3">
            <BookOpen className="h-4 w-4" /> Recommended Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {(feedback.recommendedTopics || []).map((t) => (
              <span
                key={t}
                className="rounded-lg border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-xs text-cyan-200"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Improvement Roadmap */}
      <div className="iq-glass mb-6 rounded-2xl p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white mb-4">
          <Map className="h-5 w-5 text-violet-400" /> Personalized Improvement Roadmap
        </h2>
        <div className="grid gap-4 md:grid-cols-3">
          {(feedback.improvementRoadmap || []).map((step, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-[#090D18]/75 p-4">
              <div className="text-xs font-bold uppercase tracking-wider text-violet-400">{step.week}</div>
              <div className="mt-1 text-sm font-semibold text-white">{step.focus}</div>
              <p className="mt-1.5 text-xs text-slate-400">{step.actionItem}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Per-question Breakdown */}
      <div className="iq-glass rounded-2xl p-6 space-y-4">
        <h2 className="font-display text-lg font-bold text-white">Question-by-Question Feedback</h2>
        {questions.map((q) => (
          <div key={q._id} className="rounded-xl border border-white/10 bg-[#090D18]/75 p-5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-cyan-400">Question {q.order} · {q.topic}</span>
              {q.evaluation?.technicalAccuracy !== null && (
                <span className="font-mono text-xs text-slate-300">
                  Tech {q.evaluation.technicalAccuracy}% · Comm {q.evaluation.communicationQuality}%
                </span>
              )}
            </div>
            <div className="text-sm font-semibold text-white">{q.questionText}</div>
            <div className="text-xs text-slate-300">
              <strong className="text-slate-400">Your Answer:</strong> {q.userAnswer || '(No answer submitted)'}
            </div>
            {q.evaluation?.feedback && (
              <div className="text-xs text-slate-300">
                <strong className="text-blue-400">Feedback:</strong> {q.evaluation.feedback}
              </div>
            )}
            {q.evaluation?.improvedAnswer && (
              <div className="text-xs text-emerald-200/90">
                <strong className="text-emerald-300">Improved Answer:</strong> {q.evaluation.improvedAnswer}
              </div>
            )}
          </div>
        ))}
      </div>
    </AppShell>
  );
}
