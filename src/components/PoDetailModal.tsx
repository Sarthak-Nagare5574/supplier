import { useEffect } from 'react';
import { X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ReconciledLedgerRow } from '../types/supplyChain';
import { MatchingStatusTag } from './StatusTag';

interface PoDetailModalProps {
  ledgerRow: ReconciledLedgerRow | null;
  onClose: () => void;
}

export function PoDetailModal({ ledgerRow, onClose }: PoDetailModalProps) {
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    if (ledgerRow) {
      window.addEventListener('keydown', handleKey);
    }
    return () => window.removeEventListener('keydown', handleKey);
  }, [ledgerRow, onClose]);

  return (
    <AnimatePresence>
      {ledgerRow && (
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
            aria-label={`PO Reconciliation Details: ${ledgerRow.poNumber}`}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto glass-surface rounded-xl shadow-2xl"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white/95 dark:bg-[#0d1322]/95 backdrop-blur-md px-5 py-3.5 border-b border-slate-200 dark:border-slate-800/70 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-mono text-indigo-600 dark:text-indigo-300">
                    {ledgerRow.supplierCode}
                  </span>
                  <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">·</span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {ledgerRow.supplierName}
                  </span>
                  <MatchingStatusTag status={ledgerRow.matchingStatus} />
                </div>
                <h2 className="text-base font-bold font-mono tracking-tight text-slate-900 dark:text-white mt-1">
                  {ledgerRow.poNumber} · {ledgerRow.materialSku}
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {ledgerRow.materialName} · Ordered {ledgerRow.po.orderDate} · Due{' '}
                  {ledgerRow.po.promisedDeliveryDate}
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close purchase order modal"
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Ordered
                  </div>
                  <div className="text-base font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {ledgerRow.orderedQty.toLocaleString()} {ledgerRow.unitOfMeasure}
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Recd / Passed
                  </div>
                  <div className="text-base font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-0.5">
                    {ledgerRow.receivedQty.toLocaleString()} / {ledgerRow.passedQty.toLocaleString()}
                  </div>
                </div>
                <div className="bg-slate-50 dark:bg-[#090d16]/70 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3">
                  <div className="text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Net Variance
                  </div>
                  <div
                    className={`text-base font-bold font-mono tabular-nums mt-0.5 ${
                      ledgerRow.netDiscrepancy === 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {ledgerRow.netDiscrepancy > 0
                      ? `-${ledgerRow.netDiscrepancy.toLocaleString()}`
                      : ledgerRow.netDiscrepancy.toLocaleString()}{' '}
                    {ledgerRow.unitOfMeasure}
                  </div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-lg p-3 text-xs text-slate-700 dark:text-slate-300">
                <span className="font-semibold text-slate-900 dark:text-white">Audit Note: </span>
                {ledgerRow.alertReason}
              </div>

              <div className="bg-slate-50/80 dark:bg-[#090d16]/60 border border-slate-200 dark:border-slate-800/70 rounded-xl overflow-hidden">
                <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800/70">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                    GRN & QA Inspection Trail ({ledgerRow.receipts.length})
                  </h3>
                </div>
                {ledgerRow.receipts.length === 0 ? (
                  <div className="p-4 text-center text-xs text-slate-500">
                    No GRNs logged against this PO yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800/60">
                    {ledgerRow.receipts.map(({ grn, inspection, isLate, delayDays }) => (
                      <div key={grn.id} className="p-3.5 space-y-1.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 font-mono">
                            <span className="font-semibold text-indigo-600 dark:text-indigo-300">
                              {grn.id}
                            </span>
                            <span className="text-slate-400 dark:text-slate-600">·</span>
                            <span className="text-slate-500 dark:text-slate-400">
                              {grn.deliveryNoteNo}
                            </span>
                          </div>
                          <span
                            className={`font-mono text-[10px] font-semibold px-2 py-0.5 rounded border ${
                              isLate
                                ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30'
                                : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30'
                            }`}
                          >
                            {isLate ? `LATE +${delayDays}d` : 'ON TIME'} · {grn.receivedDate}
                          </span>
                        </div>

                        <div className="grid grid-cols-4 gap-2 pt-1 font-mono tabular-nums text-[11px]">
                          <div>
                            <span className="text-slate-500 block text-[10px]">Recd</span>
                            <span className="text-slate-900 dark:text-white">
                              {grn.quantityReceived.toLocaleString()}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Passed</span>
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {inspection?.quantityPassed.toLocaleString() ?? '—'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Rejected</span>
                            <span
                              className={
                                (inspection?.quantityRejected ?? 0) > 0
                                  ? 'text-rose-600 dark:text-rose-400 font-semibold'
                                  : 'text-slate-500'
                              }
                            >
                              {inspection?.quantityRejected.toLocaleString() ?? '—'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 block text-[10px]">Defect</span>
                            <span className="text-slate-700 dark:text-slate-300 font-sans truncate block">
                              {inspection?.defectReason ?? 'Pending'}
                            </span>
                          </div>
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
