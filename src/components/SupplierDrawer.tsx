import { useEffect } from 'react';
import { CheckCircle2, Globe, Mail, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SupplierScorecard } from '../types/supplyChain';
import { GradeBadge } from './StatusTag';

interface SupplierDrawerProps {
  scorecard: SupplierScorecard | null;
  isDark: boolean;
  onClose: () => void;
  onSelectPO: (poId: string) => void;
}

const DEFECT_COLORS = ['#f43f5e', '#f59e0b', '#6366f1', '#10b981'];

export function SupplierDrawer({
  scorecard,
  isDark,
  onClose,
  onSelectPO,
}: SupplierDrawerProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (scorecard) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [scorecard, onClose]);

  const gridStroke = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(203,213,225,0.7)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <AnimatePresence>
      {scorecard && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 dark:bg-[#050810]/70 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            aria-label={`Supplier Details: ${scorecard.supplier.name}`}
            className="relative w-full max-w-xl glass-surface h-full overflow-y-auto shadow-2xl flex flex-col border-l border-slate-200 dark:border-slate-700/60"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0d1322]/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/70 px-5 py-3.5 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-indigo-600 dark:text-indigo-300">
                    {scorecard.supplier.code}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {scorecard.supplier.category}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {scorecard.supplier.tier}
                  </span>
                  <GradeBadge grade={scorecard.grade} />
                </div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                  {scorecard.supplier.name}
                </h2>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Globe className="w-3 h-3" aria-hidden="true" />
                    {scorecard.supplier.country}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" aria-hidden="true" />
                    {scorecard.supplier.contactEmail}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close supplier drawer"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Score Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Health Score
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {scorecard.compositeScore.toFixed(1)}
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    OTD (45%)
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {scorecard.otdPercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Reject (35%)
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400 mt-0.5">
                    {scorecard.rejectionRatePercent.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Lead (20%)
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-300 mt-0.5">
                    {scorecard.avgLeadTimeDays.toFixed(1)}d
                  </div>
                </div>
              </div>

              {/* Delivery Timeline */}
              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Delivery Variance Timeline
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500">Days Early / Late</span>
                </div>

                <div className="h-48 w-full">
                  {scorecard.deliveryHistory.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500">
                      No delivery receipts recorded.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={scorecard.deliveryHistory}
                        margin={{ top: 8, right: 8, bottom: 4, left: -16 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                        <XAxis dataKey="receiptId" tick={{ fontSize: 10, fill: tickColor }} />
                        <YAxis tick={{ fontSize: 10, fill: tickColor }} unit="d" />
                        <ReferenceLine y={0} stroke="#64748b" />
                        <Tooltip
                          content={({ active, payload }) => {
                            if (!active || !payload || payload.length === 0) return null;
                            const d = payload[0].payload as (typeof scorecard.deliveryHistory)[number];
                            return (
                              <div className="bg-white dark:bg-[#090d16] border border-slate-200 dark:border-slate-700 rounded-lg p-2.5 shadow-xl text-xs space-y-0.5">
                                <div className="font-mono font-semibold text-slate-900 dark:text-white">
                                  {d.receiptId} · {d.poNumber}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                  Promised {d.promisedDate} · Recd {d.receivedDate}
                                </div>
                                <div className="font-mono text-[11px] text-indigo-600 dark:text-indigo-300">
                                  {d.delayDays <= 0
                                    ? `On time (${Math.abs(d.delayDays)}d early)`
                                    : `Late +${d.delayDays}d`}
                                </div>
                              </div>
                            );
                          }}
                        />
                        <Bar dataKey="delayDays" radius={[3, 3, 0, 0]}>
                          {scorecard.deliveryHistory.map((ev) => (
                            <Cell key={ev.receiptId} fill={ev.isOnTime ? '#10b981' : '#f43f5e'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Defect Breakdown */}
              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Defect Breakdown
                  </h3>
                  <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                    {scorecard.totalRejected.toLocaleString()} / {scorecard.totalInspected.toLocaleString()} rejected
                  </span>
                </div>

                {scorecard.defectBreakdown.length === 0 ? (
                  <div className="py-6 flex items-center justify-center gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    Zero Quality Defects
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                    <div className="h-40 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={scorecard.defectBreakdown}
                            dataKey="quantity"
                            nameKey="reason"
                            cx="50%"
                            cy="50%"
                            innerRadius={34}
                            outerRadius={60}
                            paddingAngle={3}
                          >
                            {scorecard.defectBreakdown.map((entry, idx) => (
                              <Cell
                                key={entry.reason}
                                fill={DEFECT_COLORS[idx % DEFECT_COLORS.length]}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            contentStyle={{
                              backgroundColor: isDark ? '#090d16' : '#ffffff',
                              borderColor: isDark ? '#334155' : '#cbd5e1',
                              borderRadius: '8px',
                              fontSize: '11px',
                              color: isDark ? '#f8fafc' : '#0f172a',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="space-y-1.5">
                      {scorecard.defectBreakdown.map((d, idx) => (
                        <div
                          key={d.reason}
                          className="flex items-center justify-between gap-2 text-xs py-1 border-b border-slate-200 dark:border-slate-800/60 last:border-0"
                        >
                          <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                            <span
                              className="w-2 h-2 rounded-xs shrink-0"
                              style={{ backgroundColor: DEFECT_COLORS[idx % DEFECT_COLORS.length] }}
                            />
                            {d.reason}
                          </span>
                          <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white">
                            {d.quantity.toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Open POs */}
              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/70 flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    Active Open POs ({scorecard.activePOs.length})
                  </h3>
                </div>
                {scorecard.activePOs.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No active open POs.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {scorecard.activePOs.map((po) => (
                      <button
                        key={po.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectPO(po.id);
                        }}
                        className="w-full px-4 py-2.5 flex items-center justify-between gap-4 text-left hover:bg-slate-100 dark:hover:bg-slate-800/50 transition-colors cursor-pointer"
                      >
                        <div>
                          <div className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-300">
                            {po.poNumber}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                            Due {po.promisedDeliveryDate}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <div className="text-xs font-semibold text-slate-900 dark:text-white">
                            ${po.totalAmount.toLocaleString()}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {po.status.replace('_', ' ')}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
