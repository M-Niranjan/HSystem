import React, { memo } from 'react';
import { motion } from 'framer-motion';
import { SPRING_CRISP } from '../utils/motionSystem';

function MetricCard({
  title,
  value,
  icon: Icon,
  color = 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-100 dark:border-emerald-500/30',
  trend = null
}) {
  return (
    <motion.div
      whileHover={{ y: -2, transition: SPRING_CRISP }}
      whileTap={{ scale: 0.99 }}
      className="bg-white dark:bg-slate-900/90 p-3.5 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-2.5 hover:border-slate-300 dark:hover:border-slate-700 transition-colors min-w-0"
    >
      <div className="space-y-1 sm:space-y-1.5 text-left min-w-0 flex-1">
        <p className="apple-eyebrow text-slate-500 dark:text-slate-400 leading-tight break-words">{title}</p>
        <h3 className="text-xl sm:text-2xl font-black font-heading tracking-tight tabular-nums text-slate-900 dark:text-white leading-none truncate">{value}</h3>
        {trend && (
          <p className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 mt-1 tabular-nums">
            <span>↑</span>
            <span>{trend} this month</span>
          </p>
        )}
      </div>

      <div className={`p-2 sm:p-3 rounded-xl border ${color} shrink-0`}>
        <Icon className="w-4.5 h-4.5 sm:w-5.5 sm:h-5.5" />
      </div>
    </motion.div>
  );
}

export default memo(MetricCard);
