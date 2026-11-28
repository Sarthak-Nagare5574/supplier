import { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Download,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts';
import {
  AlertCategory,
  KpiSummary,
  ReconciledInventoryItem,
  ReconciledLedgerRow,
  SmartAlert,
  SupplierGrade,
  SupplierScorecard,
} from '../types/supplyChain';
import { exportSmartAlertsCSV } from '../utils/reconciliationEngine';
import { GradeBadge } from './StatusTag';

interface ControlCenterTabProps {
  kpiSummary: KpiSummary;
  supplierScorecards: SupplierScorecard[];
  reconciledInventory: ReconciledInventoryItem[];
  ledgerRows: ReconciledLedgerRow[];
  smartAlerts: SmartAlert[];
  isDark: boolean;
  onSelectSupplier: (supplierId: string) => void;
  onSelectMaterial: (materialId: string) => void;
  onSelectPO: (poId: string) => void;
}

const GRADE_COLORS: Record<SupplierGrade, string> = {
  A: '#10b981',
  B: '#6366f1',
  C: '#f59e0b',
  F: '#f43f5e',
};

function CircularProgressRing({ percent, isDark }: { percent: number; isDark: boolean }) {
  const radius = 16;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;
  const strokeColor =
    clamped >= 90 ? '#10b981' : clamped >= 75 ? '#f59e0b' : '#f43f5e';

  return (
    <svg width="42" height="42" viewBox="0 0 42 42" className="shrink-0 -rotate-90">
      <circle
        cx="21"
        cy="21"
        r={radius}
        fill="none"
        stroke={isDark ? 'rgba(51, 65, 85, 0.55)' : 'rgba(203, 213, 225, 0.85)'}
        strokeWidth="4"
      />
      <circle
        cx="21"
        cy="21"
        r={radius}
        fill="none"
        stroke={strokeColor}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export function ControlCenterTab({
  kpiSummary,
  supplierScorecards,
  reconciledInventory,
  ledgerRows,
  smartAlerts,
  isDark,
  onSelectSupplier,
  onSelectMaterial,
  onSelectPO,
}: ControlCenterTabProps) {
  const [alertFilter, setAlertFilter] = useState<'ALL' | AlertCategory>('ALL');

  const gridStroke = isDark ? 'rgba(51,65,85,0.45)' : 'rgba(203,213,225,0.65)';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const yCategoryTickColor = isDark ? '#cbd5e1' : '#334155';

  const scatterData = useMemo(
    () =>
      supplierScorecards.map((sc) => ({
        id: sc.supplier.id,
        name: sc.supplier.name,
        code: sc.supplier.code,
        category: sc.supplier.category,
        otdPercent: sc.otdPercent,
        rejectionRatePercent: sc.rejectionRatePercent,
        compositeScore: sc.compositeScore,
        grade: sc.grade,
        z: Math.max(110, sc.totalPOs * 75),
      })),
    [supplierScorecards]
  );

  const inventoryChartData = useMemo(() => {
    return [...reconciledInventory]
      .sort((a, b) => a.daysOfSupply - b.daysOfSupply)
      .slice(0, 7)
      .map((inv) => ({
        id: inv.item.id,
        sku: inv.item.sku,
        name: inv.item.name,
        daysOfSupply: inv.daysOfSupply,
        currentStock: inv.item.currentStock,
        safetyStock: inv.item.safetyStock,
        status: inv.stockStatus,
      }));
  }, [reconciledInventory]);

  const poStatusSummary = useMemo(() => {
    const counts = {
      'Fully Reconciled': 0,
      'Partial Delivery': 0,
      'Quantity Mismatch': 0,
      'Quality Defect': 0,
    };
    for (const r of ledgerRows) {
      counts[r.matchingStatus] += 1;
    }
    return [
      { status: 'Reconciled', count: counts['Fully Reconciled'], color: '#10b981' },
      { status: 'Partial', count: counts['Partial Delivery'], color: '#6366f1' },
      { status: 'Mismatch', count: counts['Quantity Mismatch'], color: '#f59e0b' },
      { status: 'Defect', count: counts['Quality Defect'], color: '#f43f5e' },
    ];
  }, [ledgerRows]);

  const filteredAlerts = useMemo(() => {
    if (alertFilter === 'ALL') return smartAlerts;
    return smartAlerts.filter((a) => a.category === alertFilter);
  }, [smartAlerts, alertFilter]);

  const handleAlertAction = (alert: SmartAlert) => {
    if (alert.entityType === 'supplier') onSelectSupplier(alert.entityId);
    else if (alert.entityType === 'material') onSelectMaterial(alert.entityId);
    else onSelectPO(alert.entityId);
  };

  return (
    <div className="space-y-4">
      {/* Compact KPI Strip */}
      <section aria-label="Executive KPIs" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {/* 1. Total Open PO Value */}
        <div className="glass-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Open PO Value
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                ${kpiSummary.totalOpenPOValue.toLocaleString()}
              </span>
              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-mono font-semibold rounded bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/25 tabular-nums">
                <ArrowUpRight className="w-2.5 h-2.5" aria-hidden="true" />
                +{kpiSummary.openPOValueTrendPct}%
              </span>
            </div>
          </div>
        </div>

        {/* 2. Average OTD (%) with Circular Progress Ring */}
        <div className="glass-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Average OTD
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-slate-900 dark:text-white">
                {kpiSummary.avgOtdPercent.toFixed(1)}%
              </span>
              <span className="px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 tabular-nums">
                Target 95%
              </span>
            </div>
          </div>
          <CircularProgressRing percent={kpiSummary.avgOtdPercent} isDark={isDark} />
        </div>

        {/* 3. High-Risk Suppliers */}
        <div className="glass-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              High-Risk Suppliers
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-rose-600 dark:text-rose-400">
                {kpiSummary.highRiskSuppliersCount}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                / {kpiSummary.totalActiveSuppliers}
              </span>
            </div>
          </div>
          <span className="px-2 py-1 text-[11px] font-mono font-semibold rounded-md bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/30 whitespace-nowrap shrink-0">
            Grades C / F
          </span>
        </div>

        {/* 4. Shortage Risk Items */}
        <div className="glass-card rounded-xl px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Shortage Risk Items
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold font-mono tabular-nums tracking-tight text-amber-600 dark:text-amber-400">
                {kpiSummary.criticalShortagesCount}
              </span>
              <span className="text-xs font-mono text-slate-400 dark:text-slate-500 tabular-nums">
                / {kpiSummary.totalMaterialsCount}
              </span>
            </div>
          </div>
          <span className="px-2 py-1 text-[11px] font-mono font-semibold rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap shrink-0">
            {'< 7d Cover'}
          </span>
        </div>
      </section>

      {/* 2x2 Glassy Card Layout */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Visual 1: Supplier Risk Matrix */}
        <div className="glass-card rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Supplier Risk Matrix
            </h2>
            <div className="flex items-center gap-2.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
              {(['A', 'B', 'C', 'F'] as SupplierGrade[]).map((g) => (
                <span key={g} className="inline-flex items-center gap-1">
                  <span
                    className="w-2 h-2 rounded-xs"
                    style={{ backgroundColor: GRADE_COLORS[g] }}
                  />
                  {g}
                </span>
              ))}
            </div>
          </div>

          <div className="h-64 w-full">
            {scatterData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No supplier receipts match current filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 8, right: 14, bottom: 16, left: -10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis
                    type="number"
                    dataKey="otdPercent"
                    domain={[0, 105]}
                    unit="%"
                    tick={{ fontSize: 10, fill: tickColor }}
                    label={{
                      value: 'OTD %',
                      position: 'bottom',
                      offset: 2,
                      fontSize: 10,
                      fill: tickColor,
                    }}
                  />
                  <YAxis
                    type="number"
                    dataKey="rejectionRatePercent"
                    domain={[0, 30]}
                    unit="%"
                    tick={{ fontSize: 10, fill: tickColor }}
                  />
                  <ZAxis type="number" dataKey="z" range={[90, 300]} />
                  <ReferenceLine x={85} stroke="#10b981" strokeDasharray="4 4" strokeOpacity={0.55} />
                  <ReferenceLine y={5} stroke="#f43f5e" strokeDasharray="4 4" strokeOpacity={0.55} />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3', stroke: '#6366f1' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const pt = payload[0].payload as (typeof scatterData)[number];
                      return (
                        <div className="bg-white dark:bg-[#090d16]/95 border border-slate-200 dark:border-slate-700/80 rounded-lg p-2.5 shadow-xl text-xs space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900 dark:text-white">
                              {pt.name}
                            </span>
                            <GradeBadge grade={pt.grade} />
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums text-[11px]">
                            <span className="text-slate-600 dark:text-slate-300">
                              OTD {pt.otdPercent}%
                            </span>
                            <span className="text-rose-600 dark:text-rose-400">
                              Rej {pt.rejectionRatePercent}%
                            </span>
                            <span className="text-indigo-600 dark:text-indigo-300">
                              Score {pt.compositeScore}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Scatter
                    data={scatterData}
                    onClick={(_data, index) => {
                      const entry = scatterData[index];
                      if (entry) onSelectSupplier(entry.id);
                    }}
                    className="cursor-pointer"
                  >
                    {scatterData.map((entry) => (
                      <Cell
                        key={entry.id}
                        fill={GRADE_COLORS[entry.grade]}
                        fillOpacity={0.85}
                        stroke={GRADE_COLORS[entry.grade]}
                        strokeWidth={1}
                      />
                    ))}
                  </Scatter>
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Visual 2: Inventory Stock-Cover Bar vs Safety Stock */}
        <div className="glass-card rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Stock Cover vs Safety Threshold
            </h2>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Lowest Runway SKUs
            </span>
          </div>

          <div className="h-64 w-full">
            {inventoryChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                No materials match current filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={inventoryChartData}
                  margin={{ top: 8, right: 10, bottom: 8, left: -12 }}
                  onClick={(state) => {
                    const match = inventoryChartData.find((d) => d.sku === state?.activeLabel);
                    if (match) onSelectMaterial(match.id);
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis dataKey="sku" tick={{ fontSize: 10, fill: tickColor }} interval={0} />
                  <YAxis tick={{ fontSize: 10, fill: tickColor }} />
                  <Tooltip
                    cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) return null;
                      const item = payload[0].payload as (typeof inventoryChartData)[number];
                      return (
                        <div className="bg-white dark:bg-[#090d16]/95 border border-slate-200 dark:border-slate-700/80 rounded-lg p-2.5 shadow-xl text-xs space-y-1">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {item.sku} · {item.name}
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums text-[11px]">
                            <span className="text-indigo-600 dark:text-indigo-400">
                              Cur {item.currentStock.toLocaleString()}
                            </span>
                            <span className="text-rose-600 dark:text-rose-400">
                              Safe {item.safetyStock.toLocaleString()}
                            </span>
                            <span className="text-amber-600 dark:text-amber-400">
                              {item.daysOfSupply}d cover
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px', paddingTop: '4px' }} />
                  <Bar
                    dataKey="currentStock"
                    name="Current Stock"
                    fill="#6366f1"
                    radius={[3, 3, 0, 0]}
                    className="cursor-pointer"
                  />
                  <Bar
                    dataKey="safetyStock"
                    name="Safety Stock"
                    fill="#f43f5e"
                    radius={[3, 3, 0, 0]}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Visual 3: Actionable Risk Alert Feed */}
        <div className="glass-card rounded-xl p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              Actionable Risk Alert Feed
            </h2>
            <div className="flex items-center gap-1.5">
              <div className="flex items-center gap-0.5 p-0.5 bg-slate-100 dark:bg-[#090d16]/80 rounded-md border border-slate-200 dark:border-slate-800">
                {(
                  [
                    { key: 'ALL', label: `All (${smartAlerts.length})` },
                    { key: 'REPEATED_DELAY', label: 'Delays' },
                    { key: 'MATERIAL_SHORTAGE', label: 'Stock' },
                    { key: 'PO_DISCREPANCY', label: 'PO' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.key}
                    type="button"
                    onClick={() => setAlertFilter(t.key)}
                    className={`px-2 py-0.5 text-[10px] font-medium rounded transition-colors cursor-pointer ${
                      alertFilter === t.key
                        ? 'bg-indigo-600 dark:bg-indigo-500 text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => exportSmartAlertsCSV(filteredAlerts)}
                disabled={filteredAlerts.length === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-medium text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 disabled:opacity-40 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="flex-1 max-h-64 overflow-y-auto space-y-2 pr-1">
            {filteredAlerts.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-center">
                <CheckCircle2 className="w-6 h-6 text-emerald-500 mb-1.5" aria-hidden="true" />
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  No active risk alerts
                </span>
              </div>
            ) : (
              filteredAlerts.map((alert) => {
                const critical = alert.severity === 'CRITICAL';
                return (
                  <div
                    key={alert.id}
                    className="bg-slate-50/90 dark:bg-[#131c2e]/85 border border-slate-200 dark:border-slate-800/80 rounded-lg px-3 py-2 flex items-center justify-between gap-2.5 hover:border-indigo-400 dark:hover:border-indigo-500/40 transition-colors"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span
                        className={`mt-0.5 p-1 rounded border shrink-0 ${
                          critical
                            ? 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
                            : 'bg-amber-500/10 border-amber-500/30 text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {alert.category === 'REPEATED_DELAY' ? (
                          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : alert.category === 'MATERIAL_SHORTAGE' ? (
                          <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-medium text-slate-900 dark:text-white truncate">
                            {alert.title}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-semibold px-1.5 py-0.2 rounded border shrink-0 ${
                              critical
                                ? 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/25'
                                : 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25'
                            }`}
                          >
                            {alert.metricLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 truncate mt-0.5">
                          {alert.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => exportSmartAlertsCSV([alert])}
                        title="Export this alert as CSV"
                        className="px-2 py-1 text-[10px] font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/25 rounded transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Export CSV
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAlertAction(alert)}
                        aria-label={`Inspect ${alert.title}`}
                        className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-200/70 dark:bg-slate-800/70 hover:bg-slate-200 dark:hover:bg-slate-700 rounded transition-colors cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Visual 4: PO Reconciliation & Variance Overview */}
        <div className="glass-card rounded-xl p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-900 dark:text-white">
              PO Reconciliation Distribution
            </h2>
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {ledgerRows.length} Active POs
            </span>
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={poStatusSummary}
                layout="vertical"
                margin={{ top: 4, right: 18, bottom: 4, left: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 10, fill: tickColor }} allowDecimals={false} />
                <YAxis
                  type="category"
                  dataKey="status"
                  tick={{ fontSize: 11, fill: yCategoryTickColor }}
                  width={74}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(99,102,241,0.08)' }}
                  contentStyle={{
                    backgroundColor: isDark ? '#090d16' : '#ffffff',
                    borderColor: isDark ? '#334155' : '#cbd5e1',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: isDark ? '#f8fafc' : '#0f172a',
                  }}
                />
                <Bar dataKey="count" name="Purchase Orders" radius={[0, 4, 4, 0]} barSize={18}>
                  {poStatusSummary.map((entry) => (
                    <Cell key={entry.status} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Quick Top Variance POs */}
          <div className="mt-2 pt-2.5 border-t border-slate-200 dark:border-slate-800/70 grid grid-cols-2 gap-2">
            {ledgerRows
              .filter((r) => r.netDiscrepancy > 0 && r.matchingStatus !== 'Partial Delivery')
              .slice(0, 2)
              .map((row) => (
                <button
                  key={row.po.id}
                  type="button"
                  onClick={() => onSelectPO(row.po.id)}
                  className="bg-slate-50/90 dark:bg-[#131c2e]/80 hover:bg-slate-100 dark:hover:bg-[#1a263e] border border-slate-200 dark:border-slate-800/80 rounded-lg px-2.5 py-2 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {row.poNumber}
                    </span>
                    <span className="text-rose-600 dark:text-rose-400 font-semibold">
                      -{row.netDiscrepancy.toLocaleString()} {row.unitOfMeasure}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {row.materialSku} · {row.supplierName}
                  </div>
                </button>
              ))}
          </div>
        </div>
      </section>
    </div>
  );
}
