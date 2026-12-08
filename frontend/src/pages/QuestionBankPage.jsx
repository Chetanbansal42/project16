import { useEffect, useState } from 'react';
import { Search, Bookmark, CheckCircle2, ChevronDown, ChevronUp } from 'lucide-react';
import AppShell from '../components/AppShell';
import { api, getErrMsg } from '../lib/api';

export default function QuestionBankPage() {
  const [questions, setQuestions] = useState([]);
  const [topics, setTopics] = useState([]);
  const [topic, setTopic] = useState('All');
  const [difficulty, setDifficulty] = useState('All');
  const [search, setSearch] = useState('');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [expandedId, setExpandedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/questions', {
        params: { topic, difficulty, search, bookmarkedOnly: bookmarkedOnly ? 'true' : 'false' }
      });
      setQuestions(res.data.questions || []);
      setTopics(res.data.topics || []);
    } catch (err) {
      setError(getErrMsg(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchQuestions, 180);
    return () => clearTimeout(t);
  }, [topic, difficulty, search, bookmarkedOnly]);

  const toggleState = async (id, mode) => {
    try {
      const res = await api.post(`/api/questions/${id}/bookmark`, { mode });
      setQuestions((prev) =>
        prev.map((q) =>
          q._id === id
            ? { ...q, bookmarked: res.data.bookmarked, completed: res.data.completed }
            : q
        )
      );
    } catch (err) {
      setError(getErrMsg(err));
    }
  };

  const diffBadge = (d) => {
    if (d === 'Easy') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    if (d === 'Hard') return 'border-rose-500/30 bg-rose-500/10 text-rose-300';
    return 'border-amber-500/30 bg-amber-500/10 text-amber-300';
  };

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Interview Question Bank</h1>
        <p className="mt-1 text-sm text-slate-400">
          Curated questions across DSA, Web Engineering, Core CS &amp; HR — search, bookmark, and track mastery.
        </p>
      </div>

      {/* Filters */}
      <div className="iq-glass mb-6 rounded-2xl p-4 sm:p-5 grid gap-3 md:grid-cols-12 items-center">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions, explanations, or tags..."
            className="w-full rounded-xl border border-white/10 bg-[#090D18]/80 py-2.5 pl-10 pr-4 text-sm text-white outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          className="md:col-span-3 rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
        >
          <option value="All">All Topics</option>
          {topics.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value)}
          className="md:col-span-2 rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
        >
          <option value="All">All Levels</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </select>

        <button
          type="button"
          onClick={() => setBookmarkedOnly((v) => !v)}
          className={`md:col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
            bookmarkedOnly
              ? 'border-cyan-500 bg-cyan-500/15 text-cyan-300'
              : 'border-white/10 bg-[#090D18]/80 text-slate-300 hover:text-white'
          }`}
        >
          <Bookmark className="h-3.5 w-3.5" /> Bookmarked
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="iq-glass rounded-2xl p-8 text-sm text-slate-400">Loading question bank...</div>
      ) : !questions.length ? (
        <div className="iq-glass rounded-2xl p-8 text-center text-sm text-slate-400">
          No matching questions found.
        </div>
      ) : (
        <div className="space-y-3">
          {questions.map((q) => {
            const open = expandedId === q._id;
            return (
              <div key={q._id} className="iq-glass rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-300">
                        {q.topic}
                      </span>
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${diffBadge(q.difficulty)}`}>
                        {q.difficulty}
                      </span>
                      {q.completed && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                          <CheckCircle2 className="h-3 w-3" /> Completed
                        </span>
                      )}
                    </div>
                    <h2 className="font-display text-base font-bold text-white">{q.question}</h2>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleState(q._id, 'bookmark')}
                      className={`rounded-lg border p-2 transition ${
                        q.bookmarked
                          ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-300'
                          : 'border-white/10 bg-[#090D18] text-slate-400 hover:text-white'
                      }`}
                      title="Bookmark question"
                    >
                      <Bookmark className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleState(q._id, 'complete')}
                      className={`rounded-lg border p-2 transition ${
                        q.completed
                          ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
                          : 'border-white/10 bg-[#090D18] text-slate-400 hover:text-white'
                      }`}
                      title="Mark completed"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(open ? null : q._id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-[#090D18] px-3 py-2 text-xs font-semibold text-slate-200 hover:border-blue-500/40"
                    >
                      {open ? 'Hide' : 'Answer'}
                      {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                {open && (
                  <div className="mt-4 rounded-xl border border-white/10 bg-[#090D18]/80 p-4 space-y-2.5 text-xs">
                    <div>
                      <span className="font-bold text-cyan-300">Model Answer: </span>
                      <span className="text-slate-200 leading-relaxed">{q.answer}</span>
                    </div>
                    <div>
                      <span className="font-bold text-violet-300">Deep Explanation: </span>
                      <span className="text-slate-300 leading-relaxed">{q.explanation}</span>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </AppShell>
  );
}
