import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Boxes,
  Download,
  FileSpreadsheet,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from 'lucide-react';
import { ControlCenterTab } from './components/ControlCenterTab';
import { GlobalFiltersBar } from './components/GlobalFiltersBar';
import { InventoryTrackerTab } from './components/InventoryTrackerTab';
import { LedgerTab } from './components/LedgerTab';
import { MaterialDetailModal } from './components/MaterialDetailModal';
import { PoDetailModal } from './components/PoDetailModal';
import { SupplierDrawer } from './components/SupplierDrawer';
import { SupplierScorecardTab } from './components/SupplierScorecardTab';
import { ActiveTab, GlobalFilters } from './types/supplyChain';
import { exportReconciledAlertsCSV, runReconciliationEngine } from './utils/reconciliationEngine';

const DEFAULT_FILTERS: GlobalFilters = {
  dateRange: 'ALL',
  selectedSupplierIds: [],
  category: 'ALL',
  riskLevel: 'ALL',
};

const NAV_ITEMS: Array<{
  id: ActiveTab;
  label: string;
  breadcrumb: string;
  icon: typeof Activity;
}> = [
  {
    id: 'control-center',
    label: 'Control Center',
    breadcrumb: 'Risk & Executive Control Center',
    icon: Activity,
  },
  {
    id: 'suppliers',
    label: 'Supplier Scorecard',
    breadcrumb: 'Supplier Scorecard & Directory',
    icon: ShieldCheck,
  },
  {
    id: 'inventory',
    label: 'Inventory Tracker',
    breadcrumb: 'Inventory & Shortage Tracker',
    icon: Boxes,
  },
  {
    id: 'ledger',
    label: 'PO Reconciliation',
    breadcrumb: 'PO Reconciliation & Discrepancy Ledger',
    icon: FileSpreadsheet,
  },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('control-center');
  const [filters, setFilters] = useState<GlobalFilters>(DEFAULT_FILTERS);
  const [isDark, setIsDark] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [selectedPOId, setSelectedPOId] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const reconciled = useMemo(() => runReconciliationEngine(filters), [filters]);
  const fullDataset = useMemo(() => runReconciliationEngine(DEFAULT_FILTERS), []);

  const selectedSupplier = useMemo(() => {
    if (!selectedSupplierId) return null;
    return (
      reconciled.supplierScorecards.find((s) => s.supplier.id === selectedSupplierId) ??
      fullDataset.supplierScorecards.find((s) => s.supplier.id === selectedSupplierId) ??
      null
    );
  }, [selectedSupplierId, reconciled.supplierScorecards, fullDataset.supplierScorecards]);

  const selectedMaterial = useMemo(() => {
    if (!selectedMaterialId) return null;
    return (
      reconciled.reconciledInventory.find((m) => m.item.id === selectedMaterialId) ??
      fullDataset.reconciledInventory.find((m) => m.item.id === selectedMaterialId) ??
      null
    );
  }, [selectedMaterialId, reconciled.reconciledInventory, fullDataset.reconciledInventory]);

  const selectedPO = useMemo(() => {
    if (!selectedPOId) return null;
    return (
      reconciled.ledgerRows.find((r) => r.po.id === selectedPOId) ??
      fullDataset.ledgerRows.find((r) => r.po.id === selectedPOId) ??
      null
    );
  }, [selectedPOId, reconciled.ledgerRows, fullDataset.ledgerRows]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab)!;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-[#090d16] dark:text-slate-100 relative overflow-x-hidden transition-colors duration-200">
      {/* Subtle Ambient Backdrop Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(99,102,241,0.08),transparent_50%),radial-gradient(ellipse_at_bottom_left,rgba(16,185,129,0.05),transparent_50%)]"
      />

      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          onClick={() => setMobileNavOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/40 dark:bg-[#050810]/70 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Left Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-58 bg-white/90 dark:bg-[#0c1220]/90 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800/60 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-12 px-4 border-b border-slate-200 dark:border-slate-800/60 flex items-center justify-between shrink-0">
          <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0">
            Meridian Ops
          </span>
          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
            className="p-1 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Primary Navigation" className="flex-1 px-2.5 py-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-indigo-500/10 dark:bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 border border-indigo-500/25 dark:border-indigo-500/30'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.id === 'control-center' && reconciled.smartAlerts.length > 0 && (
                  <span className="font-mono text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-rose-500/10 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400">
                    {reconciled.smartAlerts.length}
                  </span>
                )}
                {item.id === 'inventory' && reconciled.kpiSummary.criticalShortagesCount > 0 && (
                  <span className="font-mono text-[10px] font-semibold tabular-nums px-1.5 py-0.5 rounded bg-amber-500/10 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400">
                    {reconciled.kpiSummary.criticalShortagesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 dark:border-slate-800/60 space-y-2.5 shrink-0">
          {/* Light / Dark Mode Switch */}
          <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-[#131c2e] rounded-lg border border-slate-200 dark:border-slate-800/80">
            <button
              type="button"
              onClick={() => setIsDark(false)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                !isDark
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Sun className="w-3.5 h-3.5 text-amber-500" aria-hidden="true" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setIsDark(true)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                isDark
                  ? 'bg-indigo-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Moon className="w-3.5 h-3.5" aria-hidden="true" />
              Dark
            </button>
          </div>

          <div className="px-1 text-[11px] text-slate-500 dark:text-slate-500 flex items-center justify-between font-mono tabular-nums">
            <span>{reconciled.supplierScorecards.length} Suppliers</span>
            <span aria-hidden="true">·</span>
            <span>{reconciled.reconciledInventory.length} SKUs</span>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Compact Top Header */}
        <header className="h-12 bg-white/80 dark:bg-[#0d1322]/80 backdrop-blur-md border-b border-slate-200 dark:border-slate-800/60 px-4 sm:px-5 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="p-1.5 -ml-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 lg:hidden cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2 text-xs min-w-0 truncate">
              <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
                Supply Intelligence
              </span>
              <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <h1 className="font-semibold tracking-tight text-slate-900 dark:text-white truncate text-sm">
                {activeNav.breadcrumb}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#131c2e] text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={() => exportReconciledAlertsCSV(reconciled.ledgerRows)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 dark:bg-indigo-500 hover:bg-indigo-700 dark:hover:bg-indigo-600 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          </div>
        </header>

        {/* Compact Global Filters Bar */}
        <GlobalFiltersBar
          filters={filters}
          onChange={setFilters}
          onReset={() => setFilters(DEFAULT_FILTERS)}
        />

        {/* Active Tab Viewport */}
        <main className="flex-1 p-4 sm:p-5 max-w-[1440px] w-full mx-auto">
          {activeTab === 'control-center' && (
            <ControlCenterTab
              kpiSummary={reconciled.kpiSummary}
              supplierScorecards={reconciled.supplierScorecards}
              reconciledInventory={reconciled.reconciledInventory}
              ledgerRows={reconciled.ledgerRows}
              smartAlerts={reconciled.smartAlerts}
              isDark={isDark}
              onSelectSupplier={setSelectedSupplierId}
              onSelectMaterial={setSelectedMaterialId}
              onSelectPO={setSelectedPOId}
            />
          )}

          {activeTab === 'suppliers' && (
            <SupplierScorecardTab
              scorecards={reconciled.supplierScorecards}
              onSelectSupplier={setSelectedSupplierId}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryTrackerTab
              items={reconciled.reconciledInventory}
              onSelectMaterial={setSelectedMaterialId}
            />
          )}

          {activeTab === 'ledger' && (
            <LedgerTab rows={reconciled.ledgerRows} onSelectPO={setSelectedPOId} />
          )}
        </main>
      </div>

      {/* Interactive Glass Drilldowns */}
      <SupplierDrawer
        scorecard={selectedSupplier}
        isDark={isDark}
        onClose={() => setSelectedSupplierId(null)}
        onSelectPO={setSelectedPOId}
      />

      <MaterialDetailModal
        material={selectedMaterial}
        isDark={isDark}
        onClose={() => setSelectedMaterialId(null)}
      />

      <PoDetailModal ledgerRow={selectedPO} onClose={() => setSelectedPOId(null)} />
    </div>
  );
}
