import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { MatchingStatus, StockStatus, SupplierGrade } from '../types/supplyChain';

export function GradeBadge({ grade }: { grade: SupplierGrade }) {
  const styles: Record<SupplierGrade, string> = {
    A: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/30',
    B: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    C: 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30',
    F: 'bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono font-semibold rounded border whitespace-nowrap shrink-0 tabular-nums ${styles[grade]}`}
    >
      {grade === 'A' || grade === 'B' ? (
        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
      ) : (
        <ShieldAlert className="w-3 h-3" aria-hidden="true" />
      )}
      {grade}
    </span>
  );
}

export function StockStatusTag({ status }: { status: StockStatus }) {
  if (status === 'Optimal') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        Optimal
      </span>
    );
  }
  if (status === 'Reorder Suggested') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        Reorder
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 whitespace-nowrap shrink-0">
      <AlertOctagon className="w-3 h-3" aria-hidden="true" />
      Shortage
    </span>
  );
}

export function MatchingStatusTag({ status }: { status: MatchingStatus }) {
  if (status === 'Fully Reconciled') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-500/25 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
        Fully Reconciled
      </span>
    );
  }
  if (status === 'Partial Delivery') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30 whitespace-nowrap shrink-0">
        <Clock className="w-3 h-3" aria-hidden="true" />
        Partial Delivery
      </span>
    );
  }
  if (status === 'Quantity Mismatch') {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/25 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
        Qty Mismatch
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-medium rounded border bg-rose-500/10 text-rose-700 dark:text-rose-400 border-rose-500/30 whitespace-nowrap shrink-0">
      <AlertOctagon className="w-3 h-3" aria-hidden="true" />
      Quality Defect
    </span>
  );
}
