import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  FileText,
  Trash2,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Briefcase,
  ArrowRight
} from 'lucide-react';
import AppShell from '../components/AppShell';
import DemoBanner from '../components/DemoBanner';
import { api, getErrMsg } from '../lib/api';

export default function ResumeAnalyzerPage() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [selected, setSelected] = useState(null);
  const [file, setFile] = useState(null);
  const [targetRole, setTargetRole] = useState('Full Stack Developer');
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadResumes = async () => {
    try {
      const res = await api.get('/api/resume');
      setResumes(res.data.resumes || []);
      if (!selected && res.data.resumes?.length) {
        setSelected(res.data.resumes[0]);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) {
      setError('Please select a PDF resume file.');
      return;
    }
    setError('');
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('resume', file);
      fd.append('targetRole', targetRole);
      const res = await api.post('/api/resume/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      const created = res.data.resume;
      setResumes((prev) => [created, ...prev]);
      setSelected(created);
      setFile(null);
    } catch (err) {
      setError(getErrMsg(err, 'Failed to analyze resume.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/api/resume/${id}`);
      const next = resumes.filter((r) => r._id !== id);
      setResumes(next);
      if (selected?._id === id) setSelected(next[0] || null);
    } catch (err) {
      setError(getErrMsg(err));
    }
  };

  const analysis = selected?.analysis;

  return (
    <AppShell>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">AI Resume Analyzer</h1>
        <p className="mt-1 text-sm text-slate-400">
          Upload your PDF resume to extract skills, spot gaps, and generate tailored interview questions.
        </p>
      </div>

      <DemoBanner isDemoMode={analysis?.isDemoMode} context="resume analysis" />

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Upload + Saved List */}
        <div className="space-y-6 lg:col-span-4">
          <form onSubmit={handleUpload} className="iq-glass rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-white">Upload PDF Resume</h2>

            <div>
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-400">Target Job Role</label>
              <input
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#090D18]/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-blue-500"
              />
            </div>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-blue-500/40 bg-[#090D18]/60 p-6 text-center transition hover:border-cyan-400">
              <Upload className="h-7 w-7 text-cyan-400 mb-2" />
              <span className="text-sm font-medium text-slate-200">
                {file ? file.name : 'Choose PDF Resume (max 5MB)'}
              </span>
              <span className="mt-1 text-xs text-slate-500">Text-based PDF recommended</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={uploading}
              className="iq-btn-primary w-full rounded-xl py-3 text-sm inline-flex items-center justify-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              {uploading ? 'Extracting & Analyzing...' : 'Analyze Resume'}
            </button>
          </form>

          {/* Saved Resumes */}
          <div className="iq-glass rounded-2xl p-6">
            <h3 className="font-display text-base font-bold text-white mb-3">Saved Resumes</h3>
            {!resumes.length ? (
              <p className="text-xs text-slate-400">No resumes uploaded yet.</p>
            ) : (
              <div className="space-y-2">
                {resumes.map((r) => (
                  <div
                    key={r._id}
                    onClick={() => setSelected(r)}
                    className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                      selected?._id === r._id
                        ? 'border-blue-500/50 bg-blue-500/10'
                        : 'border-white/10 bg-[#090D18]/70 hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <FileText className="h-4 w-4 shrink-0 text-cyan-400" />
                      <div className="truncate">
                        <div className="truncate text-xs font-semibold text-white">{r.fileName}</div>
                        <div className="text-[11px] text-slate-400">
                          {r.targetRole} · Score {r.analysis?.compatibilityScore}%
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(r._id);
                      }}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/15 hover:text-rose-400"
                      aria-label="Delete resume"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Analysis Output */}
        <div className="lg:col-span-8">
          {!analysis ? (
            <div className="iq-glass flex min-h-[420px] flex-col items-center justify-center rounded-2xl p-8 text-center">
              <FileText className="h-12 w-12 text-slate-600 mb-3" />
              <h2 className="font-display text-lg font-bold text-white">No Resume Selected</h2>
              <p className="mt-1 max-w-md text-sm text-slate-400">
                Upload a PDF resume on the left to inspect compatibility scores, skill gaps, and custom interview questions.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Score Banner */}
              <div className="iq-glass rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                    Compatibility Score · {selected.targetRole}
                  </span>
                  <div className="mt-1 font-display text-4xl font-bold text-white">
                    {analysis.compatibilityScore}
                    <span className="text-lg text-slate-400">/100</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-300 max-w-xl">{analysis.summary}</p>
                </div>
                <button
                  onClick={() => navigate(`/interview?resumeId=${selected._id}`)}
                  className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-3 text-xs"
                >
                  Start Resume Interview <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* Skills & Missing Skills */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="iq-glass rounded-2xl p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-emerald-300 mb-3">
                    <CheckCircle2 className="h-4 w-4" /> Extracted Technical Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.technicalSkills || []).map((s) => (
                      <span
                        key={s}
                        className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="iq-glass rounded-2xl p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-amber-300 mb-3">
                    <AlertTriangle className="h-4 w-4" /> Missing / Recommended Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.missingSkills || []).map((s) => (
                      <span
                        key={s}
                        className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Experience & Projects */}
              <div className="grid gap-5 md:grid-cols-2">
                <div className="iq-glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2.5">Experience Highlights</h3>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {(analysis.experienceHighlights || []).map((item, idx) => (
                      <li key={idx} className="rounded-lg bg-[#090D18]/70 p-2.5 border border-white/5">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="iq-glass rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-white mb-2.5">Projects Identified</h3>
                  <ul className="space-y-2 text-xs text-slate-300">
                    {(analysis.projectsIdentified || []).map((item, idx) => (
                      <li key={idx} className="rounded-lg bg-[#090D18]/70 p-2.5 border border-white/5">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Improvement Suggestions + Recommended Roles */}
              <div className="iq-glass rounded-2xl p-5 space-y-4">
                <div>
                  <h3 className="text-sm font-bold text-white mb-2">Improvement Suggestions</h3>
                  <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-300">
                    {(analysis.improvementSuggestions || []).map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="flex items-center gap-2 text-sm font-bold text-cyan-300 mb-2">
                    <Briefcase className="h-4 w-4" /> Recommended Roles
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {(analysis.recommendedRoles || []).map((r) => (
                      <span
                        key={r}
                        className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-200"
                      >
                        {r}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Generated Interview Questions */}
              <div className="iq-glass rounded-2xl p-5">
                <h3 className="text-sm font-bold text-white mb-3">Tailored Resume Interview Questions</h3>
                <ol className="space-y-2 text-xs text-slate-300 list-decimal pl-5">
                  {(analysis.resumeQuestions || []).map((q, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {q}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}
