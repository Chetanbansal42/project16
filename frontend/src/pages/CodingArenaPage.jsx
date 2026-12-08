import { useEffect, useState } from 'react';
import Editor from '@monaco-editor/react';
import { Play, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react';
import AppShell from '../components/AppShell';
import { api, getErrMsg } from '../lib/api';

const LANGS = [
  { id: 'javascript', label: 'JavaScript (Node 18)', monaco: 'javascript' },
  { id: 'python', label: 'Python 3', monaco: 'python' },
  { id: 'cpp', label: 'C++', monaco: 'cpp' },
  { id: 'java', label: 'Java', monaco: 'java' }
];

export default function CodingArenaPage() {
  const [problems, setProblems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/api/coding/problems')
      .then((res) => {
        const list = res.data.problems || [];
        setProblems(list);
        if (list.length) {
          setSelected(list[0]);
          setCode(list[0].starterCode.javascript || '');
        }
      })
      .catch((err) => setError(getErrMsg(err)));
  }, []);

  const chooseProblem = (prob) => {
    setSelected(prob);
    setCode(prob.starterCode[language] || '');
    setResult(null);
    setError('');
  };

  const switchLanguage = (langId) => {
    setLanguage(langId);
    if (selected) {
      setCode(selected.starterCode[langId] || '');
    }
    setResult(null);
  };

  const runCode = async () => {
    if (!selected) return;
    setRunning(true);
    setError('');
    setResult(null);
    try {
      const res = await api.post('/api/coding/execute', {
        problemId: selected.id,
        language,
        code
      });
      setResult(res.data);
    } catch (err) {
      setError(getErrMsg(err, 'Execution failed.'));
    } finally {
      setRunning(false);
    }
  };

  const monacoLang = LANGS.find((l) => l.id === language)?.monaco || 'javascript';

  return (
    <AppShell>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Coding Interview Arena</h1>
          <p className="mt-1 text-sm text-slate-400">
            Solve algorithmic challenges with Monaco Editor and isolated container test evaluation.
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300">
          <ShieldCheck className="h-4 w-4" />
          Isolated Sandbox Execution (Zero Host Eval)
        </div>
      </div>

      {/* Problem Picker */}
      <div className="mb-5 flex flex-wrap gap-2">
        {problems.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => chooseProblem(p)}
            className={`rounded-xl border px-4 py-2 text-xs font-semibold transition ${
              selected?.id === p.id
                ? 'border-blue-500 bg-blue-500/20 text-white'
                : 'border-white/10 bg-[#111827] text-slate-400 hover:text-white'
            }`}
          >
            {p.title} <span className="opacity-70">({p.difficulty})</span>
          </button>
        ))}
      </div>

      {selected && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Problem Statement */}
          <div className="iq-glass rounded-2xl p-6 lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-violet-500/15 px-3 py-1 text-xs font-semibold text-violet-300">
                {selected.category}
              </span>
              <span className="text-xs font-semibold text-cyan-300">{selected.difficulty}</span>
            </div>
            <h2 className="font-display text-xl font-bold text-white">{selected.title}</h2>
            <p className="text-sm leading-relaxed text-slate-300">{selected.description}</p>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Examples</h3>
              <div className="space-y-2">
                {selected.examples.map((ex, i) => (
                  <div key={i} className="rounded-xl border border-white/10 bg-[#090D18]/80 p-3 font-mono text-xs text-slate-300">
                    <div><span className="text-slate-500">Input:</span> {ex.input}</div>
                    <div><span className="text-cyan-400">Output:</span> {ex.output}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">Constraints</h3>
              <ul className="list-disc pl-5 space-y-1 text-xs font-mono text-slate-400">
                {selected.constraints.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Monaco Editor + Results */}
          <div className="lg:col-span-7 space-y-4">
            <div className="iq-glass rounded-2xl overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#090D18]/90 px-4 py-3">
                <select
                  value={language}
                  onChange={(e) => switchLanguage(e.target.value)}
                  className="rounded-lg border border-white/10 bg-[#111827] px-3 py-1.5 text-xs font-semibold text-white outline-none"
                >
                  {LANGS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={runCode}
                  disabled={running}
                  className="iq-btn-primary inline-flex items-center gap-2 rounded-xl px-5 py-2 text-xs"
                >
                  <Play className="h-3.5 w-3.5" />
                  {running ? 'Running Test Cases...' : 'Submit & Run Tests'}
                </button>
              </div>

              <div className="h-[360px]">
                <Editor
                  height="100%"
                  language={monacoLang}
                  theme="vs-dark"
                  value={code}
                  onChange={(val) => setCode(val || '')}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13,
                    scrollBeyondLastLine: false,
                    automaticLayout: true
                  }}
                />
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs text-rose-300">
                {error}
              </div>
            )}

            {result && (
              <div className="iq-glass rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-sm font-bold text-white">
                    Test Summary: {result.passedCount}/{result.totalCount} Passed
                  </div>
                  <span className="rounded-full bg-white/5 px-3 py-1 text-[11px] text-slate-300">
                    {result.executionSource}
                  </span>
                </div>

                <div className="space-y-2">
                  {result.results.map((r) => (
                    <div
                      key={r.testCase}
                      className={`rounded-xl border p-3 text-xs ${
                        r.passed
                          ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                          : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
                      }`}
                    >
                      <div className="flex items-center justify-between font-semibold">
                        <span className="inline-flex items-center gap-1.5">
                          {r.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                          Test Case #{r.testCase} {r.hidden ? '(Hidden)' : ''}
                        </span>
                        <span>{r.passed ? 'PASS' : 'FAIL'}</span>
                      </div>
                      <div className="mt-1 font-mono text-[11px] opacity-90">
                        Expected: {r.expected} · Actual: {r.actual}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
