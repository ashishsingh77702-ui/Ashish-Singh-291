import React, { useEffect, useState } from 'react';
import { Check, Eye, GitBranch, Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS } from '../data/seedData';
import { PurchaseOrder, PurchaseRequisition, VendorInvoice } from '../types/erp';
import { formatInr, formatNumber, todayIso } from '../utils/formatters';
import { DocumentFlowDrawer } from './DocumentFlowView';
import {
  FieldLabel,
  FioriDrawer,
  ModuleHeader,
  StatusTag,
  SubTabBar,
  TCodeBadge,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './FioriUi';

export function ProcurementView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    selectedPlant,
    focusedDocId,
    navigateModule,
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
  } = useErp();

  const [flowDocId, setFlowDocId] = useState<string | null>(null);
  const [prDrawerOpen, setPrDrawerOpen] = useState(false);
  const [inspectPr, setInspectPr] = useState<{ pr: PurchaseRequisition; editable: boolean } | null>(null);
  const [prEditQty, setPrEditQty] = useState(1);

  const [convertPrId, setConvertPrId] = useState<string | null>(null);
  const [convertVendorId, setConvertVendorId] = useState(state.vendors[0]?.id || 'VND-2001');
  const [poDrawerOpen, setPoDrawerOpen] = useState(false);
  const [inspectPo, setInspectPo] = useState<PurchaseOrder | null>(null);
  const [inspectInv, setInspectInv] = useState<VendorInvoice | null>(null);
  const [rfqDrawerOpen, setRfqDrawerOpen] = useState(false);
  const [ctrDrawerOpen, setCtrDrawerOpen] = useState(false);

  const [prForm, setPrForm] = useState({
    materialId: state.materials[0]?.id || 'MAT-1001',
    qty: 20,
    plantId: selectedPlant !== 'ALL' ? selectedPlant : '1010',
    slocId: '0001',
    reqDate: todayIso(),
    costCenter: 'CC-1010-MFG',
  });

  const [poForm, setPoForm] = useState({
    vendorId: state.vendors[0]?.id || 'VND-2001',
    plantId: selectedPlant !== 'ALL' ? selectedPlant : '1010',
    slocId: '0001',
    materialId: state.materials[0]?.id || 'MAT-1001',
    orderedQty: 25,
    netPrice: state.materials[0]?.standardPrice || 68500,
    deliveryDate: todayIso(),
    linkedContractId: '',
  });

  const [rfqForm, setRfqForm] = useState({
    materialId: state.materials[0]?.id || 'MAT-1001',
    qty: 50,
    plantId: '1010',
    deadlineDate: todayIso(),
    v1Price: 67500,
    v2Price: 69200,
  });

  const [ctrForm, setCtrForm] = useState({
    vendorId: state.vendors[0]?.id || 'VND-2001',
    materialId: state.materials[0]?.id || 'MAT-1001',
    plantId: '1010',
    targetQty: 200,
    unitPrice: 66900,
    validUntil: '2027-06-30',
  });

  const eligibleGrPos = state.purchaseOrders.filter(
    (p) => p.status === 'Released' || p.status === 'Partially Received'
  );
  const [grPoId, setGrPoId] = useState(eligibleGrPos[0]?.id || state.purchaseOrders[0]?.id || '');
  const selectedGrPo = state.purchaseOrders.find((p) => p.id === grPoId) || eligibleGrPos[0];
  const [grQty, setGrQty] = useState<number>(
    selectedGrPo ? Math.max(1, selectedGrPo.items[0].orderedQty - selectedGrPo.items[0].receivedQty) : 10
  );
  const [grSloc, setGrSloc] = useState(selectedGrPo?.slocId || '0001');
  const [grDest, setGrDest] = useState<'Unrestricted' | 'Quality Inspection'>('Unrestricted');
  const [grBatch, setGrBatch] = useState('');

  const [miroPoId, setMiroPoId] = useState(
    focusedDocId?.startsWith('PO-') ? focusedDocId : state.purchaseOrders[1]?.id || state.purchaseOrders[0]?.id || ''
  );
  const miroPo = state.purchaseOrders.find((p) => p.id === miroPoId);
  const [miroQty, setMiroQty] = useState<number>(miroPo?.items[0]?.receivedQty || 10);
  const [miroAmt, setMiroAmt] = useState<number>(
    (miroPo?.items[0]?.receivedQty || 10) * (miroPo?.items[0]?.netPrice || 1000)
  );

  useEffect(() => {
    if (activeTCode.code === 'ME51N') setPrDrawerOpen(true);
    if ((activeTCode.code === 'ME52N' || activeTCode.code === 'ME53N') && focusedDocId) {
      const pr = state.purchaseRequisitions.find((r) => r.id === focusedDocId);
      if (pr) {
        setInspectPr({ pr, editable: activeTCode.code === 'ME52N' });
        setPrEditQty(pr.qty);
      }
    }
    if (activeTCode.code === 'ME21N') setPoDrawerOpen(true);
    if ((activeTCode.code === 'ME22N' || activeTCode.code === 'ME23N') && focusedDocId) {
      const po = state.purchaseOrders.find((p) => p.id === focusedDocId);
      if (po) setInspectPo(po);
    }
    if (activeTCode.code === 'ME41') setRfqDrawerOpen(true);
    if (activeTCode.code === 'ME31K') setCtrDrawerOpen(true);
    if (activeTCode.code === 'MIRO' && focusedDocId?.startsWith('PO-')) {
      setMiroPoId(focusedDocId);
    }
    if (activeTCode.code === 'MIR4' && focusedDocId) {
      const inv = state.vendorInvoices.find((i) => i.id === focusedDocId);
      if (inv) setInspectInv(inv);
    }
  }, [activeTCode.code, focusedDocId]);

  useEffect(() => {
    if (selectedGrPo) {
      setGrQty(Math.max(1, selectedGrPo.items[0].orderedQty - selectedGrPo.items[0].receivedQty));
      setGrSloc(selectedGrPo.slocId);
    }
  }, [grPoId]);

  useEffect(() => {
    if (miroPo) {
      const pendingInvQty = Math.max(1, miroPo.items[0].receivedQty - miroPo.items[0].invoicedQty);
      setMiroQty(pendingInvQty);
      setMiroAmt(pendingInvQty * miroPo.items[0].netPrice);
    }
  }, [miroPoId]);

  const handleCreatePr = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = state.materials.find((m) => m.id === prForm.materialId);
    createPr({
      materialId: prForm.materialId,
      qty: prForm.qty,
      uom: mat?.uom || 'EA',
      plantId: prForm.plantId,
      slocId: prForm.slocId,
      reqDate: prForm.reqDate,
      costCenter: prForm.costCenter,
      estimatedPrice: Math.round(prForm.qty * (mat?.standardPrice || 1000)),
      createdBy: 'Current User',
      source: 'Manual',
    });
    setPrDrawerOpen(false);
  };

  const handleCreatePo = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = state.materials.find((m) => m.id === poForm.materialId);
    createPo({
      vendorId: poForm.vendorId,
      plantId: poForm.plantId,
      slocId: poForm.slocId,
      docDate: todayIso(),
      linkedContractId: poForm.linkedContractId || undefined,
      items: [
        {
          itemNo: 10,
          materialId: poForm.materialId,
          orderedQty: poForm.orderedQty,
          receivedQty: 0,
          invoicedQty: 0,
          uom: mat?.uom || 'EA',
          netPrice: poForm.netPrice,
          deliveryDate: poForm.deliveryDate,
        },
      ],
    });
    setPoDrawerOpen(false);
  };

  const handlePostGr = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGrPo) return;
    postGoodsMovement({
      movementType: '101',
      materialId: selectedGrPo.items[0].materialId,
      qty: grQty,
      plantId: selectedGrPo.plantId,
      slocId: grSloc,
      batch: grBatch,
      stockDestination: grDest,
      referenceDoc: selectedGrPo.id,
      reasonCode: 'PO Goods Receipt',
    });
  };

  const handlePostMiro = (e: React.FormEvent) => {
    e.preventDefault();
    if (!miroPo) return;
    postVendorInvoice({
      poId: miroPo.id,
      qtyInvoiced: miroQty,
      invoiceAmount: miroAmt,
    });
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Materials Management & Procure-to-Pay (P2P)"
        subtitle="Requisitions (ME51N-ME5A), RFQs & Contracts (ME41/ME47/ME31K), Purchase Orders (ME21N-ME2N), Goods Receipt 101 (MIGO) & Invoice Verification (MIRO/MRBR)."
        actions={
          <>
            <button type="button" onClick={() => setPrDrawerOpen(true)} className={secondaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>New PR (ME51N)</span>
            </button>
            <button type="button" onClick={() => setPoDrawerOpen(true)} className={primaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>Create PO (ME21N)</span>
            </button>
          </>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('procurement', id, tc)}
        tabs={[
          { id: 'requisitions', label: 'Purchase Requisitions', tcode: 'ME5A' },
          { id: 'rfq', label: 'RFQs & Contracts', tcode: 'ME47' },
          { id: 'orders', label: 'Purchase Orders', tcode: 'ME2N' },
          { id: 'gr', label: 'Goods Receipt (101)', tcode: 'MIGO' },
          { id: 'invoices', label: 'Invoice Verification', tcode: 'MIRO' },
        ]}
      />

      {/* PURCHASE REQUISITIONS (ME51N-ME5A) */}
      {activeSubTab === 'requisitions' && (
        <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">PR Number</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Material / Plant</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Qty</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Est. Value</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Req. Date / Source</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEEF2]">
                {state.purchaseRequisitions
                  .filter((p) => selectedPlant === 'ALL' || p.plantId === selectedPlant)
                  .map((pr) => {
                    const mat = state.materials.find((m) => m.id === pr.materialId);
                    return (
                      <tr key={pr.id} className="hover:bg-[#F7F9FB]">
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              setInspectPr({ pr, editable: pr.status !== 'Converted to PO' });
                              setPrEditQty(pr.qty);
                            }}
                            className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            {pr.id}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#32363A]">
                            {pr.materialId} · {mat?.description}
                          </div>
                          <div className="text-[11px] text-[#6A6D70]">
                            Plant {pr.plantId} / SLoc {pr.slocId} · {pr.costCenter}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                          {formatNumber(pr.qty)} {pr.uom}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {formatInr(pr.estimatedPrice)}
                        </td>
                        <td className="px-3 py-2.5 text-[#6A6D70]">
                          <span className="font-mono">{pr.reqDate}</span> · {pr.source || 'Manual'}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusTag
                            label={pr.status}
                            tone={
                              pr.status === 'Converted to PO'
                                ? 'success'
                                : pr.status === 'Approved'
                                ? 'info'
                                : 'warning'
                            }
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          {pr.status === 'Created' && (
                            <button
                              type="button"
                              onClick={() => approvePr(pr.id)}
                              className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                            >
                              Release (ME54N)
                            </button>
                          )}
                          {(pr.status === 'Approved' || pr.status === 'Created') && (
                            <button
                              type="button"
                              onClick={() => setConvertPrId(pr.id)}
                              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
                            >
                              Convert to PO
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFlowDocId(pr.id)}
                            className="inline-flex items-center gap-1 text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>Flow</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* RFQs & OUTLINE CONTRACTS (ME41/ME47/ME31K) */}
      {activeSubTab === 'rfq' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#D9E0E6] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold">Requests for Quotation (ME41 / ME47)</h3>
                <p className="text-[11px] text-[#6A6D70]">Compare supplier quotes &amp; award sourcing</p>
              </div>
              <button type="button" onClick={() => setRfqDrawerOpen(true)} className={secondaryBtnClass}>
                New RFQ (ME41)
              </button>
            </div>
            <div className="space-y-3">
              {state.rfqs.map((rfq) => (
                <div key={rfq.id} className="border border-[#D9E0E6] rounded-sm p-3 bg-[#F7F9FB]">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <span className="font-mono text-xs font-semibold text-[#0A6ED1]">{rfq.id}</span>
                      <span className="text-xs text-[#32363A] ml-2">
                        {rfq.materialId} · {rfq.qty} {rfq.uom}
                      </span>
                    </div>
                    <StatusTag label={rfq.status} tone={rfq.status === 'Awarded' ? 'success' : 'info'} />
                  </div>
                  <div className="space-y-1.5">
                    {rfq.quotes.map((q) => {
                      const vnd = state.vendors.find((v) => v.id === q.vendorId);
                      return (
                        <div
                          key={q.vendorId}
                          className="flex items-center justify-between bg-white border border-[#D9E0E6] rounded-sm px-2.5 py-1.5 text-xs"
                        >
                          <div>
                            <span className="font-medium">{vnd?.name || q.vendorId}</span>
                            <span className="text-[11px] text-[#6A6D70] ml-2 font-mono">
                              {formatInr(q.unitPrice)} / {rfq.uom} · {q.leadTimeDays}d · {q.incoterms}
                            </span>
                          </div>
                          {q.selected ? (
                            <StatusTag label="Awarded" tone="success" />
                          ) : (
                            <button
                              type="button"
                              onClick={() => selectRfqQuote(rfq.id, q.vendorId)}
                              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
                            >
                              Award Quote
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#D9E0E6] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold">Outline Purchase Contracts (ME31K)</h3>
                <p className="text-[11px] text-[#6A6D70]">Long-term rate &amp; quantity agreements</p>
              </div>
              <button type="button" onClick={() => setCtrDrawerOpen(true)} className={secondaryBtnClass}>
                New Contract (ME31K)
              </button>
            </div>
            <div className="space-y-2.5">
              {state.contracts.map((c) => {
                const vnd = state.vendors.find((v) => v.id === c.vendorId);
                const pct = Math.min(100, Math.round((c.releasedQty / Math.max(1, c.targetQty)) * 100));
                return (
                  <div key={c.id} className="border border-[#D9E0E6] rounded-sm p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-[#0A6ED1]">{c.id}</span>
                      <StatusTag
                        label={c.status}
                        tone={c.status === 'Active' ? 'success' : 'warning'}
                      />
                    </div>
                    <div className="text-xs font-medium mt-1">
                      {vnd?.name} · {c.materialId}
                    </div>
                    <div className="text-[11px] text-[#6A6D70] font-mono mt-1">
                      Rate: {formatInr(c.unitPrice)} · Valid until {c.validUntil}
                    </div>
                    <div className="mt-2">
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span>Released: {formatNumber(c.releasedQty)}</span>
                        <span>Target: {formatNumber(c.targetQty)}</span>
                      </div>
                      <div className="h-1.5 bg-[#EFF4F9] rounded-sm overflow-hidden">
                        <div className="h-full bg-[#0A6ED1]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* PURCHASE ORDERS (ME21N-ME2N) */}
      {activeSubTab === 'orders' && (
        <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">PO Number</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Vendor &amp; Material</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Ord / Rec / Inv</th>
                  <th className="px-3 py-2.5 text-right font-semibold">PO Value (INR)</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Delivery Date</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEEF2]">
                {state.purchaseOrders
                  .filter((p) => selectedPlant === 'ALL' || p.plantId === selectedPlant)
                  .map((po) => {
                    const vnd = state.vendors.find((v) => v.id === po.vendorId);
                    const item = po.items[0];
                    const totalVal = po.items.reduce((s, i) => s + i.orderedQty * i.netPrice, 0);
                    return (
                      <tr key={po.id} className="hover:bg-[#F7F9FB]">
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => setInspectPo(po)}
                            className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            {po.id}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#32363A]">{vnd?.name || po.vendorId}</div>
                          <div className="text-[11px] text-[#6A6D70] font-mono">
                            {item?.materialId} · Plant {po.plantId}/{po.slocId}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {item?.orderedQty} / {item?.receivedQty} / {item?.invoicedQty} {item?.uom}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                          {formatInr(totalVal)}
                        </td>
                        <td className="px-3 py-2.5 font-mono">{item?.deliveryDate}</td>
                        <td className="px-3 py-2.5">
                          <StatusTag
                            label={po.status}
                            tone={
                              po.status === 'Invoiced' || po.status === 'Fully Received'
                                ? 'success'
                                : po.status === 'Pending Release'
                                ? 'warning'
                                : 'info'
                            }
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          {po.status === 'Pending Release' && (
                            <button
                              type="button"
                              onClick={() => updatePoStatus(po.id, 'Released')}
                              className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                            >
                              Release (ME29N)
                            </button>
                          )}
                          {(po.status === 'Released' || po.status === 'Partially Received') && (
                            <button
                              type="button"
                              onClick={() => {
                                setGrPoId(po.id);
                                navigateModule('procurement', 'gr', 'MIGO');
                              }}
                              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
                            >
                              Post GR
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFlowDocId(po.id)}
                            className="inline-flex items-center gap-1 text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
                          >
                            <GitBranch className="w-3.5 h-3.5" />
                            <span>Flow</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* GOODS RECEIPT (MIGO 101) */}
      {activeSubTab === 'gr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handlePostGr} className="bg-white border border-[#D9E0E6] rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9ED]">
              <div>
                <h3 className="text-sm font-semibold">Goods Receipt for Purchase Order</h3>
                <p className="text-[11px] text-[#6A6D70]">Movement Type 101 · Updates Stock &amp; PO History</p>
              </div>
              <TCodeBadge code="MIGO 101" />
            </div>

            <div>
              <FieldLabel label="Reference Purchase Order" required />
              <select value={grPoId} onChange={(e) => setGrPoId(e.target.value)} className={inputClass}>
                {state.purchaseOrders.map((po) => (
                  <option key={po.id} value={po.id}>
                    {po.id} · {po.items[0]?.materialId} (Open:{' '}
                    {Math.max(0, (po.items[0]?.orderedQty || 0) - (po.items[0]?.receivedQty || 0))}{' '}
                    {po.items[0]?.uom}) · {po.status}
                  </option>
                ))}
              </select>
            </div>

            {selectedGrPo && (
              <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm text-xs space-y-1">
                <div className="font-medium">
                  Material: <span className="font-mono">{selectedGrPo.items[0].materialId}</span> · Plant{' '}
                  <span className="font-mono">{selectedGrPo.plantId}</span>
                </div>
                <div className="text-[#6A6D70]">
                  Ordered: {selectedGrPo.items[0].orderedQty} · Already Received:{' '}
                  {selectedGrPo.items[0].receivedQty} {selectedGrPo.items[0].uom}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Receipt Quantity" required />
                <input
                  type="number"
                  min={1}
                  required
                  value={grQty}
                  onChange={(e) => setGrQty(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Storage Location" />
                <input
                  type="text"
                  value={grSloc}
                  onChange={(e) => setGrSloc(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Stock Destination" />
                <select
                  value={grDest}
                  onChange={(e) => setGrDest(e.target.value as 'Unrestricted' | 'Quality Inspection')}
                  className={inputClass}
                >
                  <option value="Unrestricted">Unrestricted Use</option>
                  <option value="Quality Inspection">Quality Inspection (Auto-Create Lot)</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Batch / Lot Number" />
                <input
                  type="text"
                  value={grBatch}
                  onChange={(e) => setGrBatch(e.target.value)}
                  placeholder="Auto-generated if blank"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" className={primaryBtnClass} disabled={!selectedGrPo}>
                <Check className="w-3.5 h-3.5" />
                <span>Post Goods Receipt (101)</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#D9E0E6] rounded-md p-5">
            <h3 className="text-sm font-semibold mb-3">Recent Goods Receipts (Movement 101)</h3>
            <div className="divide-y divide-[#EBEEF2]">
              {state.materialDocuments
                .filter((m) => m.movementType === '101')
                .slice(0, 6)
                .map((doc) => (
                  <div key={doc.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold text-[#0A6ED1]">{doc.id}</div>
                      <div className="text-[11px] text-[#6A6D70]">
                        PO {doc.referenceDoc} · {doc.materialId} · Batch {doc.batch}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono tabular-nums font-medium">
                        +{doc.qty} {doc.uom}
                      </div>
                      <StatusTag
                        label={doc.stockDestination}
                        tone={doc.stockDestination === 'Unrestricted' ? 'success' : 'warning'}
                      />
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* LOGISTICS INVOICE VERIFICATION (MIRO / MIR4 / MRBR) */}
      {activeSubTab === 'invoices' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handlePostMiro} className="bg-white border border-[#D9E0E6] rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E9ED]">
              <div>
                <h3 className="text-sm font-semibold">3-Way Invoice Match</h3>
                <p className="text-[11px] text-[#6A6D70]">PO vs GR vs Vendor Invoice</p>
              </div>
              <TCodeBadge code="MIRO" />
            </div>

            <div>
              <FieldLabel label="Purchase Order" required />
              <select value={miroPoId} onChange={(e) => setMiroPoId(e.target.value)} className={inputClass}>
                {state.purchaseOrders.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · Rec: {p.items[0]?.receivedQty} {p.items[0]?.uom}
                  </option>
                ))}
              </select>
            </div>

            {miroPo && (
              <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm text-xs space-y-1 font-mono">
                <div>PO Price: {formatInr(miroPo.items[0].netPrice)} / {miroPo.items[0].uom}</div>
                <div>GR Qty: {miroPo.items[0].receivedQty} · Invoiced: {miroPo.items[0].invoicedQty}</div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Invoice Qty" required />
                <input
                  type="number"
                  min={1}
                  value={miroQty}
                  onChange={(e) => setMiroQty(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Vendor Invoice Amt (INR)" required />
                <input
                  type="number"
                  min={1}
                  value={miroAmt}
                  onChange={(e) => setMiroAmt(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <button type="submit" className={`${primaryBtnClass} w-full`}>
              Simulate &amp; Post Invoice (MIRO)
            </button>
          </form>

          <div className="lg:col-span-2 bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
            <div className="px-4 py-3 border-b border-[#E5E9ED] flex items-center justify-between">
              <h3 className="text-sm font-semibold">Incoming Invoices &amp; Blocked Queue (MIR4 / MRBR)</h3>
              <TCodeBadge code="MRBR" />
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold">Invoice #</th>
                    <th className="px-3 py-2 text-left font-semibold">PO #</th>
                    <th className="px-3 py-2 text-right font-semibold">Billed vs Expected</th>
                    <th className="px-3 py-2 text-left font-semibold">3-Way Variance</th>
                    <th className="px-3 py-2 text-left font-semibold">Status</th>
                    <th className="px-3 py-2 text-right font-semibold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEEF2]">
                  {state.vendorInvoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-[#F7F9FB]">
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => setInspectInv(inv)}
                          className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                        >
                          {inv.id}
                        </button>
                      </td>
                      <td className="px-3 py-2.5 font-mono">{inv.poId}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatInr(inv.invoiceAmount)} / {formatInr(inv.expectedAmount)}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={inv.varianceType}
                          tone={inv.varianceType === 'Matched' ? 'success' : 'warning'}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={inv.status}
                          tone={inv.status === 'Blocked for Payment' ? 'danger' : 'success'}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                        {inv.status === 'Blocked for Payment' && (
                          <button
                            type="button"
                            onClick={() => releaseBlockedInvoice(inv.id)}
                            className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                          >
                            Release (MRBR)
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setInspectInv(inv)}
                          className="inline-flex items-center gap-1 text-[#0A6ED1] hover:underline cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>MIR4</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setFlowDocId(inv.id)}
                          className="text-xs text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
                        >
                          Flow
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* CREATE PR DRAWER */}
      <FioriDrawer open={prDrawerOpen} title="Create Purchase Requisition" tcode="ME51N" onClose={() => setPrDrawerOpen(false)}>
        <form onSubmit={handleCreatePr} className="space-y-4">
          <div>
            <FieldLabel label="Material" required />
            <select
              value={prForm.materialId}
              onChange={(e) => setPrForm({ ...prForm, materialId: e.target.value })}
              className={inputClass}
            >
              {state.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.description} ({m.uom})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Quantity" required />
              <input
                type="number"
                min={1}
                value={prForm.qty}
                onChange={(e) => setPrForm({ ...prForm, qty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Plant" />
              <select
                value={prForm.plantId}
                onChange={(e) => setPrForm({ ...prForm, plantId: e.target.value })}
                className={inputClass}
              >
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.city}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Delivery Date" />
              <input
                type="date"
                value={prForm.reqDate}
                onChange={(e) => setPrForm({ ...prForm, reqDate: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Cost Center" />
              <input
                type="text"
                value={prForm.costCenter}
                onChange={(e) => setPrForm({ ...prForm, costCenter: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setPrDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Requisition
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* INSPECT / EDIT PR DRAWER (ME52N / ME53N) */}
      <FioriDrawer
        open={Boolean(inspectPr)}
        title={`Purchase Requisition: ${inspectPr?.pr.id || ''}`}
        tcode={inspectPr?.editable ? 'ME52N' : 'ME53N'}
        onClose={() => setInspectPr(null)}
      >
        {inspectPr && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm space-y-1">
              <div className="font-semibold">Material: {inspectPr.pr.materialId}</div>
              <div className="font-mono text-[#6A6D70]">
                Plant {inspectPr.pr.plantId} / SLoc {inspectPr.pr.slocId} · Status: {inspectPr.pr.status}
              </div>
            </div>
            <div>
              <FieldLabel label="Requisition Quantity" />
              <input
                type="number"
                min={1}
                disabled={!inspectPr.editable}
                value={prEditQty}
                onChange={(e) => setPrEditQty(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
              <button type="button" onClick={() => setInspectPr(null)} className={secondaryBtnClass}>
                Close
              </button>
              {inspectPr.editable && (
                <button
                  type="button"
                  onClick={() => {
                    const mat = state.materials.find((m) => m.id === inspectPr.pr.materialId);
                    updatePr(inspectPr.pr.id, {
                      qty: prEditQty,
                      estimatedPrice: Math.round(prEditQty * (mat?.standardPrice || 1000)),
                    });
                    setInspectPr(null);
                  }}
                  className={primaryBtnClass}
                >
                  Save PR (ME52N)
                </button>
              )}
            </div>
          </div>
        )}
      </FioriDrawer>

      {/* CONVERT PR TO PO DRAWER */}
      <FioriDrawer
        open={Boolean(convertPrId)}
        title={`Convert ${convertPrId} to Purchase Order`}
        tcode="ME21N"
        onClose={() => setConvertPrId(null)}
      >
        <div className="space-y-4">
          <div>
            <FieldLabel label="Select Vendor" required />
            <select value={convertVendorId} onChange={(e) => setConvertVendorId(e.target.value)} className={inputClass}>
              {state.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.name} ({v.incoterms})
                </option>
              ))}
            </select>
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setConvertPrId(null)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (convertPrId) convertPrToPo(convertPrId, convertVendorId);
                setConvertPrId(null);
              }}
              className={primaryBtnClass}
            >
              Generate Purchase Order
            </button>
          </div>
        </div>
      </FioriDrawer>

      {/* CREATE PO DRAWER */}
      <FioriDrawer open={poDrawerOpen} title="Create Purchase Order" tcode="ME21N" onClose={() => setPoDrawerOpen(false)}>
        <form onSubmit={handleCreatePo} className="space-y-4">
          <div>
            <FieldLabel label="Vendor" required />
            <select
              value={poForm.vendorId}
              onChange={(e) => setPoForm({ ...poForm, vendorId: e.target.value })}
              className={inputClass}
            >
              {state.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel label="Material" required />
            <select
              value={poForm.materialId}
              onChange={(e) => {
                const mat = state.materials.find((m) => m.id === e.target.value);
                setPoForm({
                  ...poForm,
                  materialId: e.target.value,
                  netPrice: mat?.standardPrice || poForm.netPrice,
                });
              }}
              className={inputClass}
            >
              {state.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.description}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Order Quantity" required />
              <input
                type="number"
                min={1}
                value={poForm.orderedQty}
                onChange={(e) => setPoForm({ ...poForm, orderedQty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Net Price (INR)" required />
              <input
                type="number"
                min={1}
                value={poForm.netPrice}
                onChange={(e) => setPoForm({ ...poForm, netPrice: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Plant" />
              <select
                value={poForm.plantId}
                onChange={(e) => setPoForm({ ...poForm, plantId: e.target.value })}
                className={inputClass}
              >
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="SLoc" />
              <input
                type="text"
                value={poForm.slocId}
                onChange={(e) => setPoForm({ ...poForm, slocId: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Delivery Date" />
              <input
                type="date"
                value={poForm.deliveryDate}
                onChange={(e) => setPoForm({ ...poForm, deliveryDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setPoDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Purchase Order
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* DISPLAY PO DRAWER (ME23N) */}
      <FioriDrawer
        open={Boolean(inspectPo)}
        title={`Display Purchase Order: ${inspectPo?.id || ''}`}
        tcode="ME23N"
        onClose={() => setInspectPo(null)}
      >
        {inspectPo && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm space-y-1">
              <div className="font-semibold">
                Vendor: {state.vendors.find((v) => v.id === inspectPo.vendorId)?.name}
              </div>
              <div className="font-mono text-[#6A6D70]">
                Plant {inspectPo.plantId} / SLoc {inspectPo.slocId} · Doc Date {inspectPo.docDate}
              </div>
              <div className="font-mono text-[#6A6D70]">Status: {inspectPo.status}</div>
            </div>
            <div className="border border-[#D9E0E6] rounded-sm divide-y divide-[#EBEEF2]">
              {inspectPo.items.map((it) => (
                <div key={it.itemNo} className="p-3 space-y-1">
                  <div className="font-mono font-semibold text-[#0A6ED1]">
                    Item {it.itemNo} · {it.materialId}
                  </div>
                  <div className="font-mono text-[#32363A]">
                    Ordered: {it.orderedQty} · Received: {it.receivedQty} · Invoiced: {it.invoicedQty} {it.uom}
                  </div>
                  <div className="font-mono text-[#6A6D70]">
                    Unit Price: {formatInr(it.netPrice)} · Line Total: {formatInr(it.orderedQty * it.netPrice)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </FioriDrawer>

      {/* DISPLAY VENDOR INVOICE DRAWER (MIR4) */}
      <FioriDrawer
        open={Boolean(inspectInv)}
        title={`Vendor Invoice: ${inspectInv?.id || ''}`}
        tcode="MIR4"
        onClose={() => setInspectInv(null)}
      >
        {inspectInv && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm space-y-1">
              <div className="font-semibold">
                Vendor: {state.vendors.find((v) => v.id === inspectInv.vendorId)?.name}
              </div>
              <div className="font-mono text-[#6A6D70]">
                PO: {inspectInv.poId} · Invoice Date: {inspectInv.invoiceDate}
              </div>
            </div>
            <div className="border border-[#D9E0E6] rounded-sm divide-y divide-[#EBEEF2]">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-[#6A6D70]">Quantity Invoiced</span>
                <span className="font-mono">{inspectInv.qtyInvoiced}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-[#6A6D70]">Expected PO Amount</span>
                <span className="font-mono">{formatInr(inspectInv.expectedAmount)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5 font-semibold">
                <span>Billed Amount</span>
                <span className="font-mono text-[#0A6ED1]">{formatInr(inspectInv.invoiceAmount)}</span>
              </div>
            </div>
          </div>
        )}
      </FioriDrawer>

      {/* CREATE RFQ DRAWER */}
      <FioriDrawer open={rfqDrawerOpen} title="Create Request for Quotation" tcode="ME41" onClose={() => setRfqDrawerOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = state.materials.find((m) => m.id === rfqForm.materialId);
            createRfq({
              materialId: rfqForm.materialId,
              qty: rfqForm.qty,
              uom: mat?.uom || 'EA',
              plantId: rfqForm.plantId,
              deadlineDate: rfqForm.deadlineDate,
              quotes: [
                { vendorId: 'VND-2001', unitPrice: rfqForm.v1Price, leadTimeDays: 5, incoterms: 'DDP', selected: false },
                { vendorId: 'VND-2002', unitPrice: rfqForm.v2Price, leadTimeDays: 7, incoterms: 'EXW', selected: false },
              ],
            });
            setRfqDrawerOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel label="Material" />
            <select
              value={rfqForm.materialId}
              onChange={(e) => setRfqForm({ ...rfqForm, materialId: e.target.value })}
              className={inputClass}
            >
              {state.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.description}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Quantity" />
              <input
                type="number"
                value={rfqForm.qty}
                onChange={(e) => setRfqForm({ ...rfqForm, qty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Quote Deadline" />
              <input
                type="date"
                value={rfqForm.deadlineDate}
                onChange={(e) => setRfqForm({ ...rfqForm, deadlineDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Quote: Tata Steel (INR)" />
              <input
                type="number"
                value={rfqForm.v1Price}
                onChange={(e) => setRfqForm({ ...rfqForm, v1Price: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Quote: Bharat Forge (INR)" />
              <input
                type="number"
                value={rfqForm.v2Price}
                onChange={(e) => setRfqForm({ ...rfqForm, v2Price: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setRfqDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Issue RFQ
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* CREATE CONTRACT DRAWER */}
      <FioriDrawer open={ctrDrawerOpen} title="Create Outline Contract" tcode="ME31K" onClose={() => setCtrDrawerOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createContract(ctrForm);
            setCtrDrawerOpen(false);
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel label="Vendor" />
            <select value={ctrForm.vendorId} onChange={(e) => setCtrForm({ ...ctrForm, vendorId: e.target.value })} className={inputClass}>
              {state.vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.id} · {v.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <FieldLabel label="Material" />
            <select value={ctrForm.materialId} onChange={(e) => setCtrForm({ ...ctrForm, materialId: e.target.value })} className={inputClass}>
              {state.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.description}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Target Quantity" />
              <input
                type="number"
                value={ctrForm.targetQty}
                onChange={(e) => setCtrForm({ ...ctrForm, targetQty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Contract Price (INR)" />
              <input
                type="number"
                value={ctrForm.unitPrice}
                onChange={(e) => setCtrForm({ ...ctrForm, unitPrice: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setCtrDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Contract
            </button>
          </div>
        </form>
      </FioriDrawer>

      <DocumentFlowDrawer docId={flowDocId} onClose={() => setFlowDocId(null)} />
    </div>
  );
}
