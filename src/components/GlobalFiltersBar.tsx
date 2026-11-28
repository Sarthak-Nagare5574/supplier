import { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown, Filter, RotateCcw, Search } from 'lucide-react';
import { SUPPLIERS } from '../data/mockData';
import {
  DateRangePreset,
  GlobalFilters,
  MaterialCategory,
  RiskLevelFilter,
} from '../types/supplyChain';

interface GlobalFiltersBarProps {
  filters: GlobalFilters;
  onChange: (next: GlobalFilters) => void;
  onReset: () => void;
}

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: '30D', label: '30D' },
  { value: '90D', label: '90D' },
  { value: 'YTD', label: 'YTD' },
  { value: 'ALL', label: 'All Time' },
];

const CATEGORIES: Array<{ value: MaterialCategory | 'ALL'; label: string }> = [
  { value: 'ALL', label: 'All Categories' },
  { value: 'Raw Materials', label: 'Raw Materials' },
  { value: 'Electronics', label: 'Electronics' },
  { value: 'Packaging', label: 'Packaging' },
];

const RISK_LEVELS: Array<{ value: RiskLevelFilter; label: string }> = [
  { value: 'ALL', label: 'All Risk' },
  { value: 'HIGH_RISK', label: 'High Risk' },
  { value: 'CRITICAL_SHORTAGES', label: 'Shortages' },
];

export function GlobalFiltersBar({ filters, onChange, onReset }: GlobalFiltersBarProps) {
  const [supplierDropdownOpen, setSupplierDropdownOpen] = useState(false);
  const [supplierSearch, setSupplierSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setSupplierDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const filteredSupplierOptions = SUPPLIERS.filter(
    (s) =>
      s.name.toLowerCase().includes(supplierSearch.toLowerCase()) ||
      s.code.toLowerCase().includes(supplierSearch.toLowerCase())
  );

  const toggleSupplier = (id: string) => {
    const exists = filters.selectedSupplierIds.includes(id);
    const nextIds = exists
      ? filters.selectedSupplierIds.filter((s) => s !== id)
      : [...filters.selectedSupplierIds, id];
    onChange({ ...filters, selectedSupplierIds: nextIds });
  };

  const hasActiveFilters =
    filters.dateRange !== 'ALL' ||
    filters.selectedSupplierIds.length > 0 ||
    filters.category !== 'ALL' ||
    filters.riskLevel !== 'ALL';

  const supplierButtonLabel =
    filters.selectedSupplierIds.length === 0
      ? 'All Suppliers (12)'
      : filters.selectedSupplierIds.length === 1
        ? SUPPLIERS.find((s) => s.id === filters.selectedSupplierIds[0])?.name ?? '1 Supplier'
        : `${filters.selectedSupplierIds.length} Suppliers`;

  return (
    <div className="bg-white/80 dark:bg-[#0d1322]/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/60 px-4 sm:px-5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {/* Date Range Segmented Control */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-[#131c2e] rounded-lg border border-slate-200 dark:border-slate-800/80">
            <Calendar className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 ml-1.5 mr-1 shrink-0" aria-hidden="true" />
            {DATE_PRESETS.map((preset) => {
              const active = filters.dateRange === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => onChange({ ...filters, dateRange: preset.value })}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {/* Supplier Multi-Select Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setSupplierDropdownOpen((prev) => !prev)}
              aria-expanded={supplierDropdownOpen}
              className={`inline-flex items-center justify-between gap-1.5 px-2.5 py-1.5 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filters.selectedSupplierIds.length > 0
                  ? 'bg-indigo-500/10 border-indigo-500/40 text-indigo-700 dark:text-indigo-300'
                  : 'bg-white dark:bg-[#131c2e] border-slate-200 dark:border-slate-800/80 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <Filter className="w-3 h-3 shrink-0" aria-hidden="true" />
              <span className="max-w-[155px] truncate">{supplierButtonLabel}</span>
              <ChevronDown className="w-3 h-3 opacity-70 shrink-0" aria-hidden="true" />
            </button>

            {supplierDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-68 bg-white/95 dark:bg-[#0f172a]/95 backdrop-blur-xl border border-slate-200 dark:border-slate-700/70 rounded-lg shadow-2xl z-40 overflow-hidden">
                <div className="p-2 border-b border-slate-200 dark:border-slate-800/70">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
                    <input
                      type="text"
                      value={supplierSearch}
                      onChange={(e) => setSupplierSearch(e.target.value)}
                      placeholder="Filter suppliers..."
                      className="w-full pl-8 pr-2.5 py-1 text-xs bg-slate-50 dark:bg-[#131c2e] border border-slate-200 dark:border-slate-700/70 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto py-1">
                  {filteredSupplierOptions.length === 0 ? (
                    <div className="px-3 py-4 text-xs text-center text-slate-500">
                      No matching suppliers
                    </div>
                  ) : (
                    filteredSupplierOptions.map((sup) => {
                      const checked = filters.selectedSupplierIds.includes(sup.id);
                      return (
                        <button
                          key={sup.id}
                          type="button"
                          onClick={() => toggleSupplier(sup.id)}
                          className="w-full flex items-center justify-between gap-2 px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                              {sup.name}
                            </div>
                            <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                              {sup.code} · {sup.category}
                            </div>
                          </div>
                          <span
                            className={`w-3.5 h-3.5 rounded flex items-center justify-center border shrink-0 ${
                              checked
                                ? 'bg-indigo-600 dark:bg-indigo-500 border-indigo-600 dark:border-indigo-500 text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {checked && <Check className="w-2.5 h-2.5" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div className="flex items-center justify-between px-3 py-1.5 bg-slate-50 dark:bg-[#090d16]/70 border-t border-slate-200 dark:border-slate-800/70">
                  <button
                    type="button"
                    onClick={() => onChange({ ...filters, selectedSupplierIds: [] })}
                    className="text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  >
                    Clear
                  </button>
                  <button
                    type="button"
                    onClick={() => setSupplierDropdownOpen(false)}
                    className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Material Category Filter */}
          <div className="relative">
            <select
              aria-label="Material Category Filter"
              value={filters.category}
              onChange={(e) =>
                onChange({ ...filters, category: e.target.value as MaterialCategory | 'ALL' })
              }
              className="appearance-none pl-2.5 pr-7 py-1.5 text-[11px] font-medium rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#131c2e] text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500 cursor-pointer"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value} className="bg-white dark:bg-[#0f172a]">
                  {cat.label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-3 h-3 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          {/* Alert / Risk Level Toggle */}
          <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-[#131c2e] rounded-lg border border-slate-200 dark:border-slate-800/80">
            {RISK_LEVELS.map((rl) => {
              const active = filters.riskLevel === rl.value;
              return (
                <button
                  key={rl.value}
                  type="button"
                  onClick={() => onChange({ ...filters, riskLevel: rl.value })}
                  className={`px-2 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? rl.value === 'ALL'
                        ? 'bg-indigo-600 dark:bg-indigo-500 text-white shadow-xs'
                        : rl.value === 'HIGH_RISK'
                          ? 'bg-rose-600 dark:bg-rose-500 text-white shadow-xs'
                          : 'bg-amber-500 text-slate-950 font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {rl.label}
                </button>
              );
            })}
          </div>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
