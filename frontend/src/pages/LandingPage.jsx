import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Mic,
  FileSearch,
  Code2,
  BarChart3,
  BookOpen,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: Mic,
    title: 'Adaptive AI Mock Interviews',
    desc: 'Dynamic Technical, HR, Behavioral, Coding & Resume-based interviews with text + voice transcription and live timer.'
  },
  {
    icon: FileSearch,
    title: 'PDF Resume Intelligence',
    desc: 'Upload your PDF resume for instant skill extraction, gap detection, compatibility scoring, and custom interview questions.'
  },
  {
    icon: BarChart3,
    title: 'Granular Scorecards & Roadmaps',
    desc: 'Visual Recharts breakdowns across technical accuracy, communication clarity, relevance, and problem solving.'
  },
  {
    icon: Code2,
    title: 'Monaco Coding Arena',
    desc: 'Multi-language Monaco code editor with visible & hidden test cases executed in an isolated sandbox.'
  },
  {
    icon: BookOpen,
    title: '11-Topic Question Bank',
    desc: 'Curated DSA, JS, React, Node, Express, MongoDB, SQL, OS, DBMS, CN & HR questions with bookmarks and tracking.'
  },
  {
    icon: ShieldCheck,
    title: 'Admin & Security Architecture',
    desc: 'JWT auth, bcrypt hashing, rate-limited APIs, MongoDB persistence, and full admin analytics console.'
  }
];

export default function LandingPage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen iq-grid-bg text-slate-100">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090D18]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <BrandLogo />
          <div className="flex items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="iq-btn-primary rounded-xl px-5 py-2.5 text-sm inline-flex items-center gap-2">
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl border border-white/10 bg-[#111827] px-4 py-2 text-sm font-medium text-slate-200 hover:border-blue-500/40"
                >
                  Sign In
                </Link>
                <Link to="/register" className="iq-btn-primary rounded-xl px-5 py-2 text-sm">
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-7"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-3.5 py-1 text-xs font-semibold text-cyan-300">
              <Sparkles className="h-3.5 w-3.5" />
              AI-Powered Interview Preparation SaaS
            </div>
            <h1 className="mt-5 font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Master Technical &amp; Behavioral Interviews with{' '}
              <span className="bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">
                INTERVIEWIQ
              </span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
              Practice adaptive mock interviews, analyze your PDF resume against target roles, solve
              coding challenges in a Monaco editor, and track measurable progress with detailed AI
              evaluation reports.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                to={user ? '/dashboard' : '/register'}
                className="iq-btn-primary rounded-xl px-7 py-3.5 text-sm inline-flex items-center gap-2"
              >
                {user ? 'Go to Workspace' : 'Launch Free Account'} <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/login"
                className="rounded-xl border border-white/10 bg-[#111827] px-7 py-3.5 text-sm font-semibold text-slate-200 transition hover:border-violet-500/40"
              >
                Try Demo Account
              </Link>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-5 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> Gemini AI + Honest Demo Mode
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> Isolated Coding Sandbox
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-cyan-400" /> MongoDB Persistence
              </span>
            </div>
          </motion.div>

          {/* Hero Preview Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, delay: 0.1 }}
            className="lg:col-span-5"
          >
            <div className="iq-glass rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                  Live Evaluation Snapshot
                </span>
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
                  Score: 86/100
                </span>
              </div>
              <div className="space-y-3">
                {[
                  { label: 'Technical Accuracy', pct: 88, color: 'bg-blue-500' },
                  { label: 'Communication Clarity', pct: 84, color: 'bg-violet-500' },
                  { label: 'Problem Solving', pct: 85, color: 'bg-cyan-400' },
                  { label: 'Answer Relevance', pct: 87, color: 'bg-indigo-400' }
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">{m.label}</span>
                      <span className="font-mono text-white">{m.pct}%</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                      <div className={`h-full rounded-full ${m.color}`} style={{ width: `${m.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-white/10 bg-[#090D18]/80 p-3.5 text-xs text-slate-300">
                <span className="font-semibold text-blue-400">Next Roadmap Step:</span> Deepen
                MongoDB compound index ordering (ESR rule) and practice sliding-window edge cases.
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="mb-10">
          <h2 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Everything Required to Crack Top Engineering Roles
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            End-to-end full-stack preparation suite built with React, Vite, Express, and MongoDB.
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="iq-glass rounded-2xl p-6 transition hover:border-blue-500/35 hover:-translate-y-0.5"
              >
                <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/20 to-violet-500/20 ring-1 ring-white/10">
                  <Icon className="h-5 w-5 text-cyan-400" />
                </div>
                <h3 className="font-display text-lg font-bold text-white">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
