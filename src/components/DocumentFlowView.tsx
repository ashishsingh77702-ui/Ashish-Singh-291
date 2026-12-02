import React, { useMemo, useState } from 'react';
import { ArrowRight, GitBranch } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { formatInr } from '../utils/formatters';
import { FioriDrawer, ModuleHeader, StatusTag, TCodeBadge, secondaryBtnClass } from './FioriUi';

interface FlowNode {
  id: string;
  label: string;
  tcode: string;
  status: string;
  tone: 'success' | 'warning' | 'danger' | 'info' | 'neutral';
  meta: string;
  subDetail?: string;
}

export function buildDocumentChain(docId: string, state: ReturnType<typeof useErp>['state']): {
  chainTitle: string;
  flowType: 'Procure-to-Pay (P2P)' | 'Order-to-Cash (O2C)';
  nodes: FlowNode[];
} {
  // Determine if P2P or O2C
  const isP2P =
    docId.startsWith('PR-') ||
    docId.startsWith('PO-') ||
    docId.startsWith('INV-') ||
    (docId.startsWith('MATDOC-') &&
      state.materialDocuments.find((m) => m.id === docId)?.movementType === '101') ||
    (docId.startsWith('SHP-') &&
      state.shipments.find((s) => s.id === docId)?.direction === 'Inbound');

  if (isP2P) {
    let po = state.purchaseOrders.find((p) => p.id === docId);
    let pr = state.purchaseRequisitions.find((r) => r.id === docId);
    const inv = state.vendorInvoices.find((i) => i.id === docId);
    const matDoc = state.materialDocuments.find((m) => m.id === docId);
    const shp = state.shipments.find((s) => s.id === docId);

    if (pr && pr.linkedPoId) po = state.purchaseOrders.find((p) => p.id === pr!.linkedPoId);
    if (inv) po = state.purchaseOrders.find((p) => p.id === inv.poId);
    if (matDoc?.referenceDoc?.startsWith('PO-')) {
      po = state.purchaseOrders.find((p) => p.id === matDoc.referenceDoc);
    }
    if (shp && shp.linkedDocIds[0]?.startsWith('PO-')) {
      po = state.purchaseOrders.find((p) => p.id === shp.linkedDocIds[0]);
    }
    if (po && po.linkedPrId && !pr) {
      pr = state.purchaseRequisitions.find((r) => r.id === po!.linkedPrId);
    }

    const nodes: FlowNode[] = [];
    if (pr) {
      nodes.push({
        id: pr.id,
        label: 'Purchase Requisition',
        tcode: 'ME53N',
        status: pr.status,
        tone: pr.status === 'Converted to PO' || pr.status === 'Approved' ? 'success' : 'warning',
        meta: `${pr.qty} ${pr.uom} · ${pr.materialId}`,
        subDetail: `Plant ${pr.plantId} · Req ${pr.reqDate}`,
      });
    }
    if (po) {
      const poItem = po.items[0];
      const poVal = po.items.reduce((s, i) => s + i.orderedQty * i.netPrice, 0);
      nodes.push({
        id: po.id,
        label: 'Purchase Order',
        tcode: 'ME23N',
        status: po.status,
        tone: po.status === 'Pending Release' ? 'warning' : 'info',
        meta: `${poItem?.orderedQty || 0} ${poItem?.uom || ''} · ${formatInr(poVal)}`,
        subDetail: `Vendor ${po.vendorId} · Plant ${po.plantId}`,
      });

      const linkedShp = state.shipments.find((s) => s.linkedDocIds.includes(po!.id));
      if (linkedShp) {
        nodes.push({
          id: linkedShp.id,
          label: 'Inbound Shipment',
          tcode: 'VT03N',
          status: linkedShp.milestone,
          tone: linkedShp.milestone === 'Delayed' ? 'danger' : linkedShp.milestone === 'Delivered' ? 'success' : 'info',
          meta: `${linkedShp.carrier} · ${linkedShp.distanceKm} km`,
          subDetail: `Freight ${formatInr(linkedShp.freightCostInr)}`,
        });
      }

      const grDocs = state.materialDocuments.filter((m) => m.referenceDoc === po!.id);
      grDocs.forEach((gr) => {
        nodes.push({
          id: gr.id,
          label: `Goods Receipt (${gr.movementType})`,
          tcode: 'MB03',
          status: gr.stockDestination,
          tone: gr.stockDestination === 'Unrestricted' ? 'success' : 'warning',
          meta: `${gr.qty} ${gr.uom} · ${formatInr(gr.valueInr)}`,
          subDetail: `Batch ${gr.batch} · ${gr.postingDate}`,
        });
      });

      const invs = state.vendorInvoices.filter((i) => i.poId === po!.id);
      invs.forEach((vInv) => {
        nodes.push({
          id: vInv.id,
          label: 'Vendor Invoice (MIRO)',
          tcode: vInv.status === 'Blocked for Payment' ? 'MRBR' : 'MIR4',
          status: vInv.status,
          tone: vInv.status === 'Blocked for Payment' ? 'danger' : 'success',
          meta: `${formatInr(vInv.invoiceAmount)} · ${vInv.varianceType}`,
          subDetail: `Qty Invoiced: ${vInv.qtyInvoiced}`,
        });
      });
    }

    return {
      chainTitle: po?.id || pr?.id || docId,
      flowType: 'Procure-to-Pay (P2P)',
      nodes,
    };
  }

  // O2C Flow
  let so = state.salesOrders.find((s) => s.id === docId);
  let del = state.outboundDeliveries.find((d) => d.id === docId);
  let bill = state.billingDocuments.find((b) => b.id === docId);
  const shp = state.shipments.find((s) => s.id === docId);
  const matDoc = state.materialDocuments.find((m) => m.id === docId);

  if (del) so = state.salesOrders.find((s) => s.id === del!.soId);
  if (bill) {
    so = state.salesOrders.find((s) => s.id === bill!.soId);
    del = state.outboundDeliveries.find((d) => d.id === bill!.deliveryId);
  }
  if (shp && shp.linkedDocIds[0]?.startsWith('DEL-')) {
    del = state.outboundDeliveries.find((d) => d.id === shp.linkedDocIds[0]);
    if (del) so = state.salesOrders.find((s) => s.id === del!.soId);
  }
  if (matDoc?.referenceDoc?.startsWith('DEL-')) {
    del = state.outboundDeliveries.find((d) => d.id === matDoc.referenceDoc);
    if (del) so = state.salesOrders.find((s) => s.id === del!.soId);
  }

  const nodes: FlowNode[] = [];
  if (so) {
    const soItem = so.items[0];
    const soVal = so.items.reduce((s, i) => s + i.orderQty * i.netPrice, 0);
    nodes.push({
      id: so.id,
      label: 'Sales Order',
      tcode: 'VA03',
      status: so.status,
      tone: so.status === 'Billed' || so.status === 'Delivered' ? 'success' : 'info',
      meta: `${soItem?.orderQty || 0} ${soItem?.uom || ''} · ${formatInr(soVal)}`,
      subDetail: `Customer ${so.customerId} · Req ${so.reqDeliveryDate}`,
    });

    const deliveries = state.outboundDeliveries.filter((d) => d.soId === so!.id);
    deliveries.forEach((d) => {
      nodes.push({
        id: d.id,
        label: 'Outbound Delivery',
        tcode: d.pgiStatus === 'PGI Posted' ? 'VL03N' : 'VL02N',
        status: d.pgiStatus,
        tone: d.pgiStatus === 'PGI Posted' ? 'success' : 'warning',
        meta: `Picked ${d.pickedQty}/${d.deliveryQty} ${d.uom}`,
        subDetail: `Vehicle ${d.vehicleNumber} · ${d.shippingPoint}`,
      });

      if (d.linkedMatDocId) {
        const md = state.materialDocuments.find((m) => m.id === d.linkedMatDocId);
        if (md) {
          nodes.push({
            id: md.id,
            label: 'PGI Material Doc (601)',
            tcode: 'MB03',
            status: 'Posted',
            tone: 'success',
            meta: `${md.qty} ${md.uom} · ${formatInr(md.valueInr)}`,
            subDetail: `SLoc ${md.slocId} · ${md.postingDate}`,
          });
        }
      }

      const linkedShp = state.shipments.find((s) => s.linkedDocIds.includes(d.id));
      if (linkedShp) {
        nodes.push({
          id: linkedShp.id,
          label: 'Outbound Shipment',
          tcode: 'VT02N',
          status: linkedShp.milestone,
          tone:
            linkedShp.milestone === 'Delayed'
              ? 'danger'
              : linkedShp.milestone === 'Delivered'
              ? 'success'
              : 'info',
          meta: `${linkedShp.carrier} · ${linkedShp.distanceKm} km`,
          subDetail: `TAT ${linkedShp.tatHours}h · ${formatInr(linkedShp.freightCostInr)}`,
        });
      }

      const linkedBill = state.billingDocuments.find((b) => b.deliveryId === d.id);
      if (linkedBill) {
        nodes.push({
          id: linkedBill.id,
          label: 'Customer Billing (GST)',
          tcode: 'VF03',
          status: linkedBill.status,
          tone: 'success',
          meta: `${formatInr(linkedBill.totalValue)} (incl. 18% GST)`,
          subDetail: `Billed ${linkedBill.billingDate}`,
        });
      }
    });
  }

  return {
    chainTitle: so?.id || del?.id || docId,
    flowType: 'Order-to-Cash (O2C)',
    nodes,
  };
}

