export type MaterialCategory = 'Raw Materials' | 'Electronics' | 'Packaging';
export type SupplierTier = 'Tier 1' | 'Tier 2';
export type UnitOfMeasure = 'kg' | 'pcs' | 'liters';
export type POStatus = 'OPEN' | 'PARTIALLY_DELIVERED' | 'COMPLETED' | 'CANCELLED';
export type DefectReason =
  | 'Dimension Out of Spec'
  | 'Surface Scratch'
  | 'Material Impurity'
  | 'Late Thermal Damage'
  | 'None';

export type SupplierGrade = 'A' | 'B' | 'C' | 'F';
export type StockStatus = 'Optimal' | 'Reorder Suggested' | 'CRITICAL SHORTAGE';
export type MatchingStatus =
  | 'Fully Reconciled'
  | 'Partial Delivery'
  | 'Quantity Mismatch'
  | 'Quality Defect';

export type DateRangePreset = '30D' | '90D' | 'YTD' | 'ALL';
export type RiskLevelFilter = 'ALL' | 'HIGH_RISK' | 'CRITICAL_SHORTAGES';
export type ActiveTab = 'control-center' | 'suppliers' | 'inventory' | 'ledger';

export interface Supplier {
  id: string;
  name: string;
  code: string;
  category: MaterialCategory;
  tier: SupplierTier;
  contactEmail: string;
  country: string;
}

export interface MaterialItem {
  id: string;
  sku: string;
  name: string;
  category: MaterialCategory;
  unitOfMeasure: UnitOfMeasure;
  currentStock: number;
  safetyStock: number;
  reorderPoint: number;
  unitCost: number;
  dailyBurnRate: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  itemId: string;
  quantityOrdered: number;
  unitPrice: number;
  totalAmount: number;
  orderDate: string; // YYYY-MM-DD
  promisedDeliveryDate: string; // YYYY-MM-DD
  status: POStatus;
}

export interface GoodsReceivedNote {
  id: string;
  poId: string;
  itemId: string;
  receivedDate: string; // YYYY-MM-DD
  quantityReceived: number;
  deliveryNoteNo: string;
}

export interface InspectionLog {
  id: string;
  receiptId: string;
  inspectionDate: string; // YYYY-MM-DD
  quantityInspected: number;
  quantityPassed: number;
  quantityRejected: number;
  defectReason: DefectReason;
}

export interface DailyRequirement {
  date: string; // YYYY-MM-DD
  requiredQty: number;
}

export interface ProductionDemand {
  itemId: string;
  dailyRequirements: DailyRequirement[];
}

export interface GlobalFilters {
  dateRange: DateRangePreset;
  selectedSupplierIds: string[];
  category: MaterialCategory | 'ALL';
  riskLevel: RiskLevelFilter;
}

export interface SupplierDeliveryEvent {
  receiptId: string;
  poNumber: string;
  orderDate: string;
  promisedDate: string;
  receivedDate: string;
  leadTimeDays: number;
  delayDays: number; // >0 means late
  isOnTime: boolean;
  quantityReceived: number;
  quantityRejected: number;
  defectReason: DefectReason;
}

export interface SupplierScorecard {
  supplier: Supplier;
  totalPOs: number;
  openPOsCount: number;
  openPOValue: number;
  totalReceipts: number;
  lateShipmentsCount: number;
  otdPercent: number;
  avgLeadTimeDays: number;
  leadTimeScore: number;
  totalInspected: number;
  totalRejected: number;
  rejectionRatePercent: number;
  compositeScore: number;
  grade: SupplierGrade;
  isHighRisk: boolean;
  deliveryHistory: SupplierDeliveryEvent[];
  defectBreakdown: Array<{ reason: string; quantity: number }>;
  activePOs: PurchaseOrder[];
}

export interface ReconciledInventoryItem {
  item: MaterialItem;
  onOrderQty: number;
  daysOfSupply: number;
  isShortageRisk: boolean;
  stockStatus: StockStatus;
  projected30DayDemand: number;
  stockHealthPercent: number;
  openPOs: Array<{
    poNumber: string;
    supplierName: string;
    remainingQty: number;
    promisedDeliveryDate: string;
    status: POStatus;
  }>;
  demandForecast: DailyRequirement[];
}

export interface ReconciledLedgerRow {
  po: PurchaseOrder;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  supplierCode: string;
  materialId: string;
  materialSku: string;
  materialName: string;
  category: MaterialCategory;
  unitOfMeasure: UnitOfMeasure;
  orderedQty: number;
  receivedQty: number;
  inspectedQty: number;
  passedQty: number;
  rejectedQty: number;
  netDiscrepancy: number;
  discrepancyPercent: number;
  matchingStatus: MatchingStatus;
  alertReason: string;
  receipts: Array<{
    grn: GoodsReceivedNote;
    inspection?: InspectionLog;
    isLate: boolean;
    delayDays: number;
  }>;
}

export type AlertSeverity = 'CRITICAL' | 'WARNING';
export type AlertCategory = 'REPEATED_DELAY' | 'MATERIAL_SHORTAGE' | 'PO_DISCREPANCY';

export interface SmartAlert {
  id: string;
  category: AlertCategory;
  severity: AlertSeverity;
  title: string;
  description: string;
  metricLabel: string;
  entityType: 'supplier' | 'material' | 'po';
  entityId: string;
  timestamp: string;
}

export interface KpiSummary {
  totalOpenPOValue: number;
  openPOValueTrendPct: number;
  avgOtdPercent: number;
  otdBenchmarkDelta: number;
  highRiskSuppliersCount: number;
  totalActiveSuppliers: number;
  criticalShortagesCount: number;
  totalMaterialsCount: number;
}
