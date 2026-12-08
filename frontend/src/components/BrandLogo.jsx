export default function BrandLogo({ size = 'md', showText = true }) {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-12 w-12' : 'h-10 w-10';
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`${dim} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-violet-500 to-cyan-400 p-[1.5px] shadow-lg shadow-blue-500/20`}
      >
        <div className="flex h-full w-full items-center justify-center rounded-[10px] bg-[#090D18]">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path
              d="M12 3L4 7.5V16.5L12 21L20 16.5V7.5L12 3Z"
              stroke="url(#iqGrad)"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path
              d="M8.5 12H10.5L11.8 9L13.4 15L14.8 12H16.2"
              stroke="#22D3EE"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <defs>
              <linearGradient id="iqGrad" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
                <stop stopColor="#3B82F6" />
                <stop offset="0.5" stopColor="#8B5CF6" />
                <stop offset="1" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
          </svg>
        </div>
      </div>
      {showText && (
        <div className="leading-tight">
          <div className="font-display text-lg font-bold tracking-tight text-white">
            INTERVIEW<span className="bg-gradient-to-r from-blue-400 via-violet-400 to-cyan-400 bg-clip-text text-transparent">IQ</span>
          </div>
          <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-slate-400">
            AI Career Lab
          </div>
        </div>
      )}
    </div>
  );
}
