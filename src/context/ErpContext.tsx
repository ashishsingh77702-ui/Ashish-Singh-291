import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_ERP_STATE } from '../data/seedData';
import { resolveTCode } from '../data/tcodes';
import {
  BillingDocument,
  CustomerMaster,
  ErpState,
  InspectionLot,
  MaterialDocument,
  MaterialMaster,
  ModuleId,
  MovementType,
  OutboundDelivery,
  OutlineContract,
  PhysicalInventoryDoc,
  PlannedIndependentReq,
  PurchaseOrder,
  PurchaseRequisition,
  RfqDocument,
  SalesOrder,
  Shipment,
  ShipmentMilestone,
  StockBalance,
  StorageBin,
  TCodeDefinition,
  TransferOrder,
  UserRole,
  VendorInvoice,
  VendorMaster,
} from '../types/erp';
import { nextDocId, todayIso } from '../utils/formatters';

const STORAGE_KEY = 'sap_s4_scm_erp_v1';

export interface ToastMessage {
  id: string;
  title: string;
  detail?: string;
  tone: 'success' | 'warning' | 'danger' | 'info';
}

export interface MrpRequirementRow {
  materialId: string;
  description: string;
  plantId: string;
  uom: string;
  unrestrictedStock: number;
  qualityStock: number;
  safetyStock: number;
  reorderPoint: number;
  openPoQty: number;
  openPrQty: number;
  salesOrderDemand: number;
  pirDemand: number;
  netPosition: number;
  shortageQty: number;
  daysOfSupply: number;
  status: 'Adequate' | 'Below Safety' | 'Shortage';
}

interface ErpContextValue {
  state: ErpState;
  activeModule: ModuleId;
  activeSubTab: string;
  activeTCode: TCodeDefinition;
  selectedPlant: string; // 'ALL' or plantId
  selectedSloc: string; // 'ALL' or slocId
  userRole: UserRole;
  focusedDocId: string | null;
  toasts: ToastMessage[];
  setSelectedPlant: (plant: string) => void;
  setSelectedSloc: (sloc: string) => void;
  setUserRole: (role: UserRole) => void;
  setFocusedDocId: (docId: string | null) => void;
  navigateTCode: (tcodeStr: string, docId?: string) => boolean;
  navigateModule: (module: ModuleId, subTab: string, tcode: string, docId?: string) => void;
  dismissToast: (id: string) => void;
  addToast: (title: string, detail?: string, tone?: ToastMessage['tone']) => void;
  resetDemoData: () => void;

  // Master Data Actions
  saveMaterial: (mat: MaterialMaster, isNew: boolean) => void;
  saveVendor: (vnd: VendorMaster, isNew: boolean) => void;
  saveCustomer: (cus: CustomerMaster, isNew: boolean) => void;

  // MM / P2P Actions
  createPr: (pr: Omit<PurchaseRequisition, 'id' | 'status'>) => PurchaseRequisition;
  updatePr: (id: string, patch: Partial<PurchaseRequisition>) => void;
  approvePr: (id: string) => void;
  convertPrToPo: (prId: string, vendorId: string, unitPrice?: number) => PurchaseOrder | null;
  createRfq: (rfq: Omit<RfqDocument, 'id' | 'status'>) => void;
  selectRfqQuote: (rfqId: string, vendorId: string) => void;
  createContract: (ctr: Omit<OutlineContract, 'id' | 'releasedQty' | 'status'>) => void;
  createPo: (po: Omit<PurchaseOrder, 'id' | 'status'>) => PurchaseOrder;
  updatePoStatus: (poId: string, status: PurchaseOrder['status']) => void;
  postGoodsMovement: (input: {
    movementType: MovementType;
    materialId: string;
    qty: number;
    plantId: string;
    slocId: string;
    destPlantId?: string;
    destSlocId?: string;
    batch?: string;
    stockDestination: 'Unrestricted' | 'Quality Inspection' | 'Blocked';
    referenceDoc?: string;
    reasonCode?: string;
  }) => MaterialDocument | null;
  postVendorInvoice: (input: {
    poId: string;
    matDocId?: string;
    qtyInvoiced: number;
    invoiceAmount: number;
  }) => VendorInvoice | null;
  releaseBlockedInvoice: (invId: string) => void;

  // Inventory & WM Actions
  createPhysicalInventory: (plantId: string, slocId: string, materialIds: string[]) => PhysicalInventoryDoc;
  enterPhysicalCount: (piId: string, counts: Record<string, number>) => void;
  postPhysicalDifferences: (piId: string) => void;
  createStorageBin: (bin: StorageBin) => void;
  createTransferOrder: (to: Omit<TransferOrder, 'id' | 'status' | 'createdAt'>) => void;
  confirmTransferOrder: (toId: string) => void;

  // SD / O2C Actions
  getAvailableAtp: (materialId: string, plantId: string) => number;
  createSalesOrder: (so: Omit<SalesOrder, 'id' | 'status'>) => SalesOrder;
  updateSalesOrder: (soId: string, patch: Partial<SalesOrder>) => void;
  createOutboundDelivery: (soId: string, vehicleNumber: string) => OutboundDelivery | null;
  updateDeliveryPicking: (delId: string, pickedQty: number, packedQty: number, vehicleNumber: string, complianceChecked: boolean) => void;
  postGoodsIssue: (delId: string) => boolean;
  createBillingDocument: (deliveryId: string) => BillingDocument | null;
  postBillingToAccounting: (billId: string) => void;

  // TM Actions
  createShipment: (shp: Omit<Shipment, 'id' | 'milestone' | 'demurrageRisk'>) => Shipment;
  updateShipmentMilestone: (shpId: string, milestone: ShipmentMilestone, demurrageRisk?: Shipment['demurrageRisk'], safetyCompliancePassed?: boolean) => void;

  // MRP & Demand Actions
  upsertPir: (pir: Omit<PlannedIndependentReq, 'id'> & { id?: string }) => void;
  computeMrpRows: (plantFilter?: string, materialFilter?: string) => MrpRequirementRow[];
  runMrpAndGeneratePrs: (plantFilter?: string, materialFilter?: string) => PurchaseRequisition[];

  // QM Actions
  createInspectionLot: (lot: Omit<InspectionLot, 'id' | 'resultsRecorded' | 'usageDecision' | 'createdDate'>) => InspectionLot;
  recordInspectionResults: (lotId: string, tensileOrSpecResult: string, toleranceCheck: string, moistureOrPurity: string) => void;
  makeUsageDecision: (lotId: string, decision: 'Accepted - Unrestricted' | 'Rejected - Blocked') => void;
}

