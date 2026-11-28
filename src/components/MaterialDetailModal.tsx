import { useEffect, useMemo } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Area,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ReconciledInventoryItem } from '../types/supplyChain';
import { StockStatusTag } from './StatusTag';

interface MaterialDetailModalProps {
  material: ReconciledInventoryItem | null;
  isDark: boolean;
  onClose: () => void;
}

export function MaterialDetailModal({ material, isDark, onClose }: MaterialDetailModalProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (material) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [material, onClose]);

  const forecastSeries = useMemo(() => {
    if (!material) return [];
    let runningStock = material.item.currentStock;
    return material.demandForecast.map((day) => {
      const incomingToday = material.openPOs
        .filter((po) => po.promisedDeliveryDate === day.date)
        .reduce((s, po) => s + po.remainingQty, 0);
      runningStock = Math.max(0, runningStock + incomingToday - day.requiredQty);
      return {
        date: day.date.slice(5),
        requiredQty: day.requiredQty,
        projectedStock: runningStock,
        safetyStock: material.item.safetyStock,
      };
    });
  }, [material]);

  const gridStroke = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(203,213,225,0.7)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';

  return (
    <AnimatePresence>
      {material && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/40 dark:bg-[#050810]/70 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label={`Material Forecast: ${material.item.name}`}
            className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto glass-surface rounded-xl shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0d1322]/95 backdrop-blur-md px-5 py-3.5 border-b border-slate-200 dark:border-slate-800/70 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-indigo-600 dark:text-indigo-300">
                    {material.item.sku}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {material.item.category}
                  </span>
                  <StockStatusTag status={material.stockStatus} />
                </div>
                <h2 className="text-base font-bold tracking-tight text-slate-900 dark:text-white mt-1">
                  {material.item.name}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close material modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {/* Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Current Stock
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {material.item.currentStock.toLocaleString()}{' '}
                    <span className="text-xs font-normal text-slate-400">
                      {material.item.unitOfMeasure}
                    </span>
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Days of Supply
                  </div>
                  <div
                    className={`text-lg font-bold font-mono tabular-nums mt-0.5 ${
                      material.daysOfSupply < 7
                        ? 'text-rose-600 dark:text-rose-400'
                        : material.daysOfSupply < 14
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {material.daysOfSupply.toFixed(1)}d
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    In-Transit
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-indigo-600 dark:text-indigo-300 mt-0.5">
                    +{material.onOrderQty.toLocaleString()}
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    30d Demand
                  </div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {material.projected30DayDemand.toLocaleString()}
                  </div>
                </div>
              </div>

              {/* 30-Day Production Demand Projection */}
              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    30-Day Demand & Projected Stock Cover
                  </h3>
                  <span className="text-[10px] font-mono text-rose-600 dark:text-rose-400">
                    Safety: {material.item.safetyStock.toLocaleString()} {material.item.unitOfMeasure}
                  </span>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={forecastSeries}
                      margin={{ top: 8, right: 10, bottom: 4, left: -8 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                      <XAxis dataKey="date" tick={{ fontSize: 10, fill: tickColor }} interval={4} />
                      <YAxis tick={{ fontSize: 10, fill: tickColor }} />
                      <ReferenceLine y={material.item.safetyStock} stroke="#f43f5e" strokeDasharray="4 4" />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? '#090d16' : '#ffffff',
                          borderColor: isDark ? '#334155' : '#cbd5e1',
                          borderRadius: '8px',
                          fontSize: '11px',
                          color: isDark ? '#f8fafc' : '#0f172a',
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: '10px' }} />
                      <Area
                        type="monotone"
                        dataKey="projectedStock"
                        name="Projected Stock"
                        fill="#10b981"
                        fillOpacity={0.16}
                        stroke="#10b981"
                        strokeWidth={2}
                      />
                      <Bar
                        dataKey="requiredQty"
                        name="Daily Demand"
                        fill="#6366f1"
                        radius={[2, 2, 0, 0]}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* In-Transit Replenishment */}
              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/70">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    In-Transit Replenishment ({material.openPOs.length})
                  </h3>
                </div>
                {material.openPOs.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No open POs scheduled.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {material.openPOs.map((po) => (
                      <div
                        key={po.poNumber}
                        className="px-4 py-2.5 flex items-center justify-between gap-4 text-xs"
                      >
                        <div>
                          <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-300">
                            {po.poNumber}
                          </span>
                          <span className="mx-2 text-slate-400 dark:text-slate-600">·</span>
                          <span className="text-slate-700 dark:text-slate-300">{po.supplierName}</span>
                        </div>
                        <div className="text-right font-mono tabular-nums">
                          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                            +{po.remainingQty.toLocaleString()} {material.item.unitOfMeasure}
                          </span>
                          <span className="ml-3 text-slate-500 dark:text-slate-400">
                            ETA {po.promisedDeliveryDate}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
