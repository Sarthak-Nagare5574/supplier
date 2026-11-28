import { useMemo, useState } from 'react';
import { ChevronRight, Download, Search } from 'lucide-react';
import { MatchingStatus, ReconciledLedgerRow } from '../types/supplyChain';
import { exportReconciledAlertsCSV } from '../utils/reconciliationEngine';
import { MatchingStatusTag } from './StatusTag';

interface LedgerTabProps {
  rows: ReconciledLedgerRow[];
  onSelectPO: (poId: string) => void;
}

const STATUS_FILTERS: Array<{ value: 'ALL' | MatchingStatus; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'Fully Reconciled', label: 'Reconciled' },
  { value: 'Partial Delivery', label: 'Partial' },
  { value: 'Quantity Mismatch', label: 'Qty Mismatch' },
  { value: 'Quality Defect', label: 'Defect' },
];

export function LedgerTab({ rows, onSelectPO }: LedgerTabProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | MatchingStatus>('ALL');

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'ALL' && r.matchingStatus !== statusFilter) return false;
      if (
        q &&
        !r.poNumber.toLowerCase().includes(q) &&
        !r.materialSku.toLowerCase().includes(q) &&
        !r.materialName.toLowerCase().includes(q) &&
        !r.supplierName.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [rows, search, statusFilter]);

  return (
    <div className="space-y-3">
      {/* Compact Toolbar & Export Action */}
      <div className="glass-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            PO Reconciliation & Discrepancy Ledger
          </h2>
          <div className="flex flex-wrap items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-[#131c2e] rounded-lg border border-slate-200 dark:border-slate-800/80">
            {STATUS_FILTERS.map((sf) => {
              const count =
                sf.value === 'ALL'
                  ? rows.length
                  : rows.filter((r) => r.matchingStatus === sf.value).length;
              return (
                <button
                  key={sf.value}
                  type="button"
                  onClick={() => setStatusFilter(sf.value)}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === sf.value
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {sf.label} ({count})
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-52">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PO, SKU, supplier..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={() => exportReconciledAlertsCSV(filteredRows)}
            disabled={filteredRows.length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export Alert Records (CSV)
          </button>
        </div>
      </div>

      {/* Compact Glass Ledger Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/80 dark:bg-[#0d1322]/90 text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3.5">PO Number</th>
                <th className="py-2.5 px-3.5">Material SKU</th>
                <th className="py-2.5 px-3.5 text-right">Ordered</th>
                <th className="py-2.5 px-3.5 text-right">Received</th>
                <th className="py-2.5 px-3.5 text-right">Inspected</th>
                <th className="py-2.5 px-3.5 text-right">Passed</th>
                <th className="py-2.5 px-3.5 text-right">Rejected</th>
                <th className="py-2.5 px-3.5 text-right">Net Variance</th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-2 w-7" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-xs">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No purchase order reconciliation records match your current filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.po.id}
                    onClick={() => onSelectPO(row.po.id)}
                    className="hover:bg-slate-100/80 dark:hover:bg-[#131c2e]/75 transition-colors cursor-pointer group"
                  >
                    <td className="py-2.5 px-3.5">
                      <div className="font-mono font-semibold text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
                        {row.poNumber}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[155px]">
                        {row.supplierName}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5">
                      <div className="font-mono text-slate-900 dark:text-white whitespace-nowrap">
                        {row.materialSku}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate max-w-[165px]">
                        {row.materialName}
                      </div>
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {row.orderedQty.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      {row.receivedQty.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {row.inspectedQty.toLocaleString()}
                    </td>
                    <td className="py-2.5 px-3.5 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 font-medium whitespace-nowrap">
                      {row.passedQty.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-3.5 text-right font-mono tabular-nums whitespace-nowrap ${
                        row.rejectedQty > 0
                          ? 'text-rose-600 dark:text-rose-400 font-semibold'
                          : 'text-slate-400 dark:text-slate-600'
                      }`}
                    >
                      {row.rejectedQty.toLocaleString()}
                    </td>
                    <td
                      className={`py-2.5 px-3.5 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                        row.netDiscrepancy === 0
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : row.netDiscrepancy > 0
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {row.netDiscrepancy > 0
                        ? `-${row.netDiscrepancy.toLocaleString()}`
                        : row.netDiscrepancy.toLocaleString()}{' '}
                      <span className="text-[10px] font-normal text-slate-400 dark:text-slate-500">
                        {row.unitOfMeasure}
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 whitespace-nowrap">
                      <MatchingStatusTag status={row.matchingStatus} />
                    </td>
                    <td className="py-2.5 px-2 text-right">
                      <ChevronRight
                        className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors"
                        aria-hidden="true"
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
