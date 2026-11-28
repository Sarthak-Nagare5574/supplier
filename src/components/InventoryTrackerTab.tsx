import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronRight, Search } from 'lucide-react';
import { ReconciledInventoryItem } from '../types/supplyChain';
import { StockStatusTag } from './StatusTag';

interface InventoryTrackerTabProps {
  items: ReconciledInventoryItem[];
  onSelectMaterial: (materialId: string) => void;
}

type SortKey =
  | 'sku'
  | 'name'
  | 'unitCost'
  | 'currentStock'
  | 'onOrderQty'
  | 'dailyBurnRate'
  | 'daysOfSupply';

export function InventoryTrackerTab({ items, onSelectMaterial }: InventoryTrackerTabProps) {
  const [search, setSearch] = useState('');
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [sortKey, setSortKey] = useState<SortKey>('daysOfSupply');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'sku' || key === 'name' || key === 'daysOfSupply' ? 'asc' : 'desc');
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = items.filter((inv) => {
      if (atRiskOnly && !inv.isShortageRisk) return false;
      if (
        q &&
        !inv.item.sku.toLowerCase().includes(q) &&
        !inv.item.name.toLowerCase().includes(q) &&
        !inv.item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case 'sku':
          cmp = a.item.sku.localeCompare(b.item.sku);
          break;
        case 'name':
          cmp = a.item.name.localeCompare(b.item.name);
          break;
        case 'unitCost':
          cmp = a.item.unitCost - b.item.unitCost;
          break;
        case 'currentStock':
          cmp = a.item.currentStock - b.item.currentStock;
          break;
        case 'onOrderQty':
          cmp = a.onOrderQty - b.onOrderQty;
          break;
        case 'dailyBurnRate':
          cmp = a.item.dailyBurnRate - b.item.dailyBurnRate;
          break;
        case 'daysOfSupply':
          cmp = a.daysOfSupply - b.daysOfSupply;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [items, search, atRiskOnly, sortKey, sortDir]);

  const shortageCount = items.filter((i) => i.isShortageRisk).length;
  const reorderCount = items.filter((i) => i.stockStatus === 'Reorder Suggested').length;
  const optimalCount = items.filter((i) => i.stockStatus === 'Optimal').length;

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return <ArrowUpDown className="w-3 h-3 opacity-40" aria-hidden="true" />;
    return sortDir === 'asc' ? (
      <ArrowUp className="w-3 h-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3 h-3 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    );
  };

  return (
    <div className="space-y-3">
      {/* Compact Toolbar */}
      <div className="glass-card rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
            Inventory & Shortage Tracker
          </h2>
          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className="text-rose-600 dark:text-rose-400">{shortageCount} Shortage</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-amber-600 dark:text-amber-400">{reorderCount} Reorder</span>
            <span className="text-slate-300 dark:text-slate-600">·</span>
            <span className="text-emerald-600 dark:text-emerald-400">{optimalCount} Optimal</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            role="switch"
            aria-checked={atRiskOnly}
            onClick={() => setAtRiskOnly((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              atRiskOnly
                ? 'bg-rose-500/10 border-rose-500/35 text-rose-700 dark:text-rose-300'
                : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
            }`}
          >
            <span
              className={`w-7 h-3.5 rounded-full p-0.5 transition-colors flex items-center ${
                atRiskOnly ? 'bg-rose-500 justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
              }`}
            >
              <span className="w-2.5 h-2.5 rounded-full bg-white" />
            </span>
            At-Risk Items Only
          </button>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU or material..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#131c2e] border border-slate-200 dark:border-slate-800/80 rounded-lg text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* Compact Glass Table */}
      <div className="glass-card rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800/80 bg-slate-100/80 dark:bg-[#0d1322]/90 text-[10px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('sku')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    SKU {renderSortIcon('sku')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Material {renderSortIcon('name')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">Category</th>
                <th className="py-2.5 px-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('unitCost')}
                    className="inline-flex items-center gap-1 justify-end hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Unit Cost {renderSortIcon('unitCost')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('currentStock')}
                    className="inline-flex items-center gap-1 justify-end hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Current Stock {renderSortIcon('currentStock')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('onOrderQty')}
                    className="inline-flex items-center gap-1 justify-end hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    In-Transit {renderSortIcon('onOrderQty')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5 text-right">
                  <button
                    type="button"
                    onClick={() => handleSort('dailyBurnRate')}
                    className="inline-flex items-center gap-1 justify-end hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Burn/Day {renderSortIcon('dailyBurnRate')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">
                  <button
                    type="button"
                    onClick={() => handleSort('daysOfSupply')}
                    className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Days of Supply {renderSortIcon('daysOfSupply')}
                  </button>
                </th>
                <th className="py-2.5 px-3.5">Status</th>
                <th className="py-2.5 px-2 w-7" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800/60 text-xs">
              {filteredAndSorted.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    No inventory items match the current filters.
                  </td>
                </tr>
              ) : (
                filteredAndSorted.map((inv) => {
                  const barPct = Math.min(100, Math.round((inv.daysOfSupply / 25) * 100));
                  const barColor =
                    inv.daysOfSupply < 7
                      ? 'bg-rose-500'
                      : inv.daysOfSupply < 14
                        ? 'bg-amber-500'
                        : 'bg-emerald-500';
                  return (
                    <tr
                      key={inv.item.id}
                      onClick={() => onSelectMaterial(inv.item.id)}
                      className="hover:bg-slate-100/80 dark:hover:bg-[#131c2e]/75 transition-colors cursor-pointer group"
                    >
                      <td className="py-2.5 px-3.5 font-mono text-[11px] text-indigo-600 dark:text-indigo-300 whitespace-nowrap">
                        {inv.item.sku}
                      </td>
                      <td className="py-2.5 px-3.5">
                        <div className="font-medium text-slate-900 dark:text-white leading-tight">
                          {inv.item.name}
                        </div>
                        <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                          Safe {inv.item.safetyStock.toLocaleString()} · ROP{' '}
                          {inv.item.reorderPoint.toLocaleString()}
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {inv.item.category}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        ${inv.item.unitCost.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono font-medium tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {inv.item.currentStock.toLocaleString()}{' '}
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 font-normal">
                          {inv.item.unitOfMeasure}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[11px] tabular-nums whitespace-nowrap">
                        {inv.onOrderQty > 0 ? (
                          <span className="text-indigo-600 dark:text-indigo-300 font-medium">
                            +{inv.onOrderQty.toLocaleString()}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3.5 text-right font-mono text-[11px] tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {inv.item.dailyBurnRate.toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3.5 min-w-[130px]">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-mono font-semibold text-[11px] tabular-nums w-11 ${
                              inv.daysOfSupply < 7
                                ? 'text-rose-600 dark:text-rose-400'
                                : inv.daysOfSupply < 14
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {inv.daysOfSupply.toFixed(1)}d
                          </span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${barColor}`}
                              style={{ width: `${barPct}%` }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <StockStatusTag status={inv.stockStatus} />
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
