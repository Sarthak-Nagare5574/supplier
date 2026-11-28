import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Search } from 'lucide-react';
import { SupplierScorecard } from '../types/supplyChain';
import { GradeBadge } from './StatusTag';

interface SupplierScorecardTabProps {
  scorecards: SupplierScorecard[];
  onSelectSupplier: (supplierId: string) => void;
}

type SortKey =
  | 'code'
  | 'name'
  | 'category'
  | 'tier'
  | 'otdPercent'
  | 'avgLeadTimeDays'
  | 'rejectionRatePercent'
  | 'compositeScore';

export function SupplierScorecardTab({
  scorecards,
  onSelectSupplier,
}: SupplierScorecardTabProps) {
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('compositeScore');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(
        key === 'name' || key === 'code' || key === 'category' || key === 'tier' ? 'asc' : 'desc'
      );
    }
  };

  const sortedRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = scorecards.filter(
      (sc) =>
        !q ||
        sc.supplier.name.toLowerCase().includes(q) ||
        sc.supplier.code.toLowerCase().includes(q) ||
        sc.supplier.country.toLowerCase().includes(q) ||
        sc.supplier.category.toLowerCase().includes(q)
    );

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'code':
          cmp = a.supplier.code.localeCompare(b.supplier.code);
          break;
        case 'name':
          cmp = a.supplier.name.localeCompare(b.supplier.name);
          break;
        case 'category':
          cmp = a.supplier.category.localeCompare(b.supplier.category);
          break;
        case 'tier':
          cmp = a.supplier.tier.localeCompare(b.supplier.tier);
          break;
        case 'otdPercent':
          cmp = a.otdPercent - b.otdPercent;
          break;
        case 'avgLeadTimeDays':
          cmp = a.avgLeadTimeDays - b.avgLeadTimeDays;
          break;
        case 'rejectionRatePercent':
          cmp = a.rejectionRatePercent - b.rejectionRatePercent;
          break;
        case 'compositeScore':
          cmp = a.compositeScore - b.compositeScore;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [scorecards, search, sortKey, sortDir]);

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) {
      return <ArrowUpDown className="w-3 h-3 opacity-40" aria-hidden="true" />;
    }
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    );
  };

  return (
    <div className="space-y-3">
      {/* Compact Glass Toolbar */}
      <div className="glass-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            Supplier Scorecard & Directory
          </h2>
          <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
            {sortedRows.length} Active
          </span>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supplier, code, country..."
            className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Glassy Data Table with Inline Micro-Bars */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/80 dark:bg-[#0d1322]/90 text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('code')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Code {renderSortIcon('code')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Supplier {renderSortIcon('name')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('category')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Category {renderSortIcon('category')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('tier')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Tier {renderSortIcon('tier')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('otdPercent')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    OTD % {renderSortIcon('otdPercent')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('avgLeadTimeDays')}
                    className="inline-flex items-center gap-1 justify-end hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Lead Time {renderSortIcon('avgLeadTimeDays')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('rejectionRatePercent')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Rejection % {renderSortIcon('rejectionRatePercent')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('compositeScore')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Health Score {renderSortIcon('compositeScore')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">Grade</th>
                <th className="py-2.5 px-2 w-7" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-xs">
              {sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No suppliers match your search or global filters.
                  </td>
                </tr>
              ) : (
                sortedRows.map((sc) => {
                  const otdColor =
                    sc.otdPercent >= 85
                      ? 'bg-emerald-500'
                      : sc.otdPercent >= 60
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                  const rejBarPct = Math.min(100, Math.round((sc.rejectionRatePercent / 25) * 100));
                  const rejColor =
                    sc.rejectionRatePercent <= 2
                      ? 'bg-emerald-500'
                      : sc.rejectionRatePercent <= 8
                        ? 'bg-amber-500'
                        : 'bg-rose-500';
                  const scoreColor =
                    sc.compositeScore >= 85
                      ? 'bg-emerald-500'
                      : sc.compositeScore >= 70
                        ? 'bg-indigo-500'
                        : sc.compositeScore >= 55
                          ? 'bg-amber-500'
                          : 'bg-rose-500';

                  return (
                    <tr
                      key={sc.supplier.id}
                      onClick={() => onSelectSupplier(sc.supplier.id)}
                      className="hover:bg-slate-100/80 dark:hover:bg-[#131c2e]/75 transition-colors cursor-pointer group"
                    >
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
                        {sc.supplier.code}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="font-medium text-slate-900 dark:text-white leading-tight">
                          {sc.supplier.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          {sc.supplier.country} · {sc.totalReceipts} GRNs
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {sc.supplier.category}
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-500 dark:text-slate-400 font-mono text-[11px] whitespace-nowrap">
                        {sc.supplier.tier}
                      </td>
                      <td className="py-2.5 px-3.5 min-w-[110px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] tabular-nums text-slate-800 dark:text-slate-200 w-10">
                            {sc.otdPercent.toFixed(0)}%
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${otdColor}`}
                              style={{ width: `${Math.min(100, sc.otdPercent)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {sc.avgLeadTimeDays.toFixed(1)}d
                      </td>
                      <td className="py-2.5 px-3.5 min-w-[110px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[11px] tabular-nums text-slate-800 dark:text-slate-200 w-10">
                            {sc.rejectionRatePercent.toFixed(1)}%
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${rejColor}`}
                              style={{ width: `${rejBarPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 min-w-[120px]">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-semibold text-[11px] tabular-nums text-slate-900 dark:text-white w-9">
                            {sc.compositeScore.toFixed(1)}
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${scoreColor}`}
                              style={{ width: `${Math.min(100, sc.compositeScore)}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <GradeBadge grade={sc.grade} />
                      </td>
                      <td className="py-2.5 px-2 text-right">
                        <ChevronRight
                          className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors"
                          aria-hidden="true"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
