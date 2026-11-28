import {
  ANCHOR_DATE,
  GOODS_RECEIVED_NOTES,
  INSPECTION_LOGS,
  MATERIALS,
  PRODUCTION_DEMAND,
  PURCHASE_ORDERS,
  SUPPLIERS,
} from '../data/mockData';
import {
  DateRangePreset,
  GlobalFilters,
  GoodsReceivedNote,
  InspectionLog,
  KpiSummary,
  MatchingStatus,
  MaterialItem,
  PurchaseOrder,
  ReconciledInventoryItem,
  ReconciledLedgerRow,
  SmartAlert,
  StockStatus,
  Supplier,
  SupplierDeliveryEvent,
  SupplierGrade,
  SupplierScorecard,
} from '../types/supplyChain';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export function daysBetween(startIso: string, endIso: string): number {
  const start = Date.parse(`${startIso}T00:00:00Z`);
  const end = Date.parse(`${endIso}T00:00:00Z`);
  return Math.round((end - start) / MS_PER_DAY);
}

export function getDateThreshold(preset: DateRangePreset, anchorIso: string = ANCHOR_DATE): string | null {
  if (preset === 'ALL') return null;
  const anchor = new Date(`${anchorIso}T00:00:00Z`);
  if (preset === '30D') {
    anchor.setUTCDate(anchor.getUTCDate() - 30);
    return anchor.toISOString().slice(0, 10);
  }
  if (preset === '90D') {
    anchor.setUTCDate(anchor.getUTCDate() - 90);
    return anchor.toISOString().slice(0, 10);
  }
  // YTD
  return `${anchor.getUTCFullYear()}-01-01`;
}

export function getSupplierGrade(score: number): SupplierGrade {
  if (score >= 85) return 'A';
  if (score >= 70) return 'B';
  if (score >= 55) return 'C';
  return 'F';
}

export function calculateLeadTimeScore(avgLeadTimeDays: number): number {
  if (avgLeadTimeDays <= 0) return 100;
  // Target benchmark <= 10 days = 100 pts; degrades linearly down to 0 at 35+ days
  const penalty = Math.max(0, avgLeadTimeDays - 10) * (100 / 25);
  return Math.max(0, Math.min(100, Number((100 - penalty).toFixed(1))));
}

export interface ReconciledDataset {
  filteredPOs: PurchaseOrder[];
  supplierScorecards: SupplierScorecard[];
  reconciledInventory: ReconciledInventoryItem[];
  ledgerRows: ReconciledLedgerRow[];
  smartAlerts: SmartAlert[];
  kpiSummary: KpiSummary;
}

