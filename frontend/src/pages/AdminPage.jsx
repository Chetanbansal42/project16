import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Users, Activity, Database, Cpu, Trash2, PlusCircle } from 'lucide-react';
import AppShell from '../components/AppShell';
import { api, getErrMsg } from '../lib/api';

export default function AdminPage() {
  const [dashboard, setDashboard] = useState(null);
  const [users, setUsers] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [form, setForm] = useState({
    topic: 'JavaScript',
    difficulty: 'Medium',
    question: '',
    answer: '',
    explanation: ''
  });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadAll = async () => {
    try {
      const [dRes, uRes, qRes] = await Promise.all([
        api.get('/api/admin/dashboard'),
        api.get('/api/admin/users'),
        api.get('/api/questions')
      ]);
      setDashboard(dRes.data);
      setUsers(uRes.data.users || []);
      setQuestions(qRes.data.questions || []);
      setTopics(qRes.data.topics || []);
    } catch (error) {
      setErr(getErrMsg(error, 'Failed to load admin console.'));
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const removeUser = async (id) => {
    setErr('');
    try {
      await api.delete(`/api/admin/users/${id}`);
      setUsers((prev) => prev.filter((u) => u.id !== id));
    } catch (error) {
      setErr(getErrMsg(error));
    }
  };

  const addQuestion = async (e) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    try {
      const res = await api.post('/api/admin/questions', form);
      setQuestions((prev) => [res.data.question, ...prev]);
      setForm({ ...form, question: '', answer: '', explanation: '' });
      setMsg('Question added to Question Bank.');
    } catch (error) {
      setErr(getErrMsg(error));
    }
  };

  const removeQuestion = async (id) => {
    try {
      await api.delete(`/api/admin/questions/${id}`);
      setQuestions((prev) => prev.filter((q) => q._id !== id));
    } catch (error) {
      setErr(getErrMsg(error));
    }
  };

  const ov = dashboard?.overview || {};

  return (
    <AppShell aiStatus={dashboard?.aiStatus}>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Admin Operations Console</h1>
        <p className="mt-1 text-sm text-slate-400">
          Platform analytics, user directory, AI API telemetry, and Question Bank management.
        </p>
      </div>

      {err && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {err}
        </div>
      )}
      {msg && (
        <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-300">
          {msg}
        </div>
      )}

      {/* KPIs */}
      <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="iq-glass rounded-2xl p-5">
          <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold">
            Registered Users <Users className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">{ov.totalUsers ?? 0}</div>
          <div className="mt-1 text-xs text-emerald-400">{ov.activeUsers ?? 0} active</div>
        </div>
        <div className="iq-glass rounded-2xl p-5">
          <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold">
            Total Interviews <Activity className="h-4 w-4 text-cyan-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">{ov.totalInterviews ?? 0}</div>
          <div className="mt-1 text-xs text-slate-400">Avg Score: {ov.averageScore ?? 0}%</div>
        </div>
        <div className="iq-glass rounded-2xl p-5">
          <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold">
            Question Bank <Database className="h-4 w-4 text-violet-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">{ov.totalQuestions ?? 0}</div>
          <div className="mt-1 text-xs text-slate-400">{topics.length} categories</div>
        </div>
        <div className="iq-glass rounded-2xl p-5">
          <div className="flex justify-between text-xs text-slate-400 uppercase font-semibold">
            AI Calls Logged <Cpu className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 font-display text-3xl font-bold text-white">{ov.aiUsage?.totalCalls ?? 0}</div>
          <div className="mt-1 text-xs text-slate-400">
            Live: {ov.aiUsage?.geminiLiveCalls ?? 0} · Demo: {ov.aiUsage?.demoFallbackCalls ?? 0}
          </div>
        </div>
      </div>

      {/* Analytics + Add Question */}
      <div className="mb-6 grid gap-6 lg:grid-cols-12">
        <div className="iq-glass rounded-2xl p-6 lg:col-span-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">Interviews by Format</h2>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboard?.typeBreakdown || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="type" stroke="#94a3b8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94a3b8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderRadius: '12px' }} />
                <Bar dataKey="count" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <form onSubmit={addQuestion} className="iq-glass rounded-2xl p-6 lg:col-span-6 space-y-3">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <PlusCircle className="h-5 w-5 text-cyan-400" /> Add Question Bank Item
          </h2>
          <div className="grid grid-cols-2 gap-3">
            <select
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="rounded-xl border border-white/10 bg-[#090D18]/80 px-3 py-2 text-xs text-white"
            >
              {(topics.length ? topics : ['JavaScript', 'React.js', 'Node.js']).map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <select
              value={form.difficulty}
              onChange={(e) => setForm({ ...form, difficulty: e.target.value })}
              className="rounded-xl border border-white/10 bg-[#090D18]/80 px-3 py-2 text-xs text-white"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>
          <input
            required
            placeholder="Question text..."
            value={form.question}
            onChange={(e) => setForm({ ...form, question: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2 text-xs text-white"
          />
          <input
            required
            placeholder="Concise model answer..."
            value={form.answer}
            onChange={(e) => setForm({ ...form, answer: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2 text-xs text-white"
          />
          <textarea
            required
            rows={2}
            placeholder="Detailed explanation..."
            value={form.explanation}
            onChange={(e) => setForm({ ...form, explanation: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2 text-xs text-white"
          />
          <button type="submit" className="iq-btn-primary rounded-xl px-5 py-2.5 text-xs">
            Publish Question
          </button>
        </form>
      </div>

      {/* User Management & Question List */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="iq-glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">User Management</h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between rounded-xl border border-white/10 bg-[#090D18]/75 px-4 py-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-white">
                    {u.name}{' '}
                    <span className="ml-1 rounded-full bg-blue-500/15 px-2 py-0.5 text-[10px] uppercase text-blue-300">
                      {u.role}
                    </span>
                  </div>
                  <div className="text-slate-400">{u.email}</div>
                </div>
                {u.role !== 'admin' && (
                  <button
                    type="button"
                    onClick={() => removeUser(u.id)}
                    className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                    title="Delete user"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="iq-glass rounded-2xl p-6">
          <h2 className="font-display text-lg font-bold text-white mb-4">Manage Question Bank ({questions.length})</h2>
          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {questions.map((q) => (
              <div
                key={q._id}
                className="flex items-start justify-between gap-3 rounded-xl border border-white/10 bg-[#090D18]/75 px-4 py-3 text-xs"
              >
                <div>
                  <div className="text-[11px] font-semibold text-cyan-400">
                    {q.topic} · {q.difficulty}
                  </div>
                  <div className="mt-0.5 text-slate-200">{q.question}</div>
                </div>
                <button
                  type="button"
                  onClick={() => removeQuestion(q._id)}
                  className="shrink-0 rounded-lg border border-rose-500/30 bg-rose-500/10 p-1.5 text-rose-300 hover:bg-rose-500/20"
                  title="Delete question"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
