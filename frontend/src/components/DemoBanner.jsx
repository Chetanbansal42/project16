import { Info } from 'lucide-react';

export default function DemoBanner({ isDemoMode, context = 'AI features' }) {
  if (!isDemoMode) return null;
  return (
    <div className="mb-5 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
      <Info className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
      <div>
        <span className="font-semibold text-amber-300">Demo Mode Active:</span>{' '}
        <code>GEMINI_API_KEY</code> is not configured on the server, so {context} are running with
        transparent predefined/heuristic simulations rather than live Gemini LLM outputs.
      </div>
    </div>
  );
}