const ErpContext = createContext<ErpContextValue | null>(null);

const MOVEMENT_LABELS: Record<MovementType, string> = {
  '101': 'GR Goods Receipt for PO',
  '201': 'GI Consumption for Cost Center',
  '261': 'GI Consumption for Production Order',
  '301': 'Transfer Posting Plant to Plant',
  '311': 'Transfer Posting SLoc to SLoc',
  '551': 'Scrapping / Damage Write-off',
  '601': 'PGI Outbound Delivery',
  '701': 'GR Physical Inventory Gain',
  '702': 'GI Physical Inventory Loss',
};

export function ErpProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<ErpState>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved) as ErpState;
      }
    } catch {
      // ignore storage error
    }
    return INITIAL_ERP_STATE;
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const initialTcode = resolveTCode('ZSCM')!;
  const [activeModule, setActiveModule] = useState<ModuleId>('control-tower');
  const [activeSubTab, setActiveSubTab] = useState<string>('overview');
  const [activeTCode, setActiveTCode] = useState<TCodeDefinition>(initialTcode);
  const [selectedPlant, setSelectedPlant] = useState<string>('ALL');
  const [selectedSloc, setSelectedSloc] = useState<string>('ALL');
  const [userRole, setUserRole] = useState<UserRole>('Supply Chain VP');
  const [focusedDocId, setFocusedDocId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (title: string, detail?: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, title, detail, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  };

  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));

  const navigateTCode = (tcodeStr: string, docId?: string): boolean => {
    const resolved = resolveTCode(tcodeStr);
    if (!resolved) {
      addToast(`Transaction ${tcodeStr.toUpperCase()} not found`, 'Check T-Code Directory for supported Logistics transactions.', 'danger');
      return false;
    }
    setActiveModule(resolved.module);
    setActiveSubTab(resolved.subTab);
    setActiveTCode(resolved);
    if (docId) {
      setFocusedDocId(docId);
    } else if (resolved.module !== 'document-flow') {
      setFocusedDocId(null);
    }
    return true;
  };

  const navigateModule = (module: ModuleId, subTab: string, tcode: string, docId?: string) => {
    const resolved = resolveTCode(tcode) || activeTCode;
    setActiveModule(module);
    setActiveSubTab(subTab);
    setActiveTCode(resolved);
    if (docId) {
      setFocusedDocId(docId);
    } else {
      setFocusedDocId(null);
    }
  };

  const resetDemoData = () => {
    setState(INITIAL_ERP_STATE);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_ERP_STATE));
    addToast('Demo Data Reset', 'All SAP S/4HANA Logistics & SCM records restored to baseline.', 'info');
  };

  // Helper to upsert stock balance
  const adjustStock = (
    balances: StockBalance[],
    materialId: string,
    plantId: string,
    slocId: string,
    delta: { unrestricted?: number; qualityInspection?: number; blocked?: number; inTransit?: number }
  ): StockBalance[] => {
    const key = `${materialId}-${plantId}-${slocId}`;
    const existing = balances.find((b) => b.id === key);
    if (!existing) {
      return [
        ...balances,
        {
          id: key,
          materialId,
          plantId,
          slocId,
          unrestricted: Math.max(0, delta.unrestricted || 0),
          qualityInspection: Math.max(0, delta.qualityInspection || 0),
          blocked: Math.max(0, delta.blocked || 0),
          inTransit: Math.max(0, delta.inTransit || 0),
        },
      ];
    }
    return balances.map((b) =>
      b.id === key
        ? {
            ...b,
            unrestricted: Math.max(0, b.unrestricted + (delta.unrestricted || 0)),
            qualityInspection: Math.max(0, b.qualityInspection + (delta.qualityInspection || 0)),
            blocked: Math.max(0, b.blocked + (delta.blocked || 0)),
            inTransit: Math.max(0, b.inTransit + (delta.inTransit || 0)),
          }
        : b
    );
  };

  // Master Data
  const saveMaterial = (mat: MaterialMaster, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      materials: isNew
        ? [mat, ...prev.materials]
        : prev.materials.map((m) => (m.id === mat.id ? mat : m)),
    }));
    addToast(
      isNew ? `Material ${mat.id} created (MM01)` : `Material ${mat.id} updated (MM02)`,
      mat.description,
      'success'
    );
  };

  const saveVendor = (vnd: VendorMaster, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      vendors: isNew
        ? [vnd, ...prev.vendors]
        : prev.vendors.map((v) => (v.id === vnd.id ? vnd : v)),
    }));
    addToast(isNew ? `Vendor ${vnd.id} created (XK01)` : `Vendor ${vnd.id} updated (BP)`, vnd.name, 'success');
  };

  const saveCustomer = (cus: CustomerMaster, isNew: boolean) => {
    setState((prev) => ({
      ...prev,
      customers: isNew
        ? [cus, ...prev.customers]
        : prev.customers.map((c) => (c.id === cus.id ? cus : c)),
    }));
    addToast(isNew ? `Customer ${cus.id} created (XD01)` : `Customer ${cus.id} updated (BP)`, cus.name, 'success');
  };

  // MM / P2P
  const createPr = (prInput: Omit<PurchaseRequisition, 'id' | 'status'>): PurchaseRequisition => {
    const newId = nextDocId(
      'PR-',
      state.purchaseRequisitions.map((p) => p.id),
      10004504
    );
    const pr: PurchaseRequisition = { ...prInput, id: newId, status: 'Created' };
    setState((prev) => ({
      ...prev,
      purchaseRequisitions: [pr, ...prev.purchaseRequisitions],
    }));
    addToast(`Purchase Requisition ${newId} created (ME51N)`, `${pr.qty} ${pr.uom} of ${pr.materialId}`, 'success');
    return pr;
  };

  const updatePr = (id: string, patch: Partial<PurchaseRequisition>) => {
    setState((prev) => ({
      ...prev,
      purchaseRequisitions: prev.purchaseRequisitions.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    addToast(`Purchase Requisition ${id} updated (ME52N)`, undefined, 'success');
  };

  const approvePr = (id: string) => {
    setState((prev) => ({
      ...prev,
      purchaseRequisitions: prev.purchaseRequisitions.map((p) =>
        p.id === id ? { ...p, status: 'Approved' } : p
      ),
    }));
    addToast(`PR ${id} approved & released (ME54N)`, 'Ready to convert to Purchase Order.', 'success');
  };

  const convertPrToPo = (prId: string, vendorId: string, unitPrice?: number): PurchaseOrder | null => {
    const pr = state.purchaseRequisitions.find((p) => p.id === prId);
    if (!pr) return null;
    const mat = state.materials.find((m) => m.id === pr.materialId);
    const poId = nextDocId(
      'PO-',
      state.purchaseOrders.map((p) => p.id),
      45008815
    );
    const price = unitPrice ?? mat?.standardPrice ?? 1000;
    const newPo: PurchaseOrder = {
      id: poId,
      vendorId,
      plantId: pr.plantId,
      slocId: pr.slocId,
      docDate: todayIso(),
      status: 'Released',
      linkedPrId: pr.id,
      items: [
        {
          itemNo: 10,
          materialId: pr.materialId,
          orderedQty: pr.qty,
          receivedQty: 0,
          invoicedQty: 0,
          uom: pr.uom,
          netPrice: price,
          deliveryDate: pr.reqDate,
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [newPo, ...prev.purchaseOrders],
      purchaseRequisitions: prev.purchaseRequisitions.map((p) =>
        p.id === prId ? { ...p, status: 'Converted to PO', linkedPoId: poId } : p
      ),
    }));
    addToast(`PO ${poId} created from ${prId} (ME21N)`, `${pr.qty} ${pr.uom} assigned to ${vendorId}`, 'success');
    return newPo;
  };

  const createRfq = (rfqInput: Omit<RfqDocument, 'id' | 'status'>) => {
    const id = nextDocId('RFQ-', state.rfqs.map((r) => r.id), 60001202);
    const rfq: RfqDocument = { ...rfqInput, id, status: 'Open' };
    setState((prev) => ({ ...prev, rfqs: [rfq, ...prev.rfqs] }));
    addToast(`RFQ ${id} created (ME41)`, `${rfq.quotes.length} vendor quotes requested`, 'success');
  };

  const selectRfqQuote = (rfqId: string, vendorId: string) => {
    setState((prev) => ({
      ...prev,
      rfqs: prev.rfqs.map((r) =>
        r.id === rfqId
          ? {
              ...r,
              status: 'Awarded',
              quotes: r.quotes.map((q) => ({ ...q, selected: q.vendorId === vendorId })),
            }
          : r
      ),
    }));
    addToast(`Quotation awarded to ${vendorId} (ME47)`, `RFQ ${rfqId} updated`, 'success');
  };

  const createContract = (ctrInput: Omit<OutlineContract, 'id' | 'releasedQty' | 'status'>) => {
    const id = nextDocId('CTR-', state.contracts.map((c) => c.id), 46000903);
    const ctr: OutlineContract = { ...ctrInput, id, releasedQty: 0, status: 'Active' };
    setState((prev) => ({ ...prev, contracts: [ctr, ...prev.contracts] }));
    addToast(`Outline Contract ${id} created (ME31K)`, `${ctr.targetQty} units agreed`, 'success');
  };

  const createPo = (poInput: Omit<PurchaseOrder, 'id' | 'status'>): PurchaseOrder => {
    const id = nextDocId('PO-', state.purchaseOrders.map((p) => p.id), 45008815);
    const po: PurchaseOrder = { ...poInput, id, status: 'Pending Release' };
    setState((prev) => ({
      ...prev,
      purchaseOrders: [po, ...prev.purchaseOrders],
      contracts: poInput.linkedContractId
        ? prev.contracts.map((c) =>
            c.id === poInput.linkedContractId
              ? { ...c, releasedQty: c.releasedQty + poInput.items.reduce((s, i) => s + i.orderedQty, 0) }
              : c
          )
        : prev.contracts,
    }));
    addToast(`Purchase Order ${id} created (ME21N)`, 'Pending release approval (ME28/ME29N)', 'success');
    return po;
  };

  const updatePoStatus = (poId: string, status: PurchaseOrder['status']) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, status } : p)),
    }));
    addToast(`PO ${poId} status: ${status} (ME29N)`, undefined, 'success');
  };

  const postGoodsMovement = (input: {
    movementType: MovementType;
    materialId: string;
    qty: number;
    plantId: string;
    slocId: string;
    destPlantId?: string;
    destSlocId?: string;
    batch?: string;
    stockDestination: 'Unrestricted' | 'Quality Inspection' | 'Blocked';
    referenceDoc?: string;
    reasonCode?: string;
  }): MaterialDocument | null => {
    const mat = state.materials.find((m) => m.id === input.materialId);
    if (!mat || input.qty <= 0) return null;

    // Validate outbound / issue availability
    const srcBal = state.stockBalances.find(
      (b) => b.materialId === input.materialId && b.plantId === input.plantId && b.slocId === input.slocId
    );
    if (['201', '261', '301', '311', '551', '601'].includes(input.movementType)) {
      if (!srcBal || srcBal.unrestricted < input.qty) {
        addToast(
          `Insufficient Unrestricted Stock (${input.movementType})`,
          `Available at ${input.plantId}/${input.slocId}: ${srcBal?.unrestricted || 0} ${mat.uom}`,
          'danger'
        );
        return null;
      }
    }

    const docId = nextDocId(
      'MATDOC-',
      state.materialDocuments.map((d) => d.id),
      50009105
    );
    const batch = input.batch?.trim() || `B${todayIso().replace(/-/g, '').slice(2)}-${Math.floor(10 + Math.random() * 89)}`;
    let unitPrice = mat.standardPrice;

    // If GR 101 against PO, use PO price and update PO received qty
    let nextPOs = state.purchaseOrders;
    let nextLots = state.inspectionLots;

    if (input.movementType === '101' && input.referenceDoc) {
      const po = state.purchaseOrders.find((p) => p.id === input.referenceDoc);
      if (po) {
        const line = po.items.find((i) => i.materialId === input.materialId) || po.items[0];
        if (line) unitPrice = line.netPrice;
        nextPOs = state.purchaseOrders.map((p) => {
          if (p.id !== po.id) return p;
          const updatedItems = p.items.map((item) =>
            item.materialId === input.materialId
              ? { ...item, receivedQty: item.receivedQty + input.qty }
              : item
          );
          const allReceived = updatedItems.every((i) => i.receivedQty >= i.orderedQty);
          return {
            ...p,
            items: updatedItems,
            status: allReceived ? 'Fully Received' : 'Partially Received',
          };
        });
      }
    }

    const matDoc: MaterialDocument = {
      id: docId,
      postingDate: todayIso(),
      movementType: input.movementType,
      movementLabel: MOVEMENT_LABELS[input.movementType],
      materialId: input.materialId,
      qty: input.qty,
      uom: mat.uom,
      valueInr: Math.round(input.qty * unitPrice),
      plantId: input.plantId,
      slocId: input.slocId,
      destPlantId: input.destPlantId,
      destSlocId: input.destSlocId,
      batch,
      stockDestination: input.stockDestination,
      referenceDoc: input.referenceDoc,
      reasonCode: input.reasonCode,
    };

    let nextBalances = state.stockBalances;
    if (input.movementType === '101' || input.movementType === '701') {
      nextBalances = adjustStock(nextBalances, input.materialId, input.plantId, input.slocId, {
        unrestricted: input.stockDestination === 'Unrestricted' ? input.qty : 0,
        qualityInspection: input.stockDestination === 'Quality Inspection' ? input.qty : 0,
        blocked: input.stockDestination === 'Blocked' ? input.qty : 0,
      });

      if (input.movementType === '101' && input.stockDestination === 'Quality Inspection') {
        const lotId = nextDocId(
          'QLOT-',
          state.inspectionLots.map((l) => l.id),
          100294
        );
        nextLots = [
          {
            id: lotId,
            source: 'GR 101',
            materialId: input.materialId,
            plantId: input.plantId,
            slocId: input.slocId,
            qty: input.qty,
            uom: mat.uom,
            batch,
            referenceDocId: docId,
            createdDate: todayIso(),
            tensileOrSpecResult: '',
            toleranceCheck: '',
            moistureOrPurity: '',
            resultsRecorded: false,
            usageDecision: 'Pending',
          },
          ...nextLots,
        ];
      }
    } else if (['201', '261', '551', '601', '702'].includes(input.movementType)) {
      nextBalances = adjustStock(nextBalances, input.materialId, input.plantId, input.slocId, {
        unrestricted: -input.qty,
      });
    } else if (input.movementType === '301' || input.movementType === '311') {
      const targetPlant = input.destPlantId || input.plantId;
      const targetSloc = input.destSlocId || input.slocId;
      nextBalances = adjustStock(nextBalances, input.materialId, input.plantId, input.slocId, {
        unrestricted: -input.qty,
      });
      nextBalances = adjustStock(nextBalances, input.materialId, targetPlant, targetSloc, {
        unrestricted: input.movementType === '311' ? input.qty : 0,
        inTransit: input.movementType === '301' ? input.qty : 0,
      });
    }

    setState((prev) => ({
      ...prev,
      materialDocuments: [matDoc, ...prev.materialDocuments],
      stockBalances: nextBalances,
      purchaseOrders: nextPOs,
      inspectionLots: nextLots,
    }));

    addToast(
      `Material Document ${docId} posted (MIGO ${input.movementType})`,
      `${input.qty} ${mat.uom} of ${input.materialId} · ${input.stockDestination}`,
      'success'
    );
    return matDoc;
  };

  const postVendorInvoice = (input: {
    poId: string;
    matDocId?: string;
    qtyInvoiced: number;
    invoiceAmount: number;
  }): VendorInvoice | null => {
    const po = state.purchaseOrders.find((p) => p.id === input.poId);
    if (!po || !po.items[0]) return null;
    const item = po.items[0];
    const expectedAmount = Math.round(input.qtyInvoiced * item.netPrice);
    const priceDiffRatio = expectedAmount > 0 ? Math.abs(input.invoiceAmount - expectedAmount) / expectedAmount : 0;

    let varianceType: VendorInvoice['varianceType'] = 'Matched';
    if (input.qtyInvoiced > item.receivedQty) {
      varianceType = 'Qty Variance';
    } else if (priceDiffRatio > 0.02) {
      varianceType = 'Price Variance';
    }

    const isBlocked = varianceType !== 'Matched';
    const invId = nextDocId(
      'INV-',
      state.vendorInvoices.map((i) => i.id),
      51054403
    );
    const inv: VendorInvoice = {
      id: invId,
      poId: po.id,
      matDocId: input.matDocId,
      vendorId: po.vendorId,
      invoiceDate: todayIso(),
      qtyInvoiced: input.qtyInvoiced,
      invoiceAmount: input.invoiceAmount,
      expectedAmount,
      varianceType,
      status: isBlocked ? 'Blocked for Payment' : 'Posted',
    };

    setState((prev) => ({
      ...prev,
      vendorInvoices: [inv, ...prev.vendorInvoices],
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === po.id
          ? {
              ...p,
              items: p.items.map((it, idx) =>
                idx === 0 ? { ...it, invoicedQty: it.invoicedQty + input.qtyInvoiced } : it
              ),
              status: !isBlocked && item.invoicedQty + input.qtyInvoiced >= item.orderedQty ? 'Invoiced' : p.status,
            }
          : p
      ),
    }));

    addToast(
      `Invoice ${invId} ${isBlocked ? 'Blocked (MIRO)' : 'Posted (MIRO)'}`,
      isBlocked ? `3-Way Match Variance detected: ${varianceType}` : '3-Way Match passed cleanly.',
      isBlocked ? 'warning' : 'success'
    );
    return inv;
  };

  const releaseBlockedInvoice = (invId: string) => {
    setState((prev) => ({
      ...prev,
      vendorInvoices: prev.vendorInvoices.map((inv) =>
        inv.id === invId ? { ...inv, status: 'Released' } : inv
      ),
    }));
    addToast(`Invoice ${invId} released for payment (MRBR)`, undefined, 'success');
  };

  // Inventory & WM
  const createPhysicalInventory = (plantId: string, slocId: string, materialIds: string[]): PhysicalInventoryDoc => {
    const id = nextDocId(
      'PI-',
      state.physicalInventories.map((p) => p.id),
      1000212
    );
    const items = materialIds.map((mId) => {
      const mat = state.materials.find((m) => m.id === mId);
      const bal = state.stockBalances.find(
        (b) => b.materialId === mId && b.plantId === plantId && b.slocId === slocId
      );
      return {
        materialId: mId,
        bookQty: bal?.unrestricted || 0,
        countedQty: null,
        uom: mat?.uom || 'EA',
      };
    });
    const doc: PhysicalInventoryDoc = {
      id,
      plantId,
      slocId,
      countDate: todayIso(),
      status: 'Created',
      items,
    };
    setState((prev) => ({
      ...prev,
      physicalInventories: [doc, ...prev.physicalInventories],
    }));
    addToast(`Physical Inventory ${id} created (MI01)`, `${items.length} material(s) scheduled for cycle count`, 'success');
    return doc;
  };

  const enterPhysicalCount = (piId: string, counts: Record<string, number>) => {
    setState((prev) => ({
      ...prev,
      physicalInventories: prev.physicalInventories.map((pi) =>
        pi.id === piId
          ? {
              ...pi,
              status: 'Counted',
              items: pi.items.map((it) => ({
                ...it,
                countedQty: counts[it.materialId] ?? it.countedQty ?? it.bookQty,
              })),
            }
          : pi
      ),
    }));
    addToast(`Counts recorded for ${piId} (MI04)`, 'Ready to post inventory differences (MI07).', 'success');
  };

  const postPhysicalDifferences = (piId: string) => {
    const pi = state.physicalInventories.find((p) => p.id === piId);
    if (!pi) return;

    let nextBalances = state.stockBalances;
    const newDocs: MaterialDocument[] = [];
    let docSeed = 50009110;
    for (const d of state.materialDocuments) {
      const m = d.id.match(/(\d+)$/);
      if (m && parseInt(m[1], 10) >= docSeed) docSeed = parseInt(m[1], 10) + 1;
    }

    for (const item of pi.items) {
      if (item.countedQty === null) continue;
      const diff = item.countedQty - item.bookQty;
      if (diff !== 0) {
        const mat = state.materials.find((m) => m.id === item.materialId);
        const mType: MovementType = diff > 0 ? '701' : '702';
        nextBalances = adjustStock(nextBalances, item.materialId, pi.plantId, pi.slocId, {
          unrestricted: diff,
        });
        newDocs.push({
          id: `MATDOC-${docSeed++}`,
          postingDate: todayIso(),
          movementType: mType,
          movementLabel: MOVEMENT_LABELS[mType],
          materialId: item.materialId,
          qty: Math.abs(diff),
          uom: item.uom,
          valueInr: Math.round(Math.abs(diff) * (mat?.standardPrice || 0)),
          plantId: pi.plantId,
          slocId: pi.slocId,
          batch: 'CYCLE-ADJ',
          stockDestination: 'Unrestricted',
          referenceDoc: pi.id,
          reasonCode: 'Cycle Count Reconciliation',
        });
      }
    }

    setState((prev) => ({
      ...prev,
      stockBalances: nextBalances,
      materialDocuments: [...newDocs, ...prev.materialDocuments],
      physicalInventories: prev.physicalInventories.map((p) =>
        p.id === piId ? { ...p, status: 'Posted' } : p
      ),
    }));
    addToast(
      `Inventory differences posted for ${piId} (MI07)`,
      `${newDocs.length} variance document(s) generated`,
      'success'
    );
  };

  const createStorageBin = (bin: StorageBin) => {
    setState((prev) => ({
      ...prev,
      storageBins: [bin, ...prev.storageBins.filter((b) => !(b.id === bin.id && b.plantId === bin.plantId))],
    }));
    addToast(`Storage Bin ${bin.id} created (LS01N)`, `Plant ${bin.plantId} · ${bin.storageType}`, 'success');
  };

  const createTransferOrder = (toInput: Omit<TransferOrder, 'id' | 'status' | 'createdAt'>) => {
    const id = nextDocId(
      'TO-000',
      state.transferOrders.map((t) => t.id),
      1043
    );
    const to: TransferOrder = {
      ...toInput,
      id,
      status: 'Open',
      createdAt: `${todayIso()} ${new Date().toTimeString().slice(0, 5)}`,
    };
    setState((prev) => ({
      ...prev,
      transferOrders: [to, ...prev.transferOrders],
    }));
    addToast(`Transfer Order ${id} created (LT01)`, `${to.sourceBin} -> ${to.destBin}`, 'success');
  };

  const confirmTransferOrder = (toId: string) => {
    const to = state.transferOrders.find((t) => t.id === toId);
    if (!to) return;
    setState((prev) => {
      const updatedQuants = [...prev.binQuants];
      const srcIdx = updatedQuants.findIndex(
        (q) => q.binId === to.sourceBin && q.materialId === to.materialId && q.plantId === to.plantId
      );
      let batch = 'WM-TRANSFER';
      if (srcIdx >= 0) {
        batch = updatedQuants[srcIdx].batch;
        updatedQuants[srcIdx] = {
          ...updatedQuants[srcIdx],
          qty: Math.max(0, updatedQuants[srcIdx].qty - to.qty),
        };
      }
      const dstIdx = updatedQuants.findIndex(
        (q) => q.binId === to.destBin && q.materialId === to.materialId && q.plantId === to.plantId
      );
      if (dstIdx >= 0) {
        updatedQuants[dstIdx] = { ...updatedQuants[dstIdx], qty: updatedQuants[dstIdx].qty + to.qty };
      } else {
        updatedQuants.push({
          id: `QNT-${Date.now().toString().slice(-4)}`,
          binId: to.destBin,
          plantId: to.plantId,
          materialId: to.materialId,
          batch,
          qty: to.qty,
          uom: to.uom,
          stockCategory: 'Unrestricted',
        });
      }
      return {
        ...prev,
        binQuants: updatedQuants.filter((q) => q.qty > 0),
        transferOrders: prev.transferOrders.map((t) =>
          t.id === toId ? { ...t, status: 'Confirmed' } : t
        ),
      };
    });
    addToast(`Transfer Order ${toId} confirmed (LT10)`, `Bin stock moved to ${to.destBin}`, 'success');
  };

  // SD / O2C
  const getAvailableAtp = (materialId: string, plantId: string): number => {
    const unrestricted = state.stockBalances
      .filter((b) => b.materialId === materialId && b.plantId === plantId)
      .reduce((s, b) => s + b.unrestricted, 0);
    const committedOpenSo = state.salesOrders
      .filter((so) => so.plantId === plantId && !['Delivered', 'Billed'].includes(so.status))
      .flatMap((so) => so.items)
      .filter((it) => it.materialId === materialId)
      .reduce((s, it) => s + Math.max(0, it.confirmedAtpQty - it.deliveredQty), 0);
    return Math.max(0, unrestricted - committedOpenSo);
  };

  const createSalesOrder = (soInput: Omit<SalesOrder, 'id' | 'status'>): SalesOrder => {
    const id = nextDocId('SO-', state.salesOrders.map((s) => s.id), 10007204);
    const allConfirmed = soInput.items.every((i) => i.confirmedAtpQty >= i.orderQty);
    const so: SalesOrder = {
      ...soInput,
      id,
      status: allConfirmed ? 'Confirmed' : 'Open',
    };
    setState((prev) => ({ ...prev, salesOrders: [so, ...prev.salesOrders] }));
    addToast(`Sales Order ${id} created (VA01)`, `ATP Status: ${so.status}`, 'success');
    return so;
  };

  const updateSalesOrder = (soId: string, patch: Partial<SalesOrder>) => {
    setState((prev) => ({
      ...prev,
      salesOrders: prev.salesOrders.map((s) => (s.id === soId ? { ...s, ...patch } : s)),
    }));
    addToast(`Sales Order ${soId} updated (VA02)`, undefined, 'success');
  };

  const createOutboundDelivery = (soId: string, vehicleNumber: string): OutboundDelivery | null => {
    const so = state.salesOrders.find((s) => s.id === soId);
    if (!so || !so.items[0]) return null;
    const item = so.items[0];
    const remainingQty = item.orderQty - item.deliveredQty;
    if (remainingQty <= 0) {
      addToast(`Sales Order ${soId} already fully delivered`, undefined, 'warning');
      return null;
    }
    const cus = state.customers.find((c) => c.id === so.customerId);
    const delId = nextDocId('DEL-', state.outboundDeliveries.map((d) => d.id), 80003103);
    const sloc =
      state.stockBalances.find((b) => b.materialId === item.materialId && b.plantId === so.plantId)?.slocId || '0002';
    const del: OutboundDelivery = {
      id: delId,
      soId: so.id,
      customerId: so.customerId,
      plantId: so.plantId,
      slocId: sloc,
      shippingPoint: cus?.shippingPoint || 'SP10',
      plannedGiDate: so.reqDeliveryDate,
      materialId: item.materialId,
      deliveryQty: remainingQty,
      pickedQty: 0,
      packedQty: 0,
      uom: item.uom,
      vehicleNumber: vehicleNumber || 'MH-14-NEW-01',
      complianceChecked: false,
      pgiStatus: 'Open',
    };
    setState((prev) => ({ ...prev, outboundDeliveries: [del, ...prev.outboundDeliveries] }));
    addToast(`Outbound Delivery ${delId} created (VL01N)`, `For ${soId} · ${remainingQty} ${item.uom}`, 'success');
    return del;
  };

  const updateDeliveryPicking = (
    delId: string,
    pickedQty: number,
    packedQty: number,
    vehicleNumber: string,
    complianceChecked: boolean
  ) => {
    setState((prev) => ({
      ...prev,
      outboundDeliveries: prev.outboundDeliveries.map((d) =>
        d.id === delId
          ? {
              ...d,
              pickedQty,
              packedQty,
              vehicleNumber,
              complianceChecked,
              pgiStatus: pickedQty >= d.deliveryQty && packedQty >= d.deliveryQty ? 'Picked & Packed' : 'Open',
            }
          : d
      ),
    }));
    addToast(`Delivery ${delId} updated (VL02N)`, 'Picking, packing & compliance updated', 'success');
  };

  const postGoodsIssue = (delId: string): boolean => {
    const del = state.outboundDeliveries.find((d) => d.id === delId);
    if (!del) return false;
    if (!del.complianceChecked) {
      addToast(
        'Safety & Vehicle Compliance Gate Required',
        'Complete mandatory QM/Vehicle compliance check before Post Goods Issue (VL02N).',
        'danger'
      );
      return false;
    }
    if (del.pickedQty < del.deliveryQty) {
      addToast('Picking Incomplete', 'Picked quantity must equal Delivery quantity before PGI.', 'warning');
      return false;
    }

    const matDoc = postGoodsMovement({
      movementType: '601',
      materialId: del.materialId,
      qty: del.deliveryQty,
      plantId: del.plantId,
      slocId: del.slocId,
      stockDestination: 'Unrestricted',
      referenceDoc: del.id,
      reasonCode: `PGI for ${del.soId}`,
    });

    if (!matDoc) return false;

    setState((prev) => ({
      ...prev,
      outboundDeliveries: prev.outboundDeliveries.map((d) =>
        d.id === delId ? { ...d, pgiStatus: 'PGI Posted', linkedMatDocId: matDoc.id } : d
      ),
      salesOrders: prev.salesOrders.map((so) => {
        if (so.id !== del.soId) return so;
        const updatedItems = so.items.map((it) =>
          it.materialId === del.materialId
            ? { ...it, deliveredQty: it.deliveredQty + del.deliveryQty }
            : it
        );
        const fullyDelivered = updatedItems.every((it) => it.deliveredQty >= it.orderQty);
        return {
          ...so,
          items: updatedItems,
          status: fullyDelivered ? 'Delivered' : 'Partially Delivered',
        };
      }),
    }));
    addToast(`PGI Posted for ${delId} (Movement 601)`, `Ready for Billing (VF01)`, 'success');
    return true;
  };

  const createBillingDocument = (deliveryId: string): BillingDocument | null => {
    const del = state.outboundDeliveries.find((d) => d.id === deliveryId);
    if (!del || del.pgiStatus !== 'PGI Posted') {
      addToast('PGI Required Before Billing', 'Post Goods Issue (VL02N) before generating invoice.', 'warning');
      return null;
    }
    const existing = state.billingDocuments.find((b) => b.deliveryId === deliveryId);
    if (existing) {
      addToast(`Billing Document ${existing.id} already exists`, undefined, 'info');
      return existing;
    }
    const so = state.salesOrders.find((s) => s.id === del.soId);
    const unitPrice = so?.items[0]?.netPrice || 1000;
    const netValue = Math.round(del.deliveryQty * unitPrice);
    const taxGst = Math.round(netValue * 0.18);
    const totalValue = netValue + taxGst;
    const billId = nextDocId('BILL-', state.billingDocuments.map((b) => b.id), 90006102);

    const bill: BillingDocument = {
      id: billId,
      deliveryId: del.id,
      soId: del.soId,
      customerId: del.customerId,
      billingDate: todayIso(),
      netValue,
      taxGst,
      totalValue,
      status: 'Posted to Accounting',
    };

    setState((prev) => ({
      ...prev,
      billingDocuments: [bill, ...prev.billingDocuments],
      salesOrders: prev.salesOrders.map((s) => (s.id === del.soId ? { ...s, status: 'Billed' } : s)),
    }));
    addToast(`Billing Document ${billId} created (VF01)`, `GST Invoice posted to customer account`, 'success');
    return bill;
  };

  const postBillingToAccounting = (billId: string) => {
    setState((prev) => ({
      ...prev,
      billingDocuments: prev.billingDocuments.map((b) =>
        b.id === billId ? { ...b, status: 'Posted to Accounting' } : b
      ),
    }));
    addToast(`Billing ${billId} posted to Accounting (VF02)`, undefined, 'success');
  };

  // TM
  const createShipment = (shpInput: Omit<Shipment, 'id' | 'milestone' | 'demurrageRisk'>): Shipment => {
    const id = nextDocId('SHP-', state.shipments.map((s) => s.id), 70005104);
    const shp: Shipment = {
      ...shpInput,
      id,
      milestone: 'Planned',
      demurrageRisk: 'Low',
    };
    setState((prev) => ({
      ...prev,
      shipments: [shp, ...prev.shipments],
      outboundDeliveries: prev.outboundDeliveries.map((d) =>
        shpInput.linkedDocIds.includes(d.id) ? { ...d, linkedShipmentId: id, vehicleNumber: shpInput.vehicleNumber } : d
      ),
    }));
    addToast(`Shipment ${id} planned (VT01N)`, `${shp.carrier} · ${shp.route}`, 'success');
    return shp;
  };

  const updateShipmentMilestone = (
    shpId: string,
    milestone: ShipmentMilestone,
    demurrageRisk?: Shipment['demurrageRisk'],
    safetyCompliancePassed?: boolean
  ) => {
    const shp = state.shipments.find((s) => s.id === shpId);
    if (
      shp &&
      ['In Transit', 'At Destination', 'Unloaded', 'Delivered'].includes(milestone) &&
      !(safetyCompliancePassed ?? shp.safetyCompliancePassed)
    ) {
      addToast(
        'Safety & Fleet Compliance Required',
        'Verify vehicle & safety compliance checklist before departing gate (VT02N).',
        'danger'
      );
      return;
    }

    setState((prev) => ({
      ...prev,
      shipments: prev.shipments.map((s) =>
        s.id === shpId
          ? {
              ...s,
              milestone,
              demurrageRisk: demurrageRisk ?? (milestone === 'Delayed' ? 'High' : milestone === 'Delivered' ? 'Low' : s.demurrageRisk),
              safetyCompliancePassed: safetyCompliancePassed ?? s.safetyCompliancePassed,
              actualAta: milestone === 'Delivered' ? `${todayIso()} ${new Date().toTimeString().slice(0, 5)}` : s.actualAta,
            }
          : s
      ),
    }));
    addToast(`Shipment ${shpId} milestone: ${milestone} (VT02N)`, undefined, milestone === 'Delayed' ? 'warning' : 'success');
  };

  // MRP & Demand
  const upsertPir = (pirInput: Omit<PlannedIndependentReq, 'id'> & { id?: string }) => {
    setState((prev) => {
      if (pirInput.id) {
        return {
          ...prev,
          pirs: prev.pirs.map((p) => (p.id === pirInput.id ? { ...p, ...pirInput, id: pirInput.id! } : p)),
        };
      }
      const id = nextDocId('PIR-', prev.pirs.map((p) => p.id), 6);
      return {
        ...prev,
        pirs: [{ ...pirInput, id }, ...prev.pirs],
      };
    });
    addToast(`Demand Forecast (PIR) saved (${pirInput.id ? 'MD62' : 'MD61'})`, `${pirInput.materialId}: ${pirInput.forecastQty} ${pirInput.uom}`, 'success');
  };

  const computeMrpRows = (plantFilter?: string, materialFilter?: string): MrpRequirementRow[] => {
    const rows: MrpRequirementRow[] = [];
    for (const mat of state.materials) {
      if (materialFilter && materialFilter !== 'ALL' && mat.id !== materialFilter) continue;
      for (const plantId of mat.plants) {
        if (plantFilter && plantFilter !== 'ALL' && plantId !== plantFilter) continue;
        const balances = state.stockBalances.filter((b) => b.materialId === mat.id && b.plantId === plantId);
        const unrestrictedStock = balances.reduce((s, b) => s + b.unrestricted, 0);
        const qualityStock = balances.reduce((s, b) => s + b.qualityInspection, 0);

        const openPoQty = state.purchaseOrders
          .filter((po) => po.plantId === plantId && po.status !== 'Invoiced')
          .flatMap((po) => po.items)
          .filter((it) => it.materialId === mat.id)
          .reduce((s, it) => s + Math.max(0, it.orderedQty - it.receivedQty), 0);

        const openPrQty = state.purchaseRequisitions
          .filter((pr) => pr.plantId === plantId && pr.materialId === mat.id && ['Created', 'Approved'].includes(pr.status))
          .reduce((s, pr) => s + pr.qty, 0);

        const salesOrderDemand = state.salesOrders
          .filter((so) => so.plantId === plantId && !['Delivered', 'Billed'].includes(so.status))
          .flatMap((so) => so.items)
          .filter((it) => it.materialId === mat.id)
          .reduce((s, it) => s + Math.max(0, it.orderQty - it.deliveredQty), 0);

        const pirDemand = state.pirs
          .filter((p) => p.plantId === plantId && p.materialId === mat.id)
          .reduce((s, p) => s + p.forecastQty, 0);

        const totalSupply = unrestrictedStock + openPoQty + openPrQty;
        const totalRequirement = Math.max(salesOrderDemand, pirDemand) + mat.safetyStock;
        const netPosition = totalSupply - totalRequirement;
        const shortageQty = netPosition < 0 ? Math.abs(netPosition) : 0;

        const monthlyBurn = Math.max(1, Math.max(salesOrderDemand, pirDemand, mat.reorderPoint));
        const daysOfSupply = Math.round((unrestrictedStock / monthlyBurn) * 30);

        const status: MrpRequirementRow['status'] =
          shortageQty > 0 ? 'Shortage' : unrestrictedStock < mat.safetyStock ? 'Below Safety' : 'Adequate';

        rows.push({
          materialId: mat.id,
          description: mat.description,
          plantId,
          uom: mat.uom,
          unrestrictedStock,
          qualityStock,
          safetyStock: mat.safetyStock,
          reorderPoint: mat.reorderPoint,
          openPoQty,
          openPrQty,
          salesOrderDemand,
          pirDemand,
          netPosition,
          shortageQty,
          daysOfSupply,
          status,
        });
      }
    }
    return rows;
  };

  const runMrpAndGeneratePrs = (plantFilter?: string, materialFilter?: string): PurchaseRequisition[] => {
    const rows = computeMrpRows(plantFilter, materialFilter);
    const shortages = rows.filter((r) => r.shortageQty > 0);
    const created: PurchaseRequisition[] = [];
    let seedNum = 10004504;
    for (const p of state.purchaseRequisitions) {
      const m = p.id.match(/(\d+)$/);
      if (m && parseInt(m[1], 10) >= seedNum) seedNum = parseInt(m[1], 10) + 1;
    }

    const reqDate = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    for (const row of shortages) {
      const mat = state.materials.find((m) => m.id === row.materialId);
      const pr: PurchaseRequisition = {
        id: `PR-${seedNum++}`,
        materialId: row.materialId,
        qty: row.shortageQty,
        uom: mat?.uom || 'EA',
        plantId: row.plantId,
        slocId: '0001',
        reqDate,
        costCenter: `CC-${row.plantId}-MRP`,
        estimatedPrice: Math.round(row.shortageQty * (mat?.standardPrice || 0)),
        status: 'Created',
        createdBy: 'MRP Engine',
        source: 'MRP Run',
      };
      created.push(pr);
    }

    setState((prev) => ({
      ...prev,
      purchaseRequisitions: [...created, ...prev.purchaseRequisitions],
      lastMrpRunAt: `${todayIso()} ${new Date().toTimeString().slice(0, 5)}`,
    }));

    addToast(
      `MRP Run Completed (${materialFilter && materialFilter !== 'ALL' ? 'MD02' : 'MD01'})`,
      created.length > 0
        ? `Generated ${created.length} Purchase Requisition(s) for net shortages.`
        : 'All materials within net requirements & safety stock.',
      created.length > 0 ? 'info' : 'success'
    );
    return created;
  };

  // QM
  const createInspectionLot = (
    lotInput: Omit<InspectionLot, 'id' | 'resultsRecorded' | 'usageDecision' | 'createdDate'>
  ): InspectionLot => {
    const id = nextDocId(
      'QLOT-',
      state.inspectionLots.map((l) => l.id),
      100294
    );
    const lot: InspectionLot = {
      ...lotInput,
      id,
      createdDate: todayIso(),
      resultsRecorded: Boolean(lotInput.tensileOrSpecResult),
      usageDecision: 'Pending',
    };
    setState((prev) => ({ ...prev, inspectionLots: [lot, ...prev.inspectionLots] }));
    addToast(`Inspection Lot ${id} created (QA01)`, `${lot.materialId} · ${lot.qty} ${lot.uom}`, 'success');
    return lot;
  };

  const recordInspectionResults = (
    lotId: string,
    tensileOrSpecResult: string,
    toleranceCheck: string,
    moistureOrPurity: string
  ) => {
    setState((prev) => ({
      ...prev,
      inspectionLots: prev.inspectionLots.map((l) =>
        l.id === lotId
          ? {
              ...l,
              tensileOrSpecResult,
              toleranceCheck,
              moistureOrPurity,
              resultsRecorded: true,
            }
          : l
      ),
    }));
    addToast(`Inspection results recorded for ${lotId} (QE51N)`, 'Ready for Usage Decision (QA32).', 'success');
  };

  const makeUsageDecision = (lotId: string, decision: 'Accepted - Unrestricted' | 'Rejected - Blocked') => {
    const lot = state.inspectionLots.find((l) => l.id === lotId);
    if (!lot || lot.usageDecision !== 'Pending') return;

    setState((prev) => {
      let nextBalances = prev.stockBalances;
      const bal = nextBalances.find(
        (b) => b.materialId === lot.materialId && b.plantId === lot.plantId && b.slocId === lot.slocId
      );
      if (bal && bal.qualityInspection >= lot.qty) {
        nextBalances = adjustStock(nextBalances, lot.materialId, lot.plantId, lot.slocId, {
          qualityInspection: -lot.qty,
          unrestricted: decision === 'Accepted - Unrestricted' ? lot.qty : 0,
          blocked: decision === 'Rejected - Blocked' ? lot.qty : 0,
        });
      }
      return {
        ...prev,
        stockBalances: nextBalances,
        inspectionLots: prev.inspectionLots.map((l) =>
          l.id === lotId ? { ...l, usageDecision: decision, resultsRecorded: true } : l
        ),
      };
    });

    addToast(
      `Usage Decision posted for ${lotId} (QA32)`,
      decision === 'Accepted - Unrestricted'
        ? `${lot.qty} ${lot.uom} moved to Unrestricted Stock`
        : `${lot.qty} ${lot.uom} moved to Blocked Stock`,
      decision === 'Accepted - Unrestricted' ? 'success' : 'warning'
    );
  };

  const value = useMemo<ErpContextValue>(
    () => ({
      state,
      activeModule,
      activeSubTab,
      activeTCode,
      selectedPlant,
      selectedSloc,
      userRole,
      focusedDocId,
      toasts,
      setSelectedPlant,
      setSelectedSloc,
      setUserRole,
      setFocusedDocId,
      navigateTCode,
      navigateModule,
      dismissToast,
      addToast,
      resetDemoData,
      saveMaterial,
      saveVendor,
      saveCustomer,
      createPr,
      updatePr,
      approvePr,
      convertPrToPo,
      createRfq,
      selectRfqQuote,
      createContract,
      createPo,
      updatePoStatus,
      postGoodsMovement,
      postVendorInvoice,
      releaseBlockedInvoice,
      createPhysicalInventory,
      enterPhysicalCount,
      postPhysicalDifferences,
      createStorageBin,
      createTransferOrder,
      confirmTransferOrder,
      getAvailableAtp,
      createSalesOrder,
      updateSalesOrder,
      createOutboundDelivery,
      updateDeliveryPicking,
      postGoodsIssue,
      createBillingDocument,
      postBillingToAccounting,
      createShipment,
      updateShipmentMilestone,
      upsertPir,
      computeMrpRows,
      runMrpAndGeneratePrs,
      createInspectionLot,
      recordInspectionResults,
      makeUsageDecision,
    }),
    [state, activeModule, activeSubTab, activeTCode, selectedPlant, selectedSloc, userRole, focusedDocId, toasts]
  );

  return <ErpContext.Provider value={value}>{children}</ErpContext.Provider>;
}

export function useErp(): ErpContextValue {
  const ctx = useContext(ErpContext);
  if (!ctx) throw new Error('useErp must be used inside ErpProvider');
  return ctx;
}
