import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import {
  Trophy,
  Target,
  Cpu,
  MessageSquare,
  ArrowRight,
  Mic,
  FileSearch,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import AppShell from '../components/AppShell';
import DemoBanner from '../components/DemoBanner';
import { api } from '../lib/api';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/api/dashboard/stats')
      .then((res) => setData(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AppShell>
        <div className="iq-glass rounded-2xl p-8 text-sm text-slate-400">Loading dashboard metrics...</div>
      </AppShell>
    );
  }

  const stats = data?.stats || {};
  const kpis = [
    { label: 'Interviews Completed', value: stats.totalInterviewsCompleted ?? 0, icon: Trophy, accent: 'text-blue-400' },
    { label: 'Average Score', value: `${stats.averageScore ?? 0}%`, icon: Target, accent: 'text-cyan-400' },
    { label: 'Technical Skills', value: `${stats.technicalSkillsScore ?? 0}%`, icon: Cpu, accent: 'text-violet-400' },
    { label: 'Communication', value: `${stats.communicationScore ?? 0}%`, icon: MessageSquare, accent: 'text-emerald-400' }
  ];

  return (
    <AppShell aiStatus={data?.aiStatus}>
      <DemoBanner isDemoMode={data?.aiStatus && !data.aiStatus.configured} context="AI evaluations & coaching" />

      {/* Welcome Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Welcome back, {data?.user?.name || 'Engineer'}
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Target Role: <span className="text-cyan-300 font-medium">{data?.user?.targetRole}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/resume"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-[#111827] px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-500/40"
          >
            <FileSearch className="h-4 w-4 text-cyan-400" /> Analyze Resume
          </Link>
          <Link
            to="/interview"
            className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm"
          >
            <Mic className="h-4 w-4" /> Start Mock Interview
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="iq-glass rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{k.label}</span>
                <Icon className={`h-5 w-5 ${k.accent}`} />
              </div>
              <div className="mt-3 font-display text-3xl font-bold text-white">{k.value}</div>
            </div>
          );
        })}
      </div>

      {/* Chart + Goals */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="iq-glass rounded-2xl p-6 lg:col-span-8">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Weekly Performance Trend</h2>
              <p className="text-xs text-slate-400">Average mock interview scores over the last 7 days</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.weeklyPerformance || []}>
                <defs>
                  <linearGradient id="scoreArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                <YAxis domain={[0, 100]} stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#111827',
                    borderColor: 'rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    color: '#f8fafc'
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="score"
                  stroke="#38BDF8"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#scoreArea)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Upcoming Practice Goals */}
        <div className="iq-glass rounded-2xl p-6 lg:col-span-4 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-white">Upcoming Practice Goals</h2>
            <p className="text-xs text-slate-400 mb-4">Milestones tracked automatically from your activity</p>
            <div className="space-y-4">
              {(data?.upcomingGoals || []).map((g) => (
                <div key={g.id} className="rounded-xl border border-white/10 bg-[#090D18]/70 p-3.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-200">{g.title}</span>
                    <span className="text-cyan-400">{g.target}</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-400"
                      style={{ width: `${g.progress}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Topics + Recent Interviews */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="iq-glass rounded-2xl p-6 lg:col-span-5">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-violet-400" />
            <h2 className="font-display text-lg font-bold text-white">Recommended Practice Topics</h2>
          </div>
          <div className="space-y-2.5">
            {(data?.recommendedTopics || []).map((topic) => (
              <Link
                key={topic}
                to="/questions"
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090D18]/70 px-4 py-3 text-sm text-slate-200 transition hover:border-blue-500/40"
              >
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-cyan-400" />
                  {topic}
                </span>
                <ArrowRight className="h-4 w-4 text-slate-500" />
              </Link>
            ))}
          </div>
        </div>

        <div className="iq-glass rounded-2xl p-6 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Recent Interview History</h2>
            <Link to="/history" className="text-xs font-semibold text-cyan-400 hover:underline">
              View all →
            </Link>
          </div>
          {!data?.recentInterviews?.length ? (
            <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
              No interviews yet. Start your first AI mock interview!
            </div>
          ) : (
            <div className="space-y-2.5">
              {data.recentInterviews.map((iv) => (
                <div
                  key={iv._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#090D18]/70 px-4 py-3"
                >
                  <div>
                    <div className="text-sm font-semibold text-white">
                      {iv.jobRole} <span className="text-xs text-slate-400">({iv.interviewType})</span>
                    </div>
                    <div className="text-xs text-slate-400">
                      {new Date(iv.createdAt).toLocaleDateString()} · {iv.difficulty}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="rounded-full bg-blue-500/15 px-3 py-1 font-mono text-xs font-semibold text-blue-300">
                      {iv.overallScore !== null ? `${iv.overallScore}/100` : iv.status}
                    </span>
                    {iv.status === 'completed' && (
                      <Link
                        to={`/reports/${iv._id}`}
                        className="text-xs font-semibold text-cyan-400 hover:underline"
                      >
                        Report →
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
