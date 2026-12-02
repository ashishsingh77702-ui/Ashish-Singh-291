import React, { useEffect, useState } from 'react';
import { GitBranch, Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { TRANSPORT_LANES } from '../data/seedData';
import { Shipment, ShipmentMilestone } from '../types/erp';
import { formatInr, formatNumber } from '../utils/formatters';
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

const MILESTONES: ShipmentMilestone[] = [
  'Planned',
  'Gate-In',
  'Loaded',
  'In Transit',
  'At Destination',
  'Unloaded',
  'Delivered',
  'Delayed',
];

export function TransportationView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    focusedDocId,
    navigateModule,
    createShipment,
    updateShipmentMilestone,
  } = useErp();

  const [flowDocId, setFlowDocId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editShipment, setEditShipment] = useState<Shipment | null>(null);

  const [form, setForm] = useState({
    direction: 'Outbound' as 'Outbound' | 'Inbound',
    linkedDocId: state.outboundDeliveries[0]?.id || 'DEL-80003102',
    carrier: TRANSPORT_LANES[0].carrier,
    vehicleNumber: 'MH-14-CX-7720',
    fleetType: '32ft MXL Container',
    route: 'Pune Chakan -> Mumbai JNPT',
    distanceKm: 145,
    freightCostInr: 21500,
    weightMt: 5.5,
    plannedEta: '2026-12-03 16:00',
    tatHours: 14,
    safetyCompliancePassed: true,
  });

  useEffect(() => {
    if (activeTCode.code === 'VT01N') setCreateOpen(true);
    if ((activeTCode.code === 'VT02N' || activeTCode.code === 'VT03N') && focusedDocId) {
      const found = state.shipments.find((s) => s.id === focusedDocId);
      if (found) setEditShipment(found);
    }
  }, [activeTCode.code, focusedDocId]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createShipment({
      direction: form.direction,
      linkedDocIds: [form.linkedDocId],
      carrier: form.carrier,
      vehicleNumber: form.vehicleNumber,
      fleetType: form.fleetType,
      route: form.route,
      distanceKm: form.distanceKm,
      freightCostInr: form.freightCostInr,
      weightMt: form.weightMt,
      plannedEta: form.plannedEta,
      tatHours: form.tatHours,
      safetyCompliancePassed: form.safetyCompliancePassed,
    });
    setCreateOpen(false);
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Transportation Management (TM) & Dispatch Tracking"
        subtitle="Shipment Planning (VT01N), Fleet & Carrier Allocation, Transit Milestones (VT02N), Turnaround Time & Demurrage Alerts (VT11)."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={primaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>Plan Shipment (VT01N)</span>
          </button>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('transportation', id, tc)}
        tabs={[
          { id: 'tracking', label: 'Shipment Monitor & Milestones', tcode: 'VT11' },
          { id: 'shipments', label: 'Freight & Lanes Matrix', tcode: 'VT01N' },
        ]}
      />

      {/* SHIPMENT TRACKING TABLE */}
      <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-3 py-2.5 text-left font-medium">Shipment #</th>
                <th className="px-3 py-2.5 text-left font-medium">Dir / Linked Docs</th>
                <th className="px-3 py-2.5 text-left font-medium">Carrier &amp; Fleet</th>
                <th className="px-3 py-2.5 text-left font-medium">Route &amp; Distance</th>
                <th className="px-3 py-2.5 text-right font-medium">Freight Cost</th>
                <th className="px-3 py-2.5 text-left font-medium">Milestone / TAT</th>
                <th className="px-3 py-2.5 text-left font-medium">Demurrage</th>
                <th className="px-3 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {state.shipments.map((shp) => (
                <tr key={shp.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{shp.id}</td>
                  <td className="px-3 py-2.5">
                    <StatusTag label={shp.direction} tone={shp.direction === 'Outbound' ? 'info' : 'neutral'} />
                    <div className="font-mono text-[11px] text-[#475569] mt-1">
                      {shp.linkedDocIds.join(', ')}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-[#1D2D3E]">{shp.carrier}</div>
                    <div className="text-[11px] text-[#64748B] font-mono">
                      {shp.vehicleNumber} · {shp.fleetType}
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="text-[#1D2D3E]">{shp.route}</div>
                    <div className="text-[11px] text-[#64748B] font-mono">
                      {formatNumber(shp.distanceKm)} km · {shp.weightMt} MT · ETA {shp.plannedEta}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                    {formatInr(shp.freightCostInr)}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusTag
                      label={shp.milestone}
                      tone={
                        shp.milestone === 'Delayed'
                          ? 'danger'
                          : shp.milestone === 'Delivered'
                          ? 'success'
                          : 'info'
                      }
                    />
                    <div className="text-[11px] text-[#64748B] font-mono mt-1">TAT {shp.tatHours}h</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusTag
                      label={`${shp.demurrageRisk} Risk`}
                      tone={
                        shp.demurrageRisk === 'High'
                          ? 'danger'
                          : shp.demurrageRisk === 'Medium'
                          ? 'warning'
                          : 'success'
                      }
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditShipment(shp)}
                      className="text-xs font-medium text-[#0070F2] hover:underline cursor-pointer"
                    >
                      Milestones (VT02N)
                    </button>
                    <button
                      type="button"
                      onClick={() => setFlowDocId(shp.id)}
                      className="inline-flex items-center gap-1 text-[#475569] hover:text-[#1D2D3E] cursor-pointer"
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

      {/* LANE RATE REFERENCE ON SHIPMENTS TAB */}
      {activeSubTab === 'shipments' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Contracted Transport Lanes &amp; Carrier Tariffs</h3>
            <TCodeBadge code="VT01N" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {TRANSPORT_LANES.map((lane) => (
              <div key={lane.id} className="p-3 border border-[#E2E8F0] rounded-md bg-[#F8FAFC] text-xs">
                <div className="font-mono font-semibold text-[#0070F2]">{lane.id} · {lane.carrier}</div>
                <div className="text-[#1D2D3E] mt-1">Plant {lane.originPlant} -&gt; {lane.destination}</div>
                <div className="font-mono text-[11px] text-[#64748B] mt-1">
                  {lane.distanceKm} km · {lane.transitDays}d · {formatInr(lane.baseRatePerTon)}/MT
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CREATE SHIPMENT DRAWER (VT01N) */}
      <FioriDrawer open={createOpen} title="Plan Freight Shipment" tcode="VT01N" onClose={() => setCreateOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Direction" />
              <select
                value={form.direction}
                onChange={(e) => setForm({ ...form, direction: e.target.value as 'Outbound' | 'Inbound' })}
                className={inputClass}
              >
                <option value="Outbound">Outbound (Delivery)</option>
                <option value="Inbound">Inbound (PO)</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Linked Document" />
              <select
                value={form.linkedDocId}
                onChange={(e) => setForm({ ...form, linkedDocId: e.target.value })}
                className={inputClass}
              >
                {form.direction === 'Outbound'
                  ? state.outboundDeliveries.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.id} · {d.materialId}
                      </option>
                    ))
                  : state.purchaseOrders.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.id} · {p.vendorId}
                      </option>
                    ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Carrier" />
              <input
                type="text"
                value={form.carrier}
                onChange={(e) => setForm({ ...form, carrier: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Vehicle Registration" />
              <input
                type="text"
                value={form.vehicleNumber}
                onChange={(e) => setForm({ ...form, vehicleNumber: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Fleet Type" />
              <select
                value={form.fleetType}
                onChange={(e) => setForm({ ...form, fleetType: e.target.value })}
                className={inputClass}
              >
                <option value="32ft MXL Container">32ft MXL Container</option>
                <option value="20ft Air-Ride Container">20ft Air-Ride Container</option>
                <option value="40ft Coil Trailer">40ft Coil Trailer</option>
                <option value="Ocean 40HC">Ocean 40HC</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Route" />
              <input
                type="text"
                value={form.route}
                onChange={(e) => setForm({ ...form, route: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Distance (km)" />
              <input
                type="number"
                value={form.distanceKm}
                onChange={(e) => setForm({ ...form, distanceKm: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Freight Cost (INR)" />
              <input
                type="number"
                value={form.freightCostInr}
                onChange={(e) => setForm({ ...form, freightCostInr: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Load Weight (MT)" />
              <input
                type="number"
                step="0.1"
                value={form.weightMt}
                onChange={(e) => setForm({ ...form, weightMt: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={form.safetyCompliancePassed}
              onChange={(e) => setForm({ ...form, safetyCompliancePassed: e.target.checked })}
            />
            <span>Pre-departure vehicle &amp; safety compliance checklist verified</span>
          </label>

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Create Shipment
            </button>
          </div>
        </form>
      </FioriDrawer>

      {/* UPDATE SHIPMENT MILESTONE DRAWER (VT02N) */}
      <FioriDrawer
        open={Boolean(editShipment)}
        title={`Shipment Milestones: ${editShipment?.id || ''}`}
        tcode="VT02N"
        onClose={() => setEditShipment(null)}
      >
        {editShipment && (
          <div className="space-y-4">
            <div className="p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs">
              <div className="font-semibold">{editShipment.carrier} · {editShipment.vehicleNumber}</div>
              <div className="text-[#64748B] mt-0.5">{editShipment.route} ({editShipment.distanceKm} km)</div>
            </div>

            <div className="flex items-center justify-between p-3 border border-[#E2E8F0] rounded text-xs">
              <span>Safety &amp; Fleet Compliance Gate:</span>
              <button
                type="button"
                onClick={() => {
                  const nextVal = !editShipment.safetyCompliancePassed;
                  updateShipmentMilestone(editShipment.id, editShipment.milestone, editShipment.demurrageRisk, nextVal);
                  setEditShipment({ ...editShipment, safetyCompliancePassed: nextVal });
                }}
                className={secondaryBtnClass}
              >
                {editShipment.safetyCompliancePassed ? 'Cleared (Click to Revoke)' : 'Pending (Click to Clear)'}
              </button>
            </div>

            <div>
              <div className="text-xs font-semibold mb-2">Select Current Shipment Milestone</div>
              <div className="grid grid-cols-2 gap-2">
                {MILESTONES.map((ms) => (
                  <button
                    key={ms}
                    type="button"
                    onClick={() => {
                      updateShipmentMilestone(editShipment.id, ms);
                      setEditShipment({ ...editShipment, milestone: ms });
                    }}
                    className={`px-3 py-2 text-xs font-medium rounded border text-left cursor-pointer ${
                      editShipment.milestone === ms
                        ? 'bg-[#EBF4FF] border-[#0070F2] text-[#0057B8]'
                        : 'bg-white border-[#CBD5E1] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {ms}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </FioriDrawer>

      <DocumentFlowDrawer docId={flowDocId} onClose={() => setFlowDocId(null)} />
    </div>
  );
}
