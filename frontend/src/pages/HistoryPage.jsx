import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Trash2, FileBarChart, Calendar, Award } from 'lucide-react';
import AppShell from '../components/AppShell';
import { api, getErrMsg } from '../lib/api';

export default function HistoryPage() {
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/interviews/history')
      .then((res) => setInterviews(res.data.interviews || []))
      .catch((err) => setError(getErrMsg(err)))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/interviews/${id}`);
      setInterviews((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      setError(getErrMsg(err));
    }
  };

  return (
    <AppShell>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Interview History</h1>
          <p className="mt-1 text-sm text-slate-400">Revisit past evaluation reports or remove old sessions.</p>
        </div>
        <Link to="/interview" className="iq-btn-primary rounded-xl px-5 py-2.5 text-sm">
          + New Mock Interview
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-300">
          {error}
        </div>
      )}

      {loading ? (
        <div className="iq-glass rounded-2xl p-8 text-sm text-slate-400">Loading interview history...</div>
      ) : !interviews.length ? (
        <div className="iq-glass rounded-2xl p-10 text-center text-sm text-slate-400">
          No interviews recorded yet. Start a mock interview to see detailed reports here.
        </div>
      ) : (
        <div className="space-y-3">
          {interviews.map((iv) => (
            <div
              key={iv._id}
              className="iq-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-base font-bold text-white">{iv.jobRole}</span>
                  <span className="rounded-full bg-blue-500/15 px-2.5 py-0.5 text-xs font-semibold text-blue-300">
                    {iv.interviewType}
                  </span>
                  <span className="rounded-full bg-white/5 px-2.5 py-0.5 text-xs text-slate-300">
                    {iv.difficulty}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    {new Date(iv.createdAt).toLocaleString()}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Award className="h-3.5 w-3.5 text-cyan-400" />
                    {iv.overallScore !== null ? `Overall Score: ${iv.overallScore}/100` : `Status: ${iv.status}`}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {iv.status === 'completed' && (
                  <Link
                    to={`/reports/${iv._id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/20"
                  >
                    <FileBarChart className="h-4 w-4" /> View Report
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(iv._id)}
                  className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2 text-rose-300 hover:bg-rose-500/20"
                  aria-label="Delete interview"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