export function DocumentFlowDrawer({
  docId,
  onClose,
}: {
  docId: string | null;
  onClose: () => void;
}) {
  const { state, navigateTCode } = useErp();
  if (!docId) return null;
  const flow = buildDocumentChain(docId, state);

  return (
    <FioriDrawer
      open={Boolean(docId)}
      title={`Document Flow: ${flow.chainTitle}`}
      tcode="VBFA"
      onClose={onClose}
      widthClass="max-w-2xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
          <div>
            <div className="text-xs font-semibold text-[#1D2D3E]">{flow.flowType}</div>
            <div className="text-[11px] text-[#64748B]">
              Click any document step below to jump directly to its SAP transaction
            </div>
          </div>
          <StatusTag label={`${flow.nodes.length} Linked Docs`} tone="info" />
        </div>

        <div className="space-y-3">
          {flow.nodes.map((node, idx) => (
            <div key={node.id} className="relative">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigateTCode(node.tcode, node.id);
                }}
                className="w-full text-left p-3.5 bg-white border border-[#DDE3EA] hover:border-[#0070F2] rounded-md transition-colors flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-mono text-[#64748B]">0{idx + 1}.</span>
                    <span className="text-xs font-semibold text-[#1D2D3E]">{node.label}</span>
                    <TCodeBadge code={node.tcode} />
                  </div>
                  <div className="mt-1 flex items-center gap-2 text-xs font-mono text-[#0070F2]">
                    <span>{node.id}</span>
                    <span className="text-[#94A3B8]">·</span>
                    <span className="text-[#334155] font-sans">{node.meta}</span>
                  </div>
                  {node.subDetail && (
                    <div className="mt-0.5 text-[11px] text-[#64748B]">{node.subDetail}</div>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StatusTag label={node.status} tone={node.tone} />
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B]" />
                </div>
              </button>
            </div>
          ))}
          {flow.nodes.length === 0 && (
            <div className="p-6 text-center text-xs text-[#64748B] border border-dashed border-[#CBD5E1] rounded-md">
              No upstream or downstream linked documents found for {docId}.
            </div>
          )}
        </div>
      </div>
    </FioriDrawer>
  );
}

