export type UserRole =
  | 'Supply Chain VP'
  | 'MM Procurement Buyer'
  | 'Warehouse & IM Lead'
  | 'SD Logistics Coordinator'
  | 'QM Compliance Inspector';

export type MaterialType = 'RAW' | 'SEMI' | 'FIN' | 'PKG';
export type UoM = 'EA' | 'KG' | 'MT' | 'L' | 'PAL';
export type PriceControl = 'V' | 'S';
export type MrpType = 'PD' | 'VB' | 'ND';

export interface CompanyCode {
  id: string;
  name: string;
  currency: string;
  country: string;
}

export interface Plant {
  id: string;
  name: string;
  city: string;
  country: string;
  companyCode: string;
}

export interface StorageLocation {
  id: string;
  plantId: string;
  name: string;
  type: 'Raw' | 'Finished' | 'Quality' | 'Cold/Hazmat';
}

export interface ShippingPoint {
  id: string;
  name: string;
  plantId: string;
  loadingTimeHrs: number;
}

export interface TransportLane {
  id: string;
  originPlant: string;
  destination: string;
  carrier: string;
  distanceKm: number;
  transitDays: number;
  baseRatePerTon: number;
}

export interface MaterialMaster {
  id: string;
  description: string;
  type: MaterialType;
  uom: UoM;
  valuationClass: string;
  priceControl: PriceControl;
  standardPrice: number; // INR
  mrpType: MrpType;
  safetyStock: number;
  reorderPoint: number;
  plants: string[];
  weightKgPerUnit: number;
}

export interface StockBalance {
  id: string; // `${materialId}-${plantId}-${slocId}`
  materialId: string;
  plantId: string;
  slocId: string;
  unrestricted: number;
  qualityInspection: number;
  blocked: number;
  inTransit: number;
}

export interface StorageBin {
  id: string; // e.g., A-01-01
  plantId: string;
  slocId: string;
  warehouseNo: string;
  storageType: string;
  maxCapacity: number;
  status: 'Active' | 'Full' | 'Blocked' | 'Dock Staging';
}

export interface BinQuant {
  id: string;
  binId: string;
  plantId: string;
  materialId: string;
  batch: string;
  qty: number;
  uom: UoM;
  stockCategory: 'Unrestricted' | 'Quality Inspection' | 'Blocked';
}

export interface TransferOrder {
  id: string; // TO-xxxx
  plantId: string;
  materialId: string;
  qty: number;
  uom: UoM;
  sourceBin: string;
  destBin: string;
  type: 'Putaway' | 'Picking' | 'Bin-to-Bin';
  status: 'Open' | 'Confirmed';
  createdAt: string;
}

export interface VendorMaster {
  id: string;
  name: string;
  city: string;
  country: string;
  gstin: string;
  complianceStatus: 'Verified' | 'Pending Audit' | 'On Hold';
  paymentTerms: string;
  incoterms: 'EXW' | 'FOB' | 'CIF' | 'DDP';
  plannedDeliveryDays: number;
  rating: number; // 1 - 5
}

export interface CustomerMaster {
  id: string;
  name: string;
  city: string;
  country: string;
  shippingPoint: string;
  creditLimit: number;
  creditUsed: number;
  route: string;
  deliveryPriority: '01 High' | '02 Standard' | '03 Bulk';
}

export interface PurchaseRequisition {
  id: string; // PR-1000xxxx
  materialId: string;
  qty: number;
  uom: UoM;
  plantId: string;
  slocId: string;
  reqDate: string;
  costCenter: string;
  estimatedPrice: number;
  status: 'Created' | 'Approved' | 'Converted to PO' | 'Rejected';
  linkedPoId?: string;
  createdBy: string;
  source?: 'Manual' | 'MRP Run';
}

export interface RfqQuote {
  vendorId: string;
  unitPrice: number;
  leadTimeDays: number;
  incoterms: 'EXW' | 'FOB' | 'CIF' | 'DDP';
  selected: boolean;
}

export interface RfqDocument {
  id: string; // RFQ-6000xxxx
  materialId: string;
  qty: number;
  uom: UoM;
  plantId: string;
  deadlineDate: string;
  status: 'Open' | 'Evaluated' | 'Awarded';
  quotes: RfqQuote[];
}

export interface OutlineContract {
  id: string; // CTR-4600xxxx
  vendorId: string;
  materialId: string;
  plantId: string;
  targetQty: number;
  releasedQty: number;
  unitPrice: number;
  validUntil: string;
  status: 'Active' | 'Expiring Soon';
}

export interface PoLineItem {
  itemNo: number;
  materialId: string;
  orderedQty: number;
  receivedQty: number;
  invoicedQty: number;
  uom: UoM;
  netPrice: number; // INR
  deliveryDate: string;
}

export interface PurchaseOrder {
  id: string; // PO-4500xxxx
  vendorId: string;
  plantId: string;
  slocId: string;
  docDate: string;
  status: 'Pending Release' | 'Released' | 'Partially Received' | 'Fully Received' | 'Invoiced';
  linkedPrId?: string;
  linkedContractId?: string;
  items: PoLineItem[];
}

export type MovementType = '101' | '201' | '261' | '301' | '311' | '551' | '601' | '701' | '702';