export function runReconciliationEngine(filters: GlobalFilters): ReconciledDataset {
  const dateThreshold = getDateThreshold(filters.dateRange);
  const supplierMap = new Map<string, Supplier>(SUPPLIERS.map((s) => [s.id, s]));
  const materialMap = new Map<string, MaterialItem>(MATERIALS.map((m) => [m.id, m]));
  const demandMap = new Map(PRODUCTION_DEMAND.map((d) => [d.itemId, d.dailyRequirements]));
  const inspectionByReceipt = new Map<string, InspectionLog>(
    INSPECTION_LOGS.map((ins) => [ins.receiptId, ins])
  );

  const receiptsByPO = new Map<string, GoodsReceivedNote[]>();
  for (const grn of GOODS_RECEIVED_NOTES) {
    const existing = receiptsByPO.get(grn.poId) ?? [];
    existing.push(grn);
    receiptsByPO.set(grn.poId, existing);
  }

  // Filter POs by Date Range, Supplier Multi-Select, and Material Category
  const baseFilteredPOs = PURCHASE_ORDERS.filter((po) => {
    if (dateThreshold && po.orderDate < dateThreshold) return false;
    if (filters.selectedSupplierIds.length > 0 && !filters.selectedSupplierIds.includes(po.supplierId)) {
      return false;
    }
    const item = materialMap.get(po.itemId);
    if (filters.category !== 'ALL' && item?.category !== filters.category) return false;
    return true;
  });

  // Build initial supplier scorecards across filtered POs (respecting supplier & category filters)
  const eligibleSuppliers = SUPPLIERS.filter((sup) => {
    if (filters.selectedSupplierIds.length > 0 && !filters.selectedSupplierIds.includes(sup.id)) {
      return false;
    }
    if (filters.category !== 'ALL' && sup.category !== filters.category) {
      return false;
    }
    return true;
  });

  const allScorecards: SupplierScorecard[] = eligibleSuppliers.map((supplier) => {
    const supPOs = baseFilteredPOs.filter((po) => po.supplierId === supplier.id);
    const poById = new Map(supPOs.map((po) => [po.id, po]));

    const deliveryHistory: SupplierDeliveryEvent[] = [];
    let onTimeCount = 0;
    let totalLeadDays = 0;
    let totalInspected = 0;
    let totalRejected = 0;
    const defectTotals = new Map<string, number>();

    for (const po of supPOs) {
      const grns = receiptsByPO.get(po.id) ?? [];
      for (const grn of grns) {
        const ins = inspectionByReceipt.get(grn.id);
        const leadTimeDays = Math.max(1, daysBetween(po.orderDate, grn.receivedDate));
        const delayDays = daysBetween(po.promisedDeliveryDate, grn.receivedDate);
        const isOnTime = grn.receivedDate <= po.promisedDeliveryDate;

        if (isOnTime) onTimeCount += 1;
        totalLeadDays += leadTimeDays;

        const qtyRejected = ins?.quantityRejected ?? 0;
        const qtyInspected = ins?.quantityInspected ?? 0;
        totalInspected += qtyInspected;
        totalRejected += qtyRejected;

        if (ins && ins.quantityRejected > 0 && ins.defectReason !== 'None') {
          defectTotals.set(
            ins.defectReason,
            (defectTotals.get(ins.defectReason) ?? 0) + ins.quantityRejected
          );
        }

        deliveryHistory.push({
          receiptId: grn.id,
          poNumber: po.poNumber,
          orderDate: po.orderDate,
          promisedDate: po.promisedDeliveryDate,
          receivedDate: grn.receivedDate,
          leadTimeDays,
          delayDays,
          isOnTime,
          quantityReceived: grn.quantityReceived,
          quantityRejected: qtyRejected,
          defectReason: ins?.defectReason ?? 'None',
        });
      }
    }

    deliveryHistory.sort((a, b) => a.receivedDate.localeCompare(b.receivedDate));

    const totalReceipts = deliveryHistory.length;
    const lateShipmentsCount = totalReceipts - onTimeCount;
    const otdPercent = totalReceipts > 0 ? (onTimeCount / totalReceipts) * 100 : 100;
    const avgLeadTimeDays = totalReceipts > 0 ? totalLeadDays / totalReceipts : 10;
    const rejectionRatePercent = totalInspected > 0 ? (totalRejected / totalInspected) * 100 : 0;
    const leadTimeScore = calculateLeadTimeScore(avgLeadTimeDays);

    const compositeScore =
      totalReceipts > 0
        ? otdPercent * 0.45 + (100 - rejectionRatePercent) * 0.35 + leadTimeScore * 0.2
        : 85;
    const roundedScore = Number(compositeScore.toFixed(1));
    const grade = getSupplierGrade(roundedScore);
    const isHighRisk = grade === 'C' || grade === 'F';

    const activePOs = supPOs.filter((po) => po.status === 'OPEN' || po.status === 'PARTIALLY_DELIVERED');
    const openPOValue = activePOs.reduce((sum, po) => sum + po.totalAmount, 0);

    const defectBreakdown = Array.from(defectTotals.entries()).map(([reason, quantity]) => ({
      reason,
      quantity,
    }));

    return {
      supplier,
      totalPOs: supPOs.length,
      openPOsCount: activePOs.length,
      openPOValue,
      totalReceipts,
      lateShipmentsCount,
      otdPercent: Number(otdPercent.toFixed(1)),
      avgLeadTimeDays: Number(avgLeadTimeDays.toFixed(1)),
      leadTimeScore,
      totalInspected,
      totalRejected,
      rejectionRatePercent: Number(rejectionRatePercent.toFixed(1)),
      compositeScore: roundedScore,
      grade,
      isHighRisk,
      deliveryHistory,
      defectBreakdown,
      activePOs,
    };
  });

  // Build Reconciled Inventory across filtered materials
  const baseMaterials = MATERIALS.filter((item) => {
    if (filters.category !== 'ALL' && item.category !== filters.category) return false;
    if (filters.selectedSupplierIds.length > 0) {
      // Include materials that have at least one PO from the selected suppliers
      const hasSupplierPO = PURCHASE_ORDERS.some(
        (po) => po.itemId === item.id && filters.selectedSupplierIds.includes(po.supplierId)
      );
      if (!hasSupplierPO) return false;
    }
    return true;
  });

  const allInventory: ReconciledInventoryItem[] = baseMaterials.map((item) => {
    const itemOpenPOs = PURCHASE_ORDERS.filter(
      (po) => po.itemId === item.id && (po.status === 'OPEN' || po.status === 'PARTIALLY_DELIVERED')
    );

    const openPOs = itemOpenPOs.map((po) => {
      const received = (receiptsByPO.get(po.id) ?? []).reduce((s, r) => s + r.quantityReceived, 0);
      const remainingQty = Math.max(0, po.quantityOrdered - received);
      return {
        poNumber: po.poNumber,
        supplierName: supplierMap.get(po.supplierId)?.name ?? 'Unknown Supplier',
        remainingQty,
        promisedDeliveryDate: po.promisedDeliveryDate,
        status: po.status,
      };
    });

    const onOrderQty = openPOs.reduce((sum, po) => sum + po.remainingQty, 0);
    const daysOfSupply = item.dailyBurnRate > 0 ? item.currentStock / item.dailyBurnRate : 999;
    const isShortageRisk = daysOfSupply < 7 || item.currentStock < item.safetyStock;

    let stockStatus: StockStatus = 'Optimal';
    if (isShortageRisk) {
      stockStatus = 'CRITICAL SHORTAGE';
    } else if (item.currentStock <= item.reorderPoint) {
      stockStatus = 'Reorder Suggested';
    }

    const demandForecast = demandMap.get(item.id) ?? [];
    const projected30DayDemand = demandForecast.reduce((sum, d) => sum + d.requiredQty, 0);
    const stockHealthPercent = Math.min(
      100,
      Math.round((item.currentStock / Math.max(1, item.reorderPoint * 1.4)) * 100)
    );

    return {
      item,
      onOrderQty,
      daysOfSupply: Number(daysOfSupply.toFixed(1)),
      isShortageRisk,
      stockStatus,
      projected30DayDemand,
      stockHealthPercent,
      openPOs,
      demandForecast,
    };
  });

  // Build PO vs Receipt Ledger rows
  const allLedgerRows: ReconciledLedgerRow[] = baseFilteredPOs.map((po) => {
    const supplier = supplierMap.get(po.supplierId)!;
    const material = materialMap.get(po.itemId)!;
    const grns = receiptsByPO.get(po.id) ?? [];

    const receipts = grns.map((grn) => {
      const inspection = inspectionByReceipt.get(grn.id);
      const delayDays = daysBetween(po.promisedDeliveryDate, grn.receivedDate);
      return {
        grn,
        inspection,
        isLate: grn.receivedDate > po.promisedDeliveryDate,
        delayDays,
      };
    });

    const receivedQty = grns.reduce((sum, r) => sum + r.quantityReceived, 0);
    const inspectedQty = receipts.reduce((sum, r) => sum + (r.inspection?.quantityInspected ?? 0), 0);
    const passedQty = receipts.reduce((sum, r) => sum + (r.inspection?.quantityPassed ?? 0), 0);
    const rejectedQty = receipts.reduce((sum, r) => sum + (r.inspection?.quantityRejected ?? 0), 0);

    // PO Net Reconciliation Variance = quantityOrdered - SUM(quantityPassed)
    const netDiscrepancy = po.quantityOrdered - passedQty;
    const mismatchRatio =
      po.quantityOrdered > 0 ? Math.abs(po.quantityOrdered - receivedQty) / po.quantityOrdered : 0;
    const discrepancyPercent = Number((mismatchRatio * 100).toFixed(1));
    const rejectionPct = inspectedQty > 0 ? (rejectedQty / inspectedQty) * 100 : 0;

    let matchingStatus: MatchingStatus = 'Fully Reconciled';
    const reasons: string[] = [];

    if (po.status === 'OPEN' && receivedQty === 0) {
      matchingStatus = 'Partial Delivery';
      reasons.push('Awaiting initial shipment against open PO');
    } else if (po.status === 'PARTIALLY_DELIVERED') {
      matchingStatus = 'Partial Delivery';
      reasons.push(
        `Partial delivery: ${receivedQty.toLocaleString()} of ${po.quantityOrdered.toLocaleString()} ${material.unitOfMeasure} received`
      );
      if (rejectedQty > 0) {
        reasons.push(`${rejectedQty.toLocaleString()} ${material.unitOfMeasure} rejected in QA`);
      }
    } else if (mismatchRatio > 0.05) {
      matchingStatus = 'Quantity Mismatch';
      reasons.push(
        `Received vs Ordered variance of ${discrepancyPercent}% (${receivedQty.toLocaleString()} vs ${po.quantityOrdered.toLocaleString()})`
      );
      if (rejectedQty > 0) {
        reasons.push(`${rejectedQty.toLocaleString()} units rejected`);
      }
    } else if (rejectionPct >= 3 || rejectedQty > 0) {
      matchingStatus = 'Quality Defect';
      const primaryDefect =
        receipts.find((r) => r.inspection && r.inspection.defectReason !== 'None')?.inspection
          ?.defectReason ?? 'Quality variance';
      reasons.push(
        `${rejectedQty.toLocaleString()} ${material.unitOfMeasure} rejected (${rejectionPct.toFixed(1)}% · ${primaryDefect})`
      );
    } else {
      matchingStatus = 'Fully Reconciled';
      reasons.push('100% quantity and QA pass reconciliation');
    }

    const lateCount = receipts.filter((r) => r.isLate).length;
    if (lateCount > 0) {
      const maxDelay = Math.max(...receipts.map((r) => r.delayDays));
      reasons.push(`Delivered up to ${maxDelay}d past promised date`);
    }

    return {
      po,
      poNumber: po.poNumber,
      supplierId: supplier.id,
      supplierName: supplier.name,
      supplierCode: supplier.code,
      materialId: material.id,
      materialSku: material.sku,
      materialName: material.name,
      category: material.category,
      unitOfMeasure: material.unitOfMeasure,
      orderedQty: po.quantityOrdered,
      receivedQty,
      inspectedQty,
      passedQty,
      rejectedQty,
      netDiscrepancy,
      discrepancyPercent,
      matchingStatus,
      alertReason: reasons.join(' | '),
      receipts,
    };
  });

  // Apply Risk Level Toggle across views
  const highRiskSupplierIds = new Set(
    allScorecards.filter((s) => s.isHighRisk).map((s) => s.supplier.id)
  );
  const criticalMaterialIds = new Set(
    allInventory.filter((inv) => inv.isShortageRisk).map((inv) => inv.item.id)
  );

  const supplierScorecards =
    filters.riskLevel === 'HIGH_RISK'
      ? allScorecards.filter((s) => s.isHighRisk)
      : filters.riskLevel === 'CRITICAL_SHORTAGES'
        ? allScorecards.filter((s) =>
            baseFilteredPOs.some(
              (po) => po.supplierId === s.supplier.id && criticalMaterialIds.has(po.itemId)
            )
          )
        : allScorecards;

  const reconciledInventory =
    filters.riskLevel === 'CRITICAL_SHORTAGES'
      ? allInventory.filter((inv) => inv.isShortageRisk)
      : filters.riskLevel === 'HIGH_RISK'
        ? allInventory.filter((inv) =>
            baseFilteredPOs.some(
              (po) => po.itemId === inv.item.id && highRiskSupplierIds.has(po.supplierId)
            )
          )
        : allInventory;

  const ledgerRows =
    filters.riskLevel === 'HIGH_RISK'
      ? allLedgerRows.filter((row) => highRiskSupplierIds.has(row.supplierId))
      : filters.riskLevel === 'CRITICAL_SHORTAGES'
        ? allLedgerRows.filter((row) => criticalMaterialIds.has(row.materialId))
        : allLedgerRows;

  const filteredPOs =
    filters.riskLevel === 'HIGH_RISK'
      ? baseFilteredPOs.filter((po) => highRiskSupplierIds.has(po.supplierId))
      : filters.riskLevel === 'CRITICAL_SHORTAGES'
        ? baseFilteredPOs.filter((po) => criticalMaterialIds.has(po.itemId))
        : baseFilteredPOs;

  // Smart Alert Feed
  const smartAlerts: SmartAlert[] = [];

  // 1. Repeated Delays (> 2 late shipments from same supplier)
  for (const sc of supplierScorecards) {
    if (sc.lateShipmentsCount > 2) {
      const latestLate = [...sc.deliveryHistory].reverse().find((d) => !d.isOnTime);
      smartAlerts.push({
        id: `alert-delay-${sc.supplier.id}`,
        category: 'REPEATED_DELAY',
        severity: sc.grade === 'F' ? 'CRITICAL' : 'WARNING',
        title: `Repeated Delivery Delays: ${sc.supplier.name}`,
        description: `${sc.lateShipmentsCount} late shipments recorded (${sc.otdPercent}% OTD). Grade ${sc.grade} SLA breach risk.`,
        metricLabel: `${sc.lateShipmentsCount} late GRNs`,
        entityType: 'supplier',
        entityId: sc.supplier.id,
        timestamp: latestLate?.receivedDate ?? ANCHOR_DATE,
      });
    }
  }

  // 2. Material Shortage Alerts (< 5 days stock cover remaining)
  for (const inv of reconciledInventory) {
    if (inv.daysOfSupply < 5) {
      smartAlerts.push({
        id: `alert-shortage-${inv.item.id}`,
        category: 'MATERIAL_SHORTAGE',
        severity: 'CRITICAL',
        title: `Imminent Stockout: ${inv.item.sku} · ${inv.item.name}`,
        description: `Only ${inv.daysOfSupply} days of cover remaining (${inv.item.currentStock.toLocaleString()} ${inv.item.unitOfMeasure} vs ${inv.item.safetyStock.toLocaleString()} safety stock).`,
        metricLabel: `${inv.daysOfSupply}d cover`,
        entityType: 'material',
        entityId: inv.item.id,
        timestamp: ANCHOR_DATE,
      });
    }
  }

  // 3. PO Quantity Discrepancies (Received vs Ordered mismatch > 5% on delivered/completed POs)
  for (const row of ledgerRows) {
    if (
      row.receivedQty > 0 &&
      row.po.status !== 'PARTIALLY_DELIVERED' &&
      row.discrepancyPercent > 5
    ) {
      smartAlerts.push({
        id: `alert-po-${row.po.id}`,
        category: 'PO_DISCREPANCY',
        severity: row.discrepancyPercent > 10 ? 'CRITICAL' : 'WARNING',
        title: `PO Quantity Variance: ${row.poNumber} (${row.materialSku})`,
        description: `Received ${row.receivedQty.toLocaleString()} vs Ordered ${row.orderedQty.toLocaleString()} ${row.unitOfMeasure} (${row.discrepancyPercent}% shortfall from ${row.supplierName}).`,
        metricLabel: `-${row.discrepancyPercent}% qty`,
        entityType: 'po',
        entityId: row.po.id,
        timestamp: row.receipts[row.receipts.length - 1]?.grn.receivedDate ?? row.po.orderDate,
      });
    }
  }

  // Sort critical first, then by date descending
  smartAlerts.sort((a, b) => {
    if (a.severity !== b.severity) return a.severity === 'CRITICAL' ? -1 : 1;
    return b.timestamp.localeCompare(a.timestamp);
  });

  // KPI Summary
  const openPOs = filteredPOs.filter(
    (po) => po.status === 'OPEN' || po.status === 'PARTIALLY_DELIVERED'
  );
  const totalOpenPOValue = openPOs.reduce((sum, po) => sum + po.totalAmount, 0);

  const allDeliveryEvents = supplierScorecards.flatMap((s) => s.deliveryHistory);
  const totalOnTimeEvents = allDeliveryEvents.filter((d) => d.isOnTime).length;
  const avgOtdPercent =
    allDeliveryEvents.length > 0
      ? Number(((totalOnTimeEvents / allDeliveryEvents.length) * 100).toFixed(1))
      : 100;

  const highRiskSuppliersCount = supplierScorecards.filter((s) => s.isHighRisk).length;
  const criticalShortagesCount = reconciledInventory.filter((inv) => inv.isShortageRisk).length;

  const kpiSummary: KpiSummary = {
    totalOpenPOValue,
    openPOValueTrendPct: filters.dateRange === '30D' ? 6.4 : filters.dateRange === '90D' ? 4.2 : 2.8,
    avgOtdPercent,
    otdBenchmarkDelta: Number((avgOtdPercent - 95).toFixed(1)),
    highRiskSuppliersCount,
    totalActiveSuppliers: supplierScorecards.length,
    criticalShortagesCount,
    totalMaterialsCount: reconciledInventory.length,
  };

  return {
    filteredPOs,
    supplierScorecards,
    reconciledInventory,
    ledgerRows,
    smartAlerts,
    kpiSummary,
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReconciledAlertsCSV(rows: ReconciledLedgerRow[]): void {
  const headers = [
    'PO Number',
    'Order Date',
    'Promised Delivery',
    'PO Status',
    'Supplier Code',
    'Supplier Name',
    'Material SKU',
    'Material Name',
    'Category',
    'UoM',
    'Ordered Qty',
    'Received Qty',
    'Inspected Qty',
    'Passed Qty',
    'Rejected Qty',
    'Net Discrepancy',
    'Variance (%)',
    'Matching Status',
    'Alert & Reconciliation Reason',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) =>
      [
        r.poNumber,
        r.po.orderDate,
        r.po.promisedDeliveryDate,
        r.po.status,
        r.supplierCode,
        r.supplierName,
        r.materialSku,
        r.materialName,
        r.category,
        r.unitOfMeasure,
        r.orderedQty,
        r.receivedQty,
        r.inspectedQty,
        r.passedQty,
        r.rejectedQty,
        r.netDiscrepancy,
        r.discrepancyPercent,
        r.matchingStatus,
        r.alertReason,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meridian-ops-reconciled-alerts-${ANCHOR_DATE}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportSmartAlertsCSV(alerts: SmartAlert[]): void {
  const headers = [
    'Alert ID',
    'Severity',
    'Category',
    'Title',
    'Metric',
    'Description',
    'Entity Type',
    'Entity ID',
    'Date',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...alerts.map((a) =>
      [
        a.id,
        a.severity,
        a.category,
        a.title,
        a.metricLabel,
        a.description,
        a.entityType,
        a.entityId,
        a.timestamp,
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `meridian-ops-risk-alerts-${ANCHOR_DATE}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