export function DocumentFlowView() {
  const { state, focusedDocId, navigateTCode } = useErp();

  const selectableDocs = useMemo(() => {
    const list: { id: string; label: string; group: string }[] = [];
    state.purchaseOrders.forEach((p) =>
      list.push({ id: p.id, label: `${p.id} · PO (${p.vendorId})`, group: 'Procure-to-Pay' })
    );
    state.purchaseRequisitions.forEach((r) =>
      list.push({ id: r.id, label: `${r.id} · PR (${r.materialId})`, group: 'Procure-to-Pay' })
    );
    state.salesOrders.forEach((s) =>
      list.push({ id: s.id, label: `${s.id} · Sales Order (${s.customerId})`, group: 'Order-to-Cash' })
    );
    state.outboundDeliveries.forEach((d) =>
      list.push({ id: d.id, label: `${d.id} · Delivery (${d.soId})`, group: 'Order-to-Cash' })
    );
    state.shipments.forEach((s) =>
      list.push({ id: s.id, label: `${s.id} · ${s.direction} Shipment`, group: 'Transportation' })
    );
    return list;
  }, [state]);

  const [selectedDoc, setSelectedDoc] = useState<string>(
    focusedDocId || state.purchaseOrders[0]?.id || state.salesOrders[0]?.id || ''
  );

  const flow = useMemo(() => buildDocumentChain(selectedDoc, state), [selectedDoc, state]);

  return (
    <div className="space-y-5">
      <ModuleHeader
        tcode="VBFA"
        title="Visual Document Flow Viewer"
        subtitle="Trace upstream & downstream ERP document chains across P2P (ME51N -> ME21N -> MIGO -> MIRO) and O2C (VA01 -> VL01N -> VT01N -> VF01)."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={selectedDoc}
              onChange={(e) => setSelectedDoc(e.target.value)}
              className="px-3 py-2 text-xs bg-white border border-[#CBD5E1] rounded-md font-mono text-[#1D2D3E] focus:outline-none focus:border-[#0070F2]"
            >
              {selectableDocs.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.label}
                </option>
              ))}
            </select>
          </div>
        }
      />

      {/* Horizontal / Flow Tree Canvas */}
      <div className="bg-white border border-[#DDE3EA] rounded-md p-6">
        <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#EEF2F6]">
          <div className="flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-[#0070F2]" />
            <span className="text-sm font-semibold text-[#1D2D3E]">{flow.flowType}</span>
            <span className="text-xs text-[#64748B]">· Root Document:</span>
            <span className="font-mono text-xs font-semibold text-[#0070F2]">{flow.chainTitle}</span>
          </div>
          <StatusTag label={`${flow.nodes.length} Connected Steps`} tone="info" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {flow.nodes.map((node, i) => (
            <div key={node.id} className="relative flex items-stretch">
              <div className="flex-1 bg-[#F8FAFC] border border-[#DDE3EA] rounded-md p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-[11px] font-mono text-[#64748B]">STEP 0{i + 1}</span>
                    <TCodeBadge code={node.tcode} />
                  </div>
                  <div className="text-xs font-semibold text-[#1D2D3E]">{node.label}</div>
                  <div className="text-xs font-mono font-semibold text-[#0070F2] mt-1">{node.id}</div>
                  <div className="text-xs text-[#334155] mt-2">{node.meta}</div>
                  {node.subDetail && (
                    <div className="text-[11px] text-[#64748B] mt-1">{node.subDetail}</div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-[#E2E8F0] flex items-center justify-between gap-2">
                  <StatusTag label={node.status} tone={node.tone} />
                  <button
                    type="button"
                    onClick={() => navigateTCode(node.tcode, node.id)}
                    className={`${secondaryBtnClass} !px-2 !py-1 text-[11px]`}
                  >
                    Open {node.tcode}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