export interface MaterialDocument {
  id: string; // MATDOC-5000xxxx
  postingDate: string;
  movementType: MovementType;
  movementLabel: string;
  materialId: string;
  qty: number;
  uom: UoM;
  valueInr: number;
  plantId: string;
  slocId: string;
  destPlantId?: string;
  destSlocId?: string;
  batch: string;
  stockDestination: 'Unrestricted' | 'Quality Inspection' | 'Blocked';
  referenceDoc?: string;
  reasonCode?: string;
}

export interface VendorInvoice {
  id: string; // INV-5105xxxx
  poId: string;
  matDocId?: string;
  vendorId: string;
  invoiceDate: string;
  qtyInvoiced: number;
  invoiceAmount: number;
  expectedAmount: number;
  varianceType: 'Matched' | 'Price Variance' | 'Qty Variance';
  status: 'Posted' | 'Blocked for Payment' | 'Released';
}

export interface PhysicalInventoryItem {
  materialId: string;
  bookQty: number;
  countedQty: number | null;
  uom: UoM;
}

export interface PhysicalInventoryDoc {
  id: string; // PI-100xxxx
  plantId: string;
  slocId: string;
  countDate: string;
  status: 'Created' | 'Counted' | 'Posted';
  items: PhysicalInventoryItem[];
}

export interface SalesOrderItem {
  itemNo: number;
  materialId: string;
  orderQty: number;
  confirmedAtpQty: number;
  deliveredQty: number;
  uom: UoM;
  netPrice: number;
}

export interface SalesOrder {
  id: string; // SO-1000xxxx
  customerId: string;
  plantId: string;
  docDate: string;
  reqDeliveryDate: string;
  status: 'Open' | 'Confirmed' | 'Partially Delivered' | 'Delivered' | 'Billed';
  items: SalesOrderItem[];
}

export interface OutboundDelivery {
  id: string; // DEL-8000xxxx
  soId: string;
  customerId: string;
  plantId: string;
  slocId: string;
  shippingPoint: string;
  plannedGiDate: string;
  materialId: string;
  deliveryQty: number;
  pickedQty: number;
  packedQty: number;
  uom: UoM;
  vehicleNumber: string;
  complianceChecked: boolean;
  pgiStatus: 'Open' | 'Picked & Packed' | 'PGI Posted';
  linkedShipmentId?: string;
  linkedMatDocId?: string;
}

export interface BillingDocument {
  id: string; // BILL-9000xxxx
  deliveryId: string;
  soId: string;
  customerId: string;
  billingDate: string;
  netValue: number;
  taxGst: number;
  totalValue: number;
  status: 'Created' | 'Posted to Accounting';
}

export type ShipmentMilestone =
  | 'Planned'
  | 'Gate-In'
  | 'Loaded'
  | 'In Transit'
  | 'At Destination'
  | 'Unloaded'
  | 'Delivered'
  | 'Delayed';

export interface Shipment {
  id: string; // SHP-7000xxxx
  direction: 'Outbound' | 'Inbound';
  linkedDocIds: string[]; // Deliveries or POs
  carrier: string;
  vehicleNumber: string;
  fleetType: string;
  route: string;
  distanceKm: number;
  freightCostInr: number;
  weightMt: number;
  plannedEta: string;
  actualAta?: string;
  tatHours: number;
  milestone: ShipmentMilestone;
  demurrageRisk: 'Low' | 'Medium' | 'High';
  safetyCompliancePassed: boolean;
}

export interface PlannedIndependentReq {
  id: string; // PIR-xxxx
  materialId: string;
  plantId: string;
  period: string; // e.g., 2026-12
  forecastQty: number;
  uom: UoM;
  version: string;
}

export interface InspectionLot {
  id: string; // QLOT-0100xxxx
  source: 'GR 101' | 'Pre-Dispatch' | 'Manual';
  materialId: string;
  plantId: string;
  slocId: string;
  qty: number;
  uom: UoM;
  batch: string;
  referenceDocId: string;
  createdDate: string;
  tensileOrSpecResult: string;
  toleranceCheck: string;
  moistureOrPurity: string;
  resultsRecorded: boolean;
  usageDecision: 'Pending' | 'Accepted - Unrestricted' | 'Rejected - Blocked';
}

export interface ErpState {
  materials: MaterialMaster[];
  stockBalances: StockBalance[];
  storageBins: StorageBin[];
  binQuants: BinQuant[];
  transferOrders: TransferOrder[];
  vendors: VendorMaster[];
  customers: CustomerMaster[];
  purchaseRequisitions: PurchaseRequisition[];
  rfqs: RfqDocument[];
  contracts: OutlineContract[];
  purchaseOrders: PurchaseOrder[];
  materialDocuments: MaterialDocument[];
  vendorInvoices: VendorInvoice[];
  physicalInventories: PhysicalInventoryDoc[];
  salesOrders: SalesOrder[];
  outboundDeliveries: OutboundDelivery[];
  billingDocuments: BillingDocument[];
  shipments: Shipment[];
  pirs: PlannedIndependentReq[];
  inspectionLots: InspectionLot[];
  lastMrpRunAt: string | null;
}

export type ModuleId =
  | 'control-tower'
  | 'master-data'
  | 'procurement'
  | 'inventory'
  | 'sales-distribution'
  | 'transportation'
  | 'mrp-demand'
  | 'quality'
  | 'document-flow';

export interface TCodeDefinition {
  code: string;
  title: string;
  module: ModuleId;
  subTab: string;
  mode?: 'create' | 'change' | 'display' | 'list' | 'action';
  description: string;
}
