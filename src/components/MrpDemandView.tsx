import React, { useEffect, useState } from 'react';
import { Play, Plus } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS } from '../data/seedData';
import { formatNumber } from '../utils/formatters';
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

export function MrpDemandView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    selectedPlant,
    focusedDocId,
    navigateModule,
    navigateTCode,
    upsertPir,
    computeMrpRows,
    runMrpAndGeneratePrs,
  } = useErp();

  const [materialFilter, setMaterialFilter] = useState<string>(focusedDocId || 'ALL');
  const [pirDrawerOpen, setPirDrawerOpen] = useState(false);
  const [pirForm, setPirForm] = useState({
    id: undefined as string | undefined,
    materialId: state.materials[0]?.id || 'MAT-1001',
    plantId: '1010',
    period: '2026-12',
    forecastQty: 50,
    version: '00 Active',
  });

  useEffect(() => {
    if (activeTCode.code === 'MD61') {
      setPirForm({
        id: undefined,
        materialId: state.materials[0]?.id || 'MAT-1001',
        plantId: '1010',
        period: '2026-12',
        forecastQty: 50,
        version: '00 Active',
      });
      setPirDrawerOpen(true);
    }
    if (focusedDocId && focusedDocId.startsWith('MAT-')) {
      setMaterialFilter(focusedDocId);
    }
  }, [activeTCode.code, focusedDocId]);

  const mrpRows = computeMrpRows(selectedPlant, materialFilter);

  const handleSavePir = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = state.materials.find((m) => m.id === pirForm.materialId);
    upsertPir({
      id: pirForm.id,
      materialId: pirForm.materialId,
      plantId: pirForm.plantId,
      period: pirForm.period,
      forecastQty: pirForm.forecastQty,
      uom: mat?.uom || 'EA',
      version: pirForm.version,
    });
    setPirDrawerOpen(false);
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Demand Planning & MRP Engine"
        subtitle="Planned Independent Requirements (MD61/MD62), Live Net Requirements Calculation (MD04/MD07) & Auto-PR Generation (MD01/MD02)."
        actions={
          <>
            <button type="button" onClick={() => setPirDrawerOpen(true)} className={secondaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>Maintain PIR (MD61)</span>
            </button>
            <button
              type="button"
              onClick={() => runMrpAndGeneratePrs(selectedPlant, materialFilter)}
              className={primaryBtnClass}
            >
              <Play className="w-3.5 h-3.5" />
              <span>Run MRP ({materialFilter !== 'ALL' ? 'MD02' : 'MD01'})</span>
            </button>
          </>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('mrp-demand', id, tc)}
        tabs={[
          { id: 'mrp', label: 'Stock / Requirements & MRP', tcode: 'MD04' },
          { id: 'pir', label: 'Demand Forecast (PIRs)', tcode: 'MD61' },
        ]}
      />

      {/* MRP & STOCK/REQUIREMENTS LIST (MD01/MD02/MD04/MD07) */}
      {activeSubTab === 'mrp' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DDE3EA] rounded-md px-4 py-2.5">
            <div className="flex items-center gap-3 text-xs">
              <span className="font-medium text-[#475569]">Filter Material (MD02 / MD04):</span>
              <select
                value={materialFilter}
                onChange={(e) => setMaterialFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs border border-[#CBD5E1] rounded bg-white"
              >
                <option value="ALL">All Materials (Total MRP MD01)</option>
                {state.materials.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id} · {m.description}
                  </option>
                ))}
              </select>
            </div>
            <div className="text-[11px] font-mono text-[#64748B]">
              Last MRP Run: {state.lastMrpRunAt || 'Not run yet this session'}
            </div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium">Material / Plant</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unres. Stock</th>
                    <th className="px-3 py-2.5 text-right font-medium">Open PO / PR</th>
                    <th className="px-3 py-2.5 text-right font-medium">SO / PIR Demand</th>
                    <th className="px-3 py-2.5 text-right font-medium">Safety Stk</th>
                    <th className="px-3 py-2.5 text-right font-medium">Net Position</th>
                    <th className="px-3 py-2.5 text-right font-medium">DoS</th>
                    <th className="px-3 py-2.5 text-left font-medium">MRP Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {mrpRows.map((row) => (
                    <tr key={`${row.materialId}-${row.plantId}`} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5">
                        <div className="font-mono font-semibold text-[#0070F2]">
                          {row.materialId} · Plant {row.plantId}
                        </div>
                        <div className="text-[11px] text-[#64748B]">{row.description}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                        {formatNumber(row.unrestrictedStock)} {row.uom}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0057B8]">
                        +{formatNumber(row.openPoQty)} / +{formatNumber(row.openPrQty)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatNumber(row.salesOrderDemand)} / {formatNumber(row.pirDemand)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatNumber(row.safetyStock)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono tabular-nums font-semibold ${
                          row.netPosition < 0 ? 'text-[#B91C1C]' : 'text-[#107E3E]'
                        }`}
                      >
                        {row.netPosition > 0 ? `+${formatNumber(row.netPosition)}` : formatNumber(row.netPosition)}{' '}
                        {row.uom}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">{row.daysOfSupply} d</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <StatusTag
                            label={row.status}
                            tone={
                              row.status === 'Shortage'
                                ? 'danger'
                                : row.status === 'Below Safety'
                                ? 'warning'
                                : 'success'
                            }
                          />
                          {row.shortageQty > 0 && (
                            <button
                              type="button"
                              onClick={() => navigateTCode('ME5A')}
                              className="text-[11px] font-medium text-[#0070F2] hover:underline cursor-pointer"
                            >
                              ME5A
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* DEMAND FORECAST / PIRS (MD61 / MD62) */}
      {activeSubTab === 'pir' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#EEF2F6] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold">Planned Independent Requirements (PIRs)</h3>
              <p className="text-[11px] text-[#64748B]">Demand forecast driving MRP net requirements calculation</p>
            </div>
            <TCodeBadge code="MD62" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">PIR ID</th>
                  <th className="px-3 py-2.5 text-left font-medium">Material</th>
                  <th className="px-3 py-2.5 text-left font-medium">Plant</th>
                  <th className="px-3 py-2.5 text-left font-medium">Period</th>
                  <th className="px-3 py-2.5 text-right font-medium">Forecast Qty</th>
                  <th className="px-3 py-2.5 text-left font-medium">Version</th>
                  <th className="px-3 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.pirs.map((p) => {
                  const mat = state.materials.find((m) => m.id === p.materialId);
                  return (
                    <tr key={p.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{p.id}</td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono font-medium">{p.materialId}</span> · {mat?.description}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{p.plantId}</td>
                      <td className="px-3 py-2.5 font-mono">{p.period}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                        {formatNumber(p.forecastQty)} {p.uom}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{p.version}</td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setPirForm({
                              id: p.id,
                              materialId: p.materialId,
                              plantId: p.plantId,
                              period: p.period,
                              forecastQty: p.forecastQty,
                              version: p.version,
                            });
                            setPirDrawerOpen(true);
                          }}
                          className="text-xs font-medium text-[#0070F2] hover:underline cursor-pointer"
                        >
                          Edit (MD62)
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

      {/* PIR DRAWER */}
      <FioriDrawer
        open={pirDrawerOpen}
        title={pirForm.id ? `Change PIR ${pirForm.id}` : 'Create Planned Independent Req'}
        tcode={pirForm.id ? 'MD62' : 'MD61'}
        onClose={() => setPirDrawerOpen(false)}
      >
        <form onSubmit={handleSavePir} className="space-y-4">
          <div>
            <FieldLabel label="Material" />
            <select
              value={pirForm.materialId}
              onChange={(e) => setPirForm({ ...pirForm, materialId: e.target.value })}
              className={inputClass}
            >
              {state.materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} · {m.description}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Plant" />
              <select
                value={pirForm.plantId}
                onChange={(e) => setPirForm({ ...pirForm, plantId: e.target.value })}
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
              <FieldLabel label="Period (YYYY-MM)" />
              <input
                type="text"
                value={pirForm.period}
                onChange={(e) => setPirForm({ ...pirForm, period: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Forecast Qty" />
              <input
                type="number"
                min={1}
                value={pirForm.forecastQty}
                onChange={(e) => setPirForm({ ...pirForm, forecastQty: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setPirDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button type="submit" className={primaryBtnClass}>
              Save Forecast
            </button>
          </div>
        </form>
      </FioriDrawer>
    </div>
  );
}
