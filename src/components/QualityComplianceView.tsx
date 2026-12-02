import React, { useEffect, useState } from 'react';
import { Check, Plus, ShieldCheck, XCircle } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS } from '../data/seedData';
import { InspectionLot } from '../types/erp';
import { formatNumber } from '../utils/formatters';
import {
  FieldLabel,
  FioriDrawer,
  ModuleHeader,
  StatusTag,
  TCodeBadge,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
} from './FioriUi';

export function QualityComplianceView() {
  const {
    state,
    activeTCode,
    createInspectionLot,
    recordInspectionResults,
    makeUsageDecision,
    updateDeliveryPicking,
    updateShipmentMilestone,
  } = useErp();

  const [createOpen, setCreateOpen] = useState(false);
  const [resultsLot, setResultsLot] = useState<InspectionLot | null>(null);

  const [lotForm, setLotForm] = useState({
    source: 'Manual' as InspectionLot['source'],
    materialId: state.materials[0]?.id || 'MAT-1001',
    plantId: '1010',
    slocId: '0001',
    qty: 10,
    batch: 'QM-2612-01',
    referenceDocId: 'MANUAL-QA',
  });

  const [resForm, setResForm] = useState({
    tensileOrSpecResult: '790 MPa (Pass)',
    toleranceCheck: '+/- 0.015 mm Pass',
    moistureOrPurity: '99.4% Purity',
  });

  useEffect(() => {
    if (activeTCode.code === 'QA01') setCreateOpen(true);
    if (activeTCode.code === 'QE51N' && !resultsLot) {
      const pending = state.inspectionLots.find((l) => !l.resultsRecorded);
      if (pending) openResultsDrawer(pending);
    }
  }, [activeTCode.code]);

  const openResultsDrawer = (lot: InspectionLot) => {
    setResultsLot(lot);
    setResForm({
      tensileOrSpecResult: lot.tensileOrSpecResult || 'Within Nominal Spec',
      toleranceCheck: lot.toleranceCheck || '+/- 0.02 mm Pass',
      moistureOrPurity: lot.moistureOrPurity || 'Verified Clean',
    });
  };

  return (
    <div className="space-y-5">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Quality Management & Compliance Gates (QM)"
        subtitle="Inspection Lots (QA01), Lab Results Recording (QE51N), Usage Decisions (QA32) & Mandatory Dispatch Safety Gates (VL02N / VT02N)."
        actions={
          <button type="button" onClick={() => setCreateOpen(true)} className={primaryBtnClass}>
            <Plus className="w-3.5 h-3.5" />
            <span>Create Inspection Lot (QA01)</span>
          </button>
        }
      />

      {/* INSPECTION LOTS TABLE */}
      <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-[#EEF2F6] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Inspection Lot Selection &amp; Usage Decision (QA32 / QE51N)</h3>
            <p className="text-[11px] text-[#64748B]">
              Accepting moves Quality Inspection stock to Unrestricted; Rejecting moves it to Blocked
            </p>
          </div>
          <TCodeBadge code="QA32" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
              <tr>
                <th className="px-3 py-2.5 text-left font-medium">Lot #</th>
                <th className="px-3 py-2.5 text-left font-medium">Source &amp; Ref</th>
                <th className="px-3 py-2.5 text-left font-medium">Material / Batch</th>
                <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                <th className="px-3 py-2.5 text-left font-medium">Test Results (QE51N)</th>
                <th className="px-3 py-2.5 text-left font-medium">Usage Decision</th>
                <th className="px-3 py-2.5 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1F5F9]">
              {state.inspectionLots.map((lot) => (
                <tr key={lot.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{lot.id}</td>
                  <td className="px-3 py-2.5">
                    <div className="font-medium">{lot.source}</div>
                    <div className="text-[11px] font-mono text-[#64748B]">{lot.referenceDocId}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <div className="font-mono font-medium">
                      {lot.materialId} · Plant {lot.plantId}/{lot.slocId}
                    </div>
                    <div className="text-[11px] font-mono text-[#64748B]">Batch {lot.batch}</div>
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                    {formatNumber(lot.qty)} {lot.uom}
                  </td>
                  <td className="px-3 py-2.5">
                    {lot.resultsRecorded ? (
                      <div className="text-[11px] text-[#334155]">
                        <div>{lot.tensileOrSpecResult}</div>
                        <div className="text-[#64748B]">{lot.toleranceCheck}</div>
                      </div>
                    ) : (
                      <StatusTag label="Results Pending" tone="warning" />
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <StatusTag
                      label={lot.usageDecision}
                      tone={
                        lot.usageDecision === 'Accepted - Unrestricted'
                          ? 'success'
                          : lot.usageDecision === 'Rejected - Blocked'
                          ? 'danger'
                          : 'warning'
                      }
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                    {lot.usageDecision === 'Pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => openResultsDrawer(lot)}
                          className="text-xs font-medium text-[#0070F2] hover:underline cursor-pointer"
                        >
                          Record (QE51N)
                        </button>
                        <button
                          type="button"
                          onClick={() => makeUsageDecision(lot.id, 'Accepted - Unrestricted')}
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => makeUsageDecision(lot.id, 'Rejected - Blocked')}
                          className="inline-flex items-center gap-0.5 text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MANDATORY VEHICLE & SAFETY COMPLIANCE GATES */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Pre-PGI Delivery Safety Gates (VL02N)</h3>
              <p className="text-[11px] text-[#64748B]">Mandatory checklist required before Post Goods Issue (601)</p>
            </div>
            <TCodeBadge code="VL02N" />
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {state.outboundDeliveries.map((del) => (
              <div key={del.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono font-semibold text-[#0070F2]">
                    {del.id} · {del.vehicleNumber}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {del.materialId} · {del.deliveryQty} {del.uom}
                  </div>
                </div>
                {del.complianceChecked ? (
                  <StatusTag label="Safety Cleared" tone="success" />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateDeliveryPicking(del.id, del.pickedQty || del.deliveryQty, del.packedQty || del.deliveryQty, del.vehicleNumber, true)
                    }
                    className={secondaryBtnClass}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#107E3E]" />
                    <span>Clear Safety Gate</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold">Shipment Departure Compliance (VT02N)</h3>
              <p className="text-[11px] text-[#64748B]">Driver fitness, GPS seal &amp; hazmat/load check before transit</p>
            </div>
            <TCodeBadge code="VT02N" />
          </div>
          <div className="divide-y divide-[#F1F5F9]">
            {state.shipments.map((shp) => (
              <div key={shp.id} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <div className="font-mono font-semibold text-[#0070F2]">
                    {shp.id} · {shp.vehicleNumber}
                  </div>
                  <div className="text-[11px] text-[#64748B]">
                    {shp.carrier} · {shp.milestone}
                  </div>
                </div>
                {shp.safetyCompliancePassed ? (
                  <StatusTag label="Dispatch Cleared" tone="success" />
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      updateShipmentMilestone(shp.id, shp.milestone, shp.demurrageRisk, true)
                    }
                    className={secondaryBtnClass}
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-[#107E3E]" />
                    <span>Approve Gate Pass</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* CREATE INSPECTION LOT DRAWER (QA01) */}
      <FioriDrawer open={createOpen} title="Create Inspection Lot" tcode="QA01" onClose={() => setCreateOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = state.materials.find((m) => m.id === lotForm.materialId);
            createInspectionLot({
              ...lotForm,
              uom: mat?.uom || 'EA',
              tensileOrSpecResult: '',
              toleranceCheck: '',
              moistureOrPurity: '',
            });
            setCreateOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Inspection Origin" />
              <select
                value={lotForm.source}
                onChange={(e) => setLotForm({ ...lotForm, source: e.target.value as InspectionLot['source'] })}
                className={inputClass}
              >
                <option value="Manual">Manual Sample</option>
                <option value="Pre-Dispatch">Pre-Dispatch Audit</option>
                <option value="GR 101">GR 101</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Material" />
              <select
                value={lotForm.materialId}
                onChange={(e) => setLotForm({ ...lotForm, materialId: e.target.value })}
                className={inputClass}
              >
                {state.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Plant" />
              <select
                value={lotForm.plantId}
                onChange={(e) => setLotForm({ ...lotForm, plantId: e.target.value })}
                className={inputClass}
              >
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="SLoc" />
              <input type="text" value={lotForm.slocId} onChange={(e) => setLotForm({ ...lotForm, slocId: e.target.value })} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="Sample Qty" />
              <input type="number" min={1} value={lotForm.qty} onChange={(e) => setLotForm({ ...lotForm, qty: Number(e.target.value) })} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Batch" />
              <input type="text" value={lotForm.batch} onChange={(e) => setLotForm({ ...lotForm, batch: e.target.value })} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="Reference Doc" />
              <input type="text" value={lotForm.referenceDocId} onChange={(e) => setLotForm({ ...lotForm, referenceDocId: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" className={primaryBtnClass}>Create Lot</button>
          </div>
        </form>
      </FioriDrawer>

      {/* RESULTS RECORDING DRAWER (QE51N) */}
      <FioriDrawer
        open={Boolean(resultsLot)}
        title={`Results Recording: ${resultsLot?.id || ''}`}
        tcode="QE51N"
        onClose={() => setResultsLot(null)}
      >
        {resultsLot && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              recordInspectionResults(
                resultsLot.id,
                resForm.tensileOrSpecResult,
                resForm.toleranceCheck,
                resForm.moistureOrPurity
              );
              setResultsLot(null);
            }}
            className="space-y-4"
          >
            <div>
              <FieldLabel label="Tensile / Electrical / Spec Measurement" required />
              <input
                type="text"
                required
                value={resForm.tensileOrSpecResult}
                onChange={(e) => setResForm({ ...resForm, tensileOrSpecResult: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Dimensional / Tolerance Verification" required />
              <input
                type="text"
                required
                value={resForm.toleranceCheck}
                onChange={(e) => setResForm({ ...resForm, toleranceCheck: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Surface / Purity / IP Rating Check" />
              <input
                type="text"
                value={resForm.moistureOrPurity}
                onChange={(e) => setResForm({ ...resForm, moistureOrPurity: e.target.value })}
                className={inputClass}
              />
            </div>
            <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
              <button type="button" onClick={() => setResultsLot(null)} className={secondaryBtnClass}>Cancel</button>
              <button type="submit" className={primaryBtnClass}>Save Inspection Results</button>
            </div>
          </form>
        )}
      </FioriDrawer>
    </div>
  );
}
