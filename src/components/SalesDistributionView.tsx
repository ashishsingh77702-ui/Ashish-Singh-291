import React, { useEffect, useState } from 'react';
import { CheckCircle2, Eye, GitBranch, Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS } from '../data/seedData';
import { BillingDocument, OutboundDelivery, SalesOrder } from '../types/erp';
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

export function SalesDistributionView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    selectedPlant,
    focusedDocId,
    navigateModule,
    getAvailableAtp,
    createSalesOrder,
    updateSalesOrder,
    createOutboundDelivery,
    updateDeliveryPicking,
    postGoodsIssue,
    createBillingDocument,
    postBillingToAccounting,
  } = useErp();

  const [flowDocId, setFlowDocId] = useState<string | null>(null);
  const [soDrawerOpen, setSoDrawerOpen] = useState(false);
  const [inspectSo, setInspectSo] = useState<{ so: SalesOrder; editable: boolean } | null>(null);
  const [soEditQty, setSoEditQty] = useState(1);
  const [soEditDate, setSoEditDate] = useState('');

  const [vl01DrawerOpen, setVl01DrawerOpen] = useState(false);
  const [vl01SoId, setVl01SoId] = useState('');
  const [vl01Vehicle, setVl01Vehicle] = useState('MH-14-GL-9012');

  const [delDrawer, setDelDrawer] = useState<{ del: OutboundDelivery; readonly: boolean } | null>(null);
  const [inspectBill, setInspectBill] = useState<BillingDocument | null>(null);

  const [soForm, setSoForm] = useState({
    customerId: state.customers[0]?.id || 'CUS-3001',
    plantId: selectedPlant !== 'ALL' ? selectedPlant : '1020',
    materialId: state.materials[5]?.id || 'MAT-1006',
    orderQty: 12,
    netPrice: 51500,
    reqDeliveryDate: todayIso(),
  });

  const [pickForm, setPickForm] = useState({
    pickedQty: 0,
    packedQty: 0,
    vehicleNumber: '',
    complianceChecked: false,
  });

  const ordersDueForDelivery = state.salesOrders.filter((so) => {
    const ordered = so.items[0]?.orderQty || 0;
    const delivered = so.items[0]?.deliveredQty || 0;
    const hasOpenDel = state.outboundDeliveries.some(
      (d) => d.soId === so.id && d.pgiStatus !== 'PGI Posted'
    );
    return ordered > delivered && !hasOpenDel;
  });

  const deliveriesDueForBilling = state.outboundDeliveries.filter(
    (d) =>
      d.pgiStatus === 'PGI Posted' &&
      !state.billingDocuments.some((b) => b.deliveryId === d.id)
  );

  useEffect(() => {
    if (activeTCode.code === 'VA01') setSoDrawerOpen(true);
    if ((activeTCode.code === 'VA02' || activeTCode.code === 'VA03') && focusedDocId) {
      const found = state.salesOrders.find((s) => s.id === focusedDocId);
      if (found) openSoInspectDrawer(found, activeTCode.code === 'VA02');
    }
    if (activeTCode.code === 'VL01N') {
      if (ordersDueForDelivery[0]) setVl01SoId(ordersDueForDelivery[0].id);
      setVl01DrawerOpen(true);
    }
    if (activeTCode.code === 'VL02N') {
      const target =
        (focusedDocId && state.outboundDeliveries.find((d) => d.id === focusedDocId)) ||
        state.outboundDeliveries.find((d) => d.pgiStatus !== 'PGI Posted');
      if (target) openDeliveryPickDrawer(target, target.pgiStatus === 'PGI Posted');
    }
    if (activeTCode.code === 'VL03N' && focusedDocId) {
      const target = state.outboundDeliveries.find((d) => d.id === focusedDocId);
      if (target) openDeliveryPickDrawer(target, true);
    }
    if (activeTCode.code === 'VF03' && focusedDocId) {
      const b = state.billingDocuments.find((x) => x.id === focusedDocId);
      if (b) setInspectBill(b);
    }
  }, [activeTCode.code, focusedDocId]);

  const openSoInspectDrawer = (so: SalesOrder, editable: boolean) => {
    setInspectSo({ so, editable });
    setSoEditQty(so.items[0]?.orderQty || 1);
    setSoEditDate(so.reqDeliveryDate);
  };

  const openDeliveryPickDrawer = (del: OutboundDelivery, readonly = false) => {
    setDelDrawer({ del, readonly });
    setPickForm({
      pickedQty: del.pickedQty || del.deliveryQty,
      packedQty: del.packedQty || del.deliveryQty,
      vehicleNumber: del.vehicleNumber,
      complianceChecked: del.complianceChecked,
    });
  };

  const atpQtyForSoForm = getAvailableAtp(soForm.materialId, soForm.plantId);

  const handleCreateSo = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = state.materials.find((m) => m.id === soForm.materialId);
    const confirmedAtpQty = Math.min(soForm.orderQty, atpQtyForSoForm);
    createSalesOrder({
      customerId: soForm.customerId,
      plantId: soForm.plantId,
      docDate: todayIso(),
      reqDeliveryDate: soForm.reqDeliveryDate,
      items: [
        {
          itemNo: 10,
          materialId: soForm.materialId,
          orderQty: soForm.orderQty,
          confirmedAtpQty,
          deliveredQty: 0,
          uom: mat?.uom || 'EA',
          netPrice: soForm.netPrice,
        },
      ],
    });
    setSoDrawerOpen(false);
  };

  const handleSaveSoEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectSo) return;
    const so = inspectSo.so;
    const item = so.items[0];
    const avail = getAvailableAtp(item.materialId, so.plantId) + item.confirmedAtpQty;
    const confirmedAtpQty = Math.min(soEditQty, avail);
    updateSalesOrder(so.id, {
      reqDeliveryDate: soEditDate,
      status: confirmedAtpQty >= soEditQty ? 'Confirmed' : 'Open',
      items: [
        {
          ...item,
          orderQty: soEditQty,
          confirmedAtpQty,
        },
      ],
    });
    setInspectSo(null);
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Sales & Distribution (SD) — Order-to-Cash"
        subtitle="Sales Orders (VA01-VA05), ATP Check (CO09), Outbound Delivery & PGI 601 (VL01N-VL10B) & GST Billing (VF01-VF04)."
        actions={
          <>
            {ordersDueForDelivery.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setVl01SoId(ordersDueForDelivery[0].id);
                  setVl01DrawerOpen(true);
                }}
                className={secondaryBtnClass}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Delivery (VL01N)</span>
              </button>
            )}
            <button type="button" onClick={() => setSoDrawerOpen(true)} className={primaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>Create Sales Order (VA01)</span>
            </button>
          </>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('sales-distribution', id, tc)}
        tabs={[
          { id: 'orders', label: 'Sales Orders', tcode: 'VA05' },
          { id: 'atp', label: 'ATP Availability', tcode: 'CO09' },
          { id: 'deliveries', label: 'Outbound Deliveries', tcode: 'VL06O' },
          { id: 'billing', label: 'Customer Billing', tcode: 'VF04' },
        ]}
      />

      {/* SALES ORDERS (VA01-VA05) */}
      {activeSubTab === 'orders' && (
        <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-semibold">Sales Order</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Customer &amp; Material</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Ord / ATP / Del</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Order Value (INR)</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Req. Del Date</th>
                  <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                  <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEEF2]">
                {state.salesOrders
                  .filter((so) => selectedPlant === 'ALL' || so.plantId === selectedPlant)
                  .map((so) => {
                    const cus = state.customers.find((c) => c.id === so.customerId);
                    const it = so.items[0];
                    const val = so.items.reduce((s, x) => s + x.orderQty * x.netPrice, 0);
                    const canDeliver =
                      (it?.orderQty || 0) > (it?.deliveredQty || 0) &&
                      !state.outboundDeliveries.some(
                        (d) => d.soId === so.id && d.pgiStatus !== 'PGI Posted'
                      );
                    return (
                      <tr key={so.id} className="hover:bg-[#F7F9FB]">
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => openSoInspectDrawer(so, false)}
                            className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            {so.id}
                          </button>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="font-medium text-[#32363A]">{cus?.name || so.customerId}</div>
                          <div className="text-[11px] text-[#6A6D70] font-mono">
                            {it?.materialId} · Plant {so.plantId}
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {it?.orderQty} / {it?.confirmedAtpQty} / {it?.deliveredQty} {it?.uom}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                          {formatInr(val)}
                        </td>
                        <td className="px-3 py-2.5 font-mono">{so.reqDeliveryDate}</td>
                        <td className="px-3 py-2.5">
                          <StatusTag
                            label={so.status}
                            tone={
                              so.status === 'Billed' || so.status === 'Delivered'
                                ? 'success'
                                : so.status === 'Confirmed'
                                ? 'info'
                                : 'warning'
                            }
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openSoInspectDrawer(so, !['Delivered', 'Billed'].includes(so.status))}
                            className="text-xs font-medium text-[#32363A] hover:text-[#0A6ED1] cursor-pointer"
                          >
                            {['Delivered', 'Billed'].includes(so.status) ? 'VA03' : 'VA02'}
                          </button>
                          {canDeliver && (
                            <button
                              type="button"
                              onClick={() => {
                                createOutboundDelivery(so.id, 'MH-14-GL-9012');
                                navigateModule('sales-distribution', 'deliveries', 'VL02N');
                              }}
                              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
                            >
                              Deliver (VL01N)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFlowDocId(so.id)}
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

      {/* CO09 AVAILABILITY OVERVIEW / ATP */}
      {activeSubTab === 'atp' && (
        <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E9ED] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Available-to-Promise (ATP) Check</h3>
              <p className="text-[11px] text-[#6A6D70]">Unrestricted Stock minus Open Sales Order Commitments</p>
            </div>
            <TCodeBadge code="CO09" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                <tr>
                  <th className="px-3 py-2 text-left font-semibold">Material</th>
                  <th className="px-3 py-2 text-left font-semibold">Plant</th>
                  <th className="px-3 py-2 text-right font-semibold">Unrestricted</th>
                  <th className="px-3 py-2 text-right font-semibold">Committed SO</th>
                  <th className="px-3 py-2 text-right font-semibold">Net ATP Available</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EBEEF2]">
                {state.materials.flatMap((m) =>
                  m.plants.map((pId) => {
                    const unres = state.stockBalances
                      .filter((b) => b.materialId === m.id && b.plantId === pId)
                      .reduce((s, b) => s + b.unrestricted, 0);
                    const atp = getAvailableAtp(m.id, pId);
                    const committed = Math.max(0, unres - atp);
                    return (
                      <tr key={`${m.id}-${pId}`} className="hover:bg-[#F7F9FB]">
                        <td className="px-3 py-2 font-mono font-medium">
                          {m.id} · <span className="font-sans text-[#6A6D70]">{m.description}</span>
                        </td>
                        <td className="px-3 py-2 font-mono">{pId}</td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums">
                          {formatNumber(unres)} {m.uom}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums text-[#E9730C]">
                          {formatNumber(committed)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono tabular-nums font-semibold text-[#107E3E]">
                          {formatNumber(atp)} {m.uom}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* OUTBOUND DELIVERIES (VL01N / VL02N / VL03N / VL06O / VL10B) */}
      {activeSubTab === 'deliveries' && (
        <div className="space-y-4">
          {ordersDueForDelivery.length > 0 && (
            <div className="bg-white border border-[#D9E0E6] rounded-md p-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold text-[#32363A]">Sales Orders Due for Delivery (VL10B)</h3>
                <TCodeBadge code="VL10B" />
              </div>
              <div className="flex flex-wrap gap-2">
                {ordersDueForDelivery.map((so) => (
                  <button
                    key={so.id}
                    type="button"
                    onClick={() => createOutboundDelivery(so.id, 'TN-01-LCV-3302')}
                    className={secondaryBtnClass}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span className="font-mono">{so.id}</span>
                    <span className="text-[#6A6D70]">
                      ({so.items[0]?.orderQty} {so.items[0]?.uom})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold">Delivery #</th>
                    <th className="px-3 py-2.5 text-left font-semibold">SO / Material</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Del / Pick / Pack</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Vehicle &amp; Shp Pt</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Compliance Gate</th>
                    <th className="px-3 py-2.5 text-left font-semibold">PGI Status</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEEF2]">
                  {state.outboundDeliveries.map((del) => (
                    <tr key={del.id} className="hover:bg-[#F7F9FB]">
                      <td className="px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => openDeliveryPickDrawer(del, del.pgiStatus === 'PGI Posted')}
                          className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                        >
                          {del.id}
                        </button>
                      </td>
                      <td className="px-3 py-2.5">
                        <div className="font-mono font-medium">
                          {del.soId} · {del.materialId}
                        </div>
                        <div className="text-[11px] text-[#6A6D70]">
                          Plant {del.plantId}/{del.slocId}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {del.deliveryQty} / {del.pickedQty} / {del.packedQty} {del.uom}
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {del.vehicleNumber} · {del.shippingPoint}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={del.complianceChecked ? 'Cleared' : 'Pending Check'}
                          tone={del.complianceChecked ? 'success' : 'warning'}
                        />
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={del.pgiStatus}
                          tone={del.pgiStatus === 'PGI Posted' ? 'success' : 'warning'}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                        {del.pgiStatus !== 'PGI Posted' ? (
                          <button
                            type="button"
                            onClick={() => openDeliveryPickDrawer(del, false)}
                            className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            Pick/PGI (VL02N)
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openDeliveryPickDrawer(del, true)}
                            className="text-xs font-medium text-[#32363A] hover:text-[#0A6ED1] cursor-pointer"
                          >
                            VL03N
                          </button>
                        )}
                        {del.pgiStatus === 'PGI Posted' &&
                          !state.billingDocuments.some((b) => b.deliveryId === del.id) && (
                            <button
                              type="button"
                              onClick={() => {
                                createBillingDocument(del.id);
                                navigateModule('sales-distribution', 'billing', 'VF04');
                              }}
                              className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                            >
                              Bill (VF01)
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setFlowDocId(del.id)}
                          className="inline-flex items-center gap-1 text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                          <span>Flow</span>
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

      {/* CUSTOMER BILLING (VF01 - VF04) */}
      {activeSubTab === 'billing' && (
        <div className="space-y-4">
          {deliveriesDueForBilling.length > 0 && (
            <div className="bg-white border border-[#D9E0E6] rounded-md p-4">
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-xs font-semibold text-[#32363A]">Billing Due List (VF04)</h3>
                <TCodeBadge code="VF04" />
              </div>
              <div className="flex flex-wrap gap-2">
                {deliveriesDueForBilling.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => createBillingDocument(d.id)}
                    className={primaryBtnClass}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Generate GST Invoice for {d.id} (VF01)</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#EFF4F9] text-[#354A5F] border-b border-[#D9E0E6]">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-semibold">Billing Doc #</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Delivery / SO</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Customer</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Net Value</th>
                    <th className="px-3 py-2.5 text-right font-semibold">GST (18%)</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Total Invoice</th>
                    <th className="px-3 py-2.5 text-left font-semibold">Status</th>
                    <th className="px-3 py-2.5 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBEEF2]">
                  {state.billingDocuments.map((b) => {
                    const cus = state.customers.find((c) => c.id === b.customerId);
                    return (
                      <tr key={b.id} className="hover:bg-[#F7F9FB]">
                        <td className="px-3 py-2.5">
                          <button
                            type="button"
                            onClick={() => setInspectBill(b)}
                            className="font-mono font-semibold text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            {b.id}
                          </button>
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          {b.deliveryId} · {b.soId}
                        </td>
                        <td className="px-3 py-2.5">{cus?.name || b.customerId}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatInr(b.netValue)}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatInr(b.taxGst)}</td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                          {formatInr(b.totalValue)}
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusTag label={b.status} tone="success" />
                        </td>
                        <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                          {b.status === 'Created' && (
                            <button
                              type="button"
                              onClick={() => postBillingToAccounting(b.id)}
                              className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                            >
                              Post (VF02)
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspectBill(b)}
                            className="inline-flex items-center gap-1 text-[#0A6ED1] hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>VF03</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setFlowDocId(b.id)}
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
        </div>
      )}

      {/* CREATE SALES ORDER DRAWER (VA01) */}
      <FioriDrawer open={soDrawerOpen} title="Create Sales Order" tcode="VA01" onClose={() => setSoDrawerOpen(false)}>
        <form onSubmit={handleCreateSo} className="space-y-4">
          <div>
            <FieldLabel label="Customer" required />
            <select
              value={soForm.customerId}
              onChange={(e) => setSoForm({ ...soForm, customerId: e.target.value })}
              className={inputClass}
            >
              {state.customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} · {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Supplying Plant" />
              <select
                value={soForm.plantId}
                onChange={(e) => setSoForm({ ...soForm, plantId: e.target.value })}
                className={inputClass}
              >
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id} · {p.city}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Material" />
              <select
                value={soForm.materialId}
                onChange={(e) => {
                  const mat = state.materials.find((m) => m.id === e.target.value);
                  setSoForm({
                    ...soForm,
                    materialId: e.target.value,
                    netPrice: Math.round((mat?.standardPrice || 1000) * 1.15),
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
          </div>

          <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm text-xs flex items-center justify-between">
            <span>Live ATP Check (CO09) at Plant {soForm.plantId}:</span>
            <span className="font-mono font-semibold text-[#0A6ED1]">{formatNumber(atpQtyForSoForm)} Available</span>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Order Qty" required />
              <input
                type="number"
                min={1}
                value={soForm.orderQty}
                onChange={(e) => setSoForm({ ...soForm, orderQty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Unit Price (INR)" required />
              <input
                type="number"
                min={1}
                value={soForm.netPrice}
                onChange={(e) => setSoForm({ ...soForm, netPrice: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Req. Delivery" />
              <input
                type="date"
                value={soForm.reqDeliveryDate}
                onChange={(e) => setSoForm({ ...soForm, reqDeliveryDate: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setSoDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Sales Order
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* INSPECT / CHANGE SALES ORDER DRAWER (VA02 / VA03) */}
      <FioriDrawer
        open={Boolean(inspectSo)}
        title={`${inspectSo?.editable ? 'Change' : 'Display'} Sales Order: ${inspectSo?.so.id || ''}`}
        tcode={inspectSo?.editable ? 'VA02' : 'VA03'}
        onClose={() => setInspectSo(null)}
      >
        {inspectSo && (
          <form onSubmit={handleSaveSoEdit} className="space-y-4">
            <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm text-xs space-y-1">
              <div className="font-semibold text-[#32363A]">
                Customer: {state.customers.find((c) => c.id === inspectSo.so.customerId)?.name}
              </div>
              <div className="font-mono text-[#6A6D70]">
                Material: {inspectSo.so.items[0]?.materialId} · Plant {inspectSo.so.plantId} · Status: {inspectSo.so.status}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Order Quantity" />
                <input
                  type="number"
                  min={1}
                  disabled={!inspectSo.editable}
                  value={soEditQty}
                  onChange={(e) => setSoEditQty(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Requested Delivery Date" />
                <input
                  type="date"
                  disabled={!inspectSo.editable}
                  value={soEditDate}
                  onChange={(e) => setSoEditDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
              <button type="button" onClick={() => setInspectSo(null)} className={secondaryBtnClass}>
                Close
              </button>
              {inspectSo.editable && (
                <button type="submit" className={primaryBtnClass}>
                  Save Changes (VA02)
                </button>
              )}
            </div>
          </form>
        )}
      </FioriDrawer>

      {/* CREATE OUTBOUND DELIVERY DRAWER (VL01N) */}
      <FioriDrawer open={vl01DrawerOpen} title="Create Outbound Delivery" tcode="VL01N" onClose={() => setVl01DrawerOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (vl01SoId) {
              createOutboundDelivery(vl01SoId, vl01Vehicle);
              setVl01DrawerOpen(false);
              navigateModule('sales-distribution', 'deliveries', 'VL06O');
            }
          }}
          className="space-y-4"
        >
          <div>
            <FieldLabel label="Reference Sales Order" required />
            <select value={vl01SoId} onChange={(e) => setVl01SoId(e.target.value)} className={inputClass}>
              {ordersDueForDelivery.length === 0 ? (
                <option value="">No open Sales Orders pending delivery</option>
              ) : (
                ordersDueForDelivery.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.id} · {so.items[0]?.materialId} ({so.items[0]?.orderQty} {so.items[0]?.uom})
                  </option>
                ))
              )}
            </select>
          </div>
          <div>
            <FieldLabel label="Assigned Truck / Vehicle #" required />
            <input
              type="text"
              required
              value={vl01Vehicle}
              onChange={(e) => setVl01Vehicle(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
            <button type="button" onClick={() => setVl01DrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" disabled={!vl01SoId} className={primaryBtnClass}>
              Create Delivery
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* PICK / PACK / PGI / DISPLAY DRAWER (VL02N / VL03N) */}
      <FioriDrawer
        open={Boolean(delDrawer)}
        title={`${delDrawer?.readonly ? 'Display' : 'Execute'} Delivery: ${delDrawer?.del.id || ''}`}
        tcode={delDrawer?.readonly ? 'VL03N' : 'VL02N'}
        onClose={() => setDelDrawer(null)}
      >
        {delDrawer && (
          <div className="space-y-4">
            <div className="p-3 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm text-xs space-y-1">
              <div className="font-semibold">
                Sales Order {delDrawer.del.soId} · {delDrawer.del.materialId}
              </div>
              <div className="font-mono text-[#6A6D70]">
                Target Qty: {delDrawer.del.deliveryQty} {delDrawer.del.uom} · Plant {delDrawer.del.plantId}/{delDrawer.del.slocId}
              </div>
              <div className="font-mono text-[#6A6D70]">Status: {delDrawer.del.pgiStatus}</div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Picked Qty" />
                <input
                  type="number"
                  min={0}
                  max={delDrawer.del.deliveryQty}
                  disabled={delDrawer.readonly}
                  value={pickForm.pickedQty}
                  onChange={(e) => setPickForm({ ...pickForm, pickedQty: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Packed Qty" />
                <input
                  type="number"
                  min={0}
                  max={delDrawer.del.deliveryQty}
                  disabled={delDrawer.readonly}
                  value={pickForm.packedQty}
                  onChange={(e) => setPickForm({ ...pickForm, packedQty: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <FieldLabel label="Assigned Vehicle Number" />
              <input
                type="text"
                disabled={delDrawer.readonly}
                value={pickForm.vehicleNumber}
                onChange={(e) => setPickForm({ ...pickForm, vehicleNumber: e.target.value })}
                className={inputClass}
              />
            </div>

            <label className="flex items-start gap-2.5 p-3 border border-[#E2C675] rounded-sm bg-[#FFF8E6] text-xs cursor-pointer">
              <input
                type="checkbox"
                disabled={delDrawer.readonly}
                checked={pickForm.complianceChecked}
                onChange={(e) => setPickForm({ ...pickForm, complianceChecked: e.target.checked })}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-[#32363A]">
                  Mandatory Vehicle &amp; Safety Compliance Gate Passed
                </div>
                <div className="text-[11px] text-[#6A6D70]">
                  E-Way Bill, load lashing, tyre/fitness &amp; pre-dispatch QM clearance verified.
                </div>
              </div>
            </label>

            <div className="pt-4 border-t border-[#D9E0E6] flex justify-end gap-2">
              {delDrawer.readonly ? (
                <button type="button" onClick={() => setDelDrawer(null)} className={secondaryBtnClass}>
                  Close
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      updateDeliveryPicking(
                        delDrawer.del.id,
                        pickForm.pickedQty,
                        pickForm.packedQty,
                        pickForm.vehicleNumber,
                        pickForm.complianceChecked
                      );
                      setDelDrawer(null);
                    }}
                    className={secondaryBtnClass}
                  >
                    Save Pick/Pack
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateDeliveryPicking(
                        delDrawer.del.id,
                        pickForm.pickedQty,
                        pickForm.packedQty,
                        pickForm.vehicleNumber,
                        pickForm.complianceChecked
                      );
                      const ok = postGoodsIssue(delDrawer.del.id);
                      if (ok) setDelDrawer(null);
                    }}
                    className={primaryBtnClass}
                  >
                    Post Goods Issue (601)
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </FioriDrawer>

      {/* DISPLAY BILLING DOC DRAWER (VF03) */}
      <FioriDrawer
        open={Boolean(inspectBill)}
        title={`Customer Tax Invoice: ${inspectBill?.id || ''}`}
        tcode="VF03"
        onClose={() => setInspectBill(null)}
      >
        {inspectBill && (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-[#EFF4F9] border border-[#D1DFED] rounded-sm space-y-1.5">
              <div className="font-semibold text-sm text-[#32363A]">
                {state.customers.find((c) => c.id === inspectBill.customerId)?.name}
              </div>
              <div className="font-mono text-[#6A6D70]">
                Delivery: {inspectBill.deliveryId} · Sales Order: {inspectBill.soId}
              </div>
              <div className="font-mono text-[#6A6D70]">Billing Date: {inspectBill.billingDate}</div>
            </div>
            <div className="border border-[#D9E0E6] rounded-sm divide-y divide-[#EBEEF2]">
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-[#6A6D70]">Taxable Net Value</span>
                <span className="font-mono tabular-nums">{formatInr(inspectBill.netValue)}</span>
              </div>
              <div className="flex justify-between px-4 py-2.5">
                <span className="text-[#6A6D70]">CGST (9%) + SGST (9%)</span>
                <span className="font-mono tabular-nums">{formatInr(inspectBill.taxGst)}</span>
              </div>
              <div className="flex justify-between px-4 py-3 bg-[#F7F9FB] font-semibold text-sm">
                <span>Total Invoice Value</span>
                <span className="font-mono tabular-nums text-[#0A6ED1]">{formatInr(inspectBill.totalValue)}</span>
              </div>
            </div>
          </div>
        )}
      </FioriDrawer>

      <DocumentFlowDrawer docId={flowDocId} onClose={() => setFlowDocId(null)} />
    </div>
  );
}
