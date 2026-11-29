import React from 'react';

export default function QuickChart({ title, data = [65, 78, 56, 89, 95, 76, 98], labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], type = 'bar' }) {
  const maxVal = Math.max(...data, 10);
  const chartHeight = 120;
  
  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm text-left space-y-4">
      <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-3">
        <h4 className="text-xs font-black uppercase text-slate-700 dark:text-slate-200 tracking-wider">{title}</h4>
        <span className="text-[9px] bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-extrabold text-slate-400 dark:text-slate-500">Weekly Stats</span>
      </div>

      {type === 'bar' ? (
        <div className="flex items-end justify-between h-[130px] pt-4 px-2">
          {data.map((val, idx) => {
            const heightPercent = (val / maxVal) * 100;
            return (
              <div key={idx} className="flex flex-col items-center gap-2 flex-grow group">
                {/* Tooltip on hover */}
                <span className="opacity-0 group-hover:opacity-100 absolute -translate-y-8 bg-slate-900 dark:bg-slate-800 border border-slate-700 text-white text-[9px] font-bold px-1.5 py-0.5 rounded transition shadow pointer-events-none">
                  {val}
                </span>
                
                {/* Bar */}
                <div className="w-6 sm:w-8 bg-emerald-500/10 hover:bg-emerald-500 rounded-lg border border-emerald-500/20 hover:border-emerald-500 transition duration-150 relative overflow-hidden" 
                     style={{ height: `${(heightPercent * chartHeight) / 100}px` }}>
                  <div className="absolute bottom-0 left-0 right-0 h-1.5 bg-emerald-600"></div>
                </div>

                {/* Label */}
                <span className="text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                  {labels[idx] || ''}
                </span>
              </div>
            );
          })}
        </div>
      ) : (
        // SVG Sparkline/Trend chart
        <div className="relative h-[130px] pt-4">
          <svg className="w-full h-full overflow-visible" viewBox={`0 0 350 ${chartHeight}`} preserveAspectRatio="none">
            <defs>
              <linearGradient id="chartGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.25"/>
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.00"/>
              </linearGradient>
            </defs>

            {/* Grid Lines */}
            <line x1="0" y1={chartHeight / 2} x2="350" y2={chartHeight / 2} stroke="#64748b" strokeOpacity="0.2" strokeWidth="1" strokeDasharray="4 4" />
            <line x1="0" y1={chartHeight} x2="350" y2={chartHeight} stroke="#64748b" strokeOpacity="0.3" strokeWidth="1" />

            {/* Areas & Path */}
            {(() => {
              const points = data.map((val, idx) => {
                const x = (idx / (data.length - 1)) * 350;
                const y = chartHeight - (val / maxVal) * chartHeight;
                return { x, y };
              });

              const dPath = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
              const dArea = `${dPath} L 350 ${chartHeight} L 0 ${chartHeight} Z`;

              return (
                <>
                  <path d={dArea} fill="url(#chartGrad)" />
                  <path d={dPath} fill="none" stroke="#10b981" strokeWidth="2.5" strokeLinecap="round" />
                  {points.map((p, i) => (
                    <circle key={i} cx={p.x} cy={p.y} r="3.5" fill="currentColor" className="text-white dark:text-slate-900" stroke="#10b981" strokeWidth="2" />
                  ))}
                </>
              );
            })()}
          </svg>

          {/* Labels row */}
          <div className="flex justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[9px] font-extrabold text-slate-400 dark:text-slate-500 uppercase tracking-wide px-1">
            {labels.map((lbl, idx) => (
              <span key={idx}>{lbl}</span>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
