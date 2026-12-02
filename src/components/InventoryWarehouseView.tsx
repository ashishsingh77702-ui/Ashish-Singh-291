import React, { useEffect, useMemo, useState } from 'react';
import { Check, Eye, Plus, Search } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS, STORAGE_LOCATIONS } from '../data/seedData';
import { MaterialDocument, MovementType } from '../types/erp';
import { formatInr, formatNumber } from '../utils/formatters';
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

export function InventoryWarehouseView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    selectedPlant,
    selectedSloc,
    navigateModule,
    postGoodsMovement,
    createPhysicalInventory,
    enterPhysicalCount,
    postPhysicalDifferences,
    createStorageBin,
    createTransferOrder,
    confirmTransferOrder,
  } = useErp();

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'MMBE' | 'MB52' | 'MB5T' | 'MB5B'>('MMBE');
  const [mb5bDate, setMb5bDate] = useState('2026-12-01');
  const [legacyQuickMode, setLegacyQuickMode] = useState(false);

  // Goods Movement Form
  const [movForm, setMovForm] = useState<{
    movementType: MovementType;
    materialId: string;
    qty: number;
    plantId: string;
    slocId: string;
    destPlantId: string;
    destSlocId: string;
    batch: string;
    reasonCode: string;
  }>({
    movementType: '311',
    materialId: state.materials[0]?.id || 'MAT-1001',
    qty: 5,
    plantId: '1010',
    slocId: '0001',
    destPlantId: '1010',
    destSlocId: '0002',
    batch: '',
    reasonCode: 'Production Line Transfer',
  });

  // Material Document Detail Drawer (MB03)
  const [inspectDoc, setInspectDoc] = useState<MaterialDocument | null>(null);

  // Physical Inventory State
  const [piDrawerOpen, setPiDrawerOpen] = useState(false);
  const [piPlant, setPiPlant] = useState('1010');
  const [piSloc, setPiSloc] = useState('0001');
  const [piSelectedMats, setPiSelectedMats] = useState<string[]>(['MAT-1001', 'MAT-1002']);
  const [countInputs, setCountInputs] = useState<Record<string, Record<string, number>>>({});

  // WM Bin / Transfer Order State
  const [binDrawerOpen, setBinDrawerOpen] = useState(false);
  const [binForm, setBinForm] = useState({
    id: 'B-04-01',
    plantId: '1010',
    slocId: '0002',
    warehouseNo: 'WH1',
    storageType: '002 Pallet Shelf',
    maxCapacity: 300,
    status: 'Active' as const,
  });

  const [toDrawerOpen, setToDrawerOpen] = useState(false);
  const [toForm, setToForm] = useState({
    plantId: '1010',
    materialId: 'MAT-1003',
    qty: 10,
    sourceBin: 'B-02-01',
    destBin: 'DOCK-01',
    type: 'Picking' as 'Putaway' | 'Picking' | 'Bin-to-Bin',
  });

  useEffect(() => {
    if (['MMBE', 'MB52', 'MB5T', 'MB5B'].includes(activeTCode.code)) {
      setViewMode(activeTCode.code as 'MMBE' | 'MB52' | 'MB5T' | 'MB5B');
    }
    if (activeTCode.code === 'MB1B') {
      setLegacyQuickMode(true);
      setMovForm((f) => ({ ...f, movementType: '311' }));
    }
    if (activeTCode.code === 'MB1A') {
      setLegacyQuickMode(true);
      setMovForm((f) => ({ ...f, movementType: '201' }));
    }
    if (activeTCode.code === 'LS01N') setBinDrawerOpen(true);
    if (activeTCode.code === 'LT01') setToDrawerOpen(true);
  }, [activeTCode.code]);

  const filteredBalances = useMemo(() => {
    return state.stockBalances.filter((b) => {
      if (selectedPlant !== 'ALL' && b.plantId !== selectedPlant) return false;
      if (selectedSloc !== 'ALL' && b.slocId !== selectedSloc) return false;
      if (viewMode === 'MB5T' && b.inTransit <= 0) return false;
      if (search) {
        const mat = state.materials.find((m) => m.id === b.materialId);
        const q = search.toLowerCase();
        if (
          !b.materialId.toLowerCase().includes(q) &&
          !(mat?.description.toLowerCase().includes(q) || false)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [state.stockBalances, state.materials, selectedPlant, selectedSloc, viewMode, search]);

  const handlePostMovement = (e: React.FormEvent) => {
    e.preventDefault();
    postGoodsMovement({
      movementType: movForm.movementType,
      materialId: movForm.materialId,
      qty: movForm.qty,
      plantId: movForm.plantId,
      slocId: movForm.slocId,
      destPlantId: movForm.movementType === '301' ? movForm.destPlantId : movForm.plantId,
      destSlocId:
        movForm.movementType === '301' || movForm.movementType === '311'
          ? movForm.destSlocId
          : undefined,
      batch: movForm.batch,
      stockDestination: 'Unrestricted',
      reasonCode: movForm.reasonCode,
    });
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Inventory & Warehouse Management (IM / WM / EWM)"
        subtitle="Real-time Stock Balances, Goods Movements (201/261/301/311/551), Material Docs (MB51), Cycle Counting (MI01-MI07) & Warehouse Bins."
        actions={
          <>
            <button type="button" onClick={() => setBinDrawerOpen(true)} className={secondaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>New Bin (LS01N)</span>
            </button>
            <button type="button" onClick={() => setToDrawerOpen(true)} className={primaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>Transfer Order (LT01)</span>
            </button>
          </>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('inventory', id, tc)}
        tabs={[
          { id: 'overview', label: 'Stock Overview', tcode: 'MMBE' },
          { id: 'movements', label: 'Goods Movements', tcode: 'MB1B' },
          { id: 'documents', label: 'Material Docs Log', tcode: 'MB51' },
          { id: 'phys-inv', label: 'Physical Inventory', tcode: 'MI01' },
          { id: 'wm-bins', label: 'Warehouse & Bins', tcode: 'LX02' },
        ]}
      />

      {/* STOCK OVERVIEW (MMBE / MB52 / MB5T / MB5B) */}
      {activeSubTab === 'overview' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#DDE3EA] rounded-md px-4 py-2.5">
            <div className="flex items-center gap-1 bg-[#F1F5F9] p-1 rounded-md">
              {(['MMBE', 'MB52', 'MB5T', 'MB5B'] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-2.5 py-1 text-xs font-mono font-medium rounded cursor-pointer ${
                    viewMode === mode ? 'bg-white text-[#0070F2] shadow-sm' : 'text-[#475569]'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {viewMode === 'MB5B' && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#64748B]">Posting Date:</span>
                <input
                  type="date"
                  value={mb5bDate}
                  onChange={(e) => setMb5bDate(e.target.value)}
                  className="px-2 py-1 border border-[#CBD5E1] rounded text-xs font-mono"
                />
              </div>
            )}

            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by Material ID or name..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded"
              />
            </div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2.5 text-left font-medium">Material</th>
                    <th className="px-3 py-2.5 text-left font-medium">Plant / SLoc</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unrestricted</th>
                    <th className="px-3 py-2.5 text-right font-medium">Quality Insp.</th>
                    <th className="px-3 py-2.5 text-right font-medium">Blocked</th>
                    <th className="px-3 py-2.5 text-right font-medium">In-Transit</th>
                    <th className="px-3 py-2.5 text-right font-medium">Valuation (INR)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {filteredBalances.map((b) => {
                    const mat = state.materials.find((m) => m.id === b.materialId);
                    const totalQty = b.unrestricted + b.qualityInspection + b.blocked + b.inTransit;
                    const val = totalQty * (mat?.standardPrice || 0);
                    return (
                      <tr key={b.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2.5">
                          <div className="font-mono font-semibold text-[#0070F2]">{b.materialId}</div>
                          <div className="text-[11px] text-[#475569]">{mat?.description}</div>
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          {b.plantId} / {b.slocId}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold text-[#107E3E]">
                          {formatNumber(b.unrestricted)} {mat?.uom}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#B45309]">
                          {formatNumber(b.qualityInspection)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#B91C1C]">
                          {formatNumber(b.blocked)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#0057B8]">
                          {formatNumber(b.inTransit)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                          {formatInr(val)}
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

      {/* GOODS MOVEMENTS (MIGO 201/261/301/311/551 + MB1B/MB1A) */}
      {activeSubTab === 'movements' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <form onSubmit={handlePostMovement} className="bg-white border border-[#DDE3EA] rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E8F0]">
              <div>
                <h3 className="text-sm font-semibold">
                  {legacyQuickMode ? 'Legacy Quick-Entry Movement (MB1B / MB1A)' : 'MIGO Goods Movement'}
                </h3>
                <p className="text-[11px] text-[#64748B]">Issues (201/261), Transfers (301/311) &amp; Scrapping (551)</p>
              </div>
              <button
                type="button"
                onClick={() => setLegacyQuickMode((v) => !v)}
                className={`${secondaryBtnClass} !py-1 !px-2 text-[11px] font-mono`}
              >
                {legacyQuickMode ? 'Switch to MIGO' : 'Legacy MB1B/MB1A'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Movement Type" required />
                <select
                  value={movForm.movementType}
                  onChange={(e) => setMovForm({ ...movForm, movementType: e.target.value as MovementType })}
                  className={inputClass}
                >
                  <option value="311">311 - SLoc to SLoc Transfer</option>
                  <option value="301">301 - Plant to Plant Transfer</option>
                  <option value="201">201 - GI to Cost Center</option>
                  <option value="261">261 - GI to Production Order</option>
                  <option value="551">551 - Scrapping / Write-off</option>
                </select>
              </div>
              <div>
                <FieldLabel label="Material" required />
                <select
                  value={movForm.materialId}
                  onChange={(e) => setMovForm({ ...movForm, materialId: e.target.value })}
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

            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel label="Quantity" required />
                <input
                  type="number"
                  min={1}
                  required
                  value={movForm.qty}
                  onChange={(e) => setMovForm({ ...movForm, qty: Number(e.target.value) })}
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Source Plant" />
                <select
                  value={movForm.plantId}
                  onChange={(e) => setMovForm({ ...movForm, plantId: e.target.value })}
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
                <FieldLabel label="Source SLoc" />
                <select
                  value={movForm.slocId}
                  onChange={(e) => setMovForm({ ...movForm, slocId: e.target.value })}
                  className={inputClass}
                >
                  {STORAGE_LOCATIONS.filter((s) => s.plantId === movForm.plantId).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id} · {s.type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(movForm.movementType === '301' || movForm.movementType === '311') && (
              <div className="grid grid-cols-2 gap-3">
                {movForm.movementType === '301' && (
                  <div>
                    <FieldLabel label="Receiving Plant" />
                    <select
                      value={movForm.destPlantId}
                      onChange={(e) => setMovForm({ ...movForm, destPlantId: e.target.value })}
                      className={inputClass}
                    >
                      {PLANTS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.id} · {p.city}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <FieldLabel label="Receiving SLoc" />
                  <input
                    type="text"
                    value={movForm.destSlocId}
                    onChange={(e) => setMovForm({ ...movForm, destSlocId: e.target.value })}
                    className={inputClass}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel label="Batch Number" />
                <input
                  type="text"
                  value={movForm.batch}
                  onChange={(e) => setMovForm({ ...movForm, batch: e.target.value })}
                  placeholder="Optional"
                  className={inputClass}
                />
              </div>
              <div>
                <FieldLabel label="Reason / Reference" />
                <input
                  type="text"
                  value={movForm.reasonCode}
                  onChange={(e) => setMovForm({ ...movForm, reasonCode: e.target.value })}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button type="submit" className={primaryBtnClass}>
                <Check className="w-3.5 h-3.5" />
                <span>Post Movement ({movForm.movementType})</span>
              </button>
            </div>
          </form>

          <div className="bg-white border border-[#DDE3EA] rounded-md p-5">
            <h3 className="text-sm font-semibold mb-3">Available Unrestricted Stock at {movForm.plantId}</h3>
            <div className="divide-y divide-[#F1F5F9]">
              {state.stockBalances
                .filter((b) => b.plantId === movForm.plantId)
                .map((b) => (
                  <div key={b.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-semibold text-[#0070F2]">{b.materialId}</span>
                      <span className="text-[#64748B] ml-2 font-mono">SLoc {b.slocId}</span>
                    </div>
                    <span className="font-mono tabular-nums font-medium">{formatNumber(b.unrestricted)}</span>
                  </div>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* MATERIAL DOCUMENTS LOG (MB51 / MB03) */}
      {activeSubTab === 'documents' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">MatDoc #</th>
                  <th className="px-3 py-2.5 text-left font-medium">Date</th>
                  <th className="px-3 py-2.5 text-left font-medium">MvT</th>
                  <th className="px-3 py-2.5 text-left font-medium">Material / Batch</th>
                  <th className="px-3 py-2.5 text-left font-medium">Plant / SLoc</th>
                  <th className="px-3 py-2.5 text-right font-medium">Qty</th>
                  <th className="px-3 py-2.5 text-right font-medium">Value (INR)</th>
                  <th className="px-3 py-2.5 text-left font-medium">Reference</th>
                  <th className="px-3 py-2.5 text-right font-medium">MB03</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.materialDocuments.map((doc) => (
                  <tr key={doc.id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{doc.id}</td>
                    <td className="px-3 py-2.5 font-mono">{doc.postingDate}</td>
                    <td className="px-3 py-2.5">
                      <StatusTag
                        label={doc.movementType}
                        tone={
                          doc.movementType === '101' || doc.movementType === '701'
                            ? 'success'
                            : doc.movementType === '551' || doc.movementType === '702'
                            ? 'danger'
                            : 'info'
                        }
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-mono font-medium">{doc.materialId}</span> ·{' '}
                      <span className="text-[11px] text-[#64748B] font-mono">{doc.batch}</span>
                    </td>
                    <td className="px-3 py-2.5 font-mono">
                      {doc.plantId}/{doc.slocId}
                      {doc.destSlocId ? ` -> ${doc.destPlantId || doc.plantId}/${doc.destSlocId}` : ''}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                      {formatNumber(doc.qty)} {doc.uom}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">{formatInr(doc.valueInr)}</td>
                    <td className="px-3 py-2.5 font-mono text-[#475569]">{doc.referenceDoc || doc.reasonCode || '-'}</td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => setInspectDoc(doc)}
                        className="inline-flex items-center gap-1 text-[#0070F2] hover:underline cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PHYSICAL INVENTORY (MI01 / MI04 / MI07) */}
      {activeSubTab === 'phys-inv' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center bg-white border border-[#DDE3EA] rounded-md px-4 py-3">
            <div>
              <h3 className="text-sm font-semibold">Cycle Counting &amp; Physical Inventory Reconciliation</h3>
              <p className="text-[11px] text-[#64748B]">Create Doc (MI01) -&gt; Enter Count (MI04) -&gt; Post Variance 701/702 (MI07)</p>
            </div>
            <button type="button" onClick={() => setPiDrawerOpen(true)} className={primaryBtnClass}>
              <Plus className="w-3.5 h-3.5" />
              <span>New Phys Inv Doc (MI01)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4">
            {state.physicalInventories.map((pi) => (
              <div key={pi.id} className="bg-white border border-[#DDE3EA] rounded-md p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#EEF2F6]">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-semibold text-[#0070F2]">{pi.id}</span>
                    <span className="text-xs text-[#64748B] font-mono">
                      Plant {pi.plantId} / SLoc {pi.slocId} · {pi.countDate}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusTag
                      label={pi.status}
                      tone={pi.status === 'Posted' ? 'success' : pi.status === 'Counted' ? 'info' : 'warning'}
                    />
                    {pi.status !== 'Posted' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const map: Record<string, number> = {};
                            pi.items.forEach((it) => {
                              map[it.materialId] =
                                countInputs[pi.id]?.[it.materialId] ?? it.countedQty ?? it.bookQty;
                            });
                            enterPhysicalCount(pi.id, map);
                          }}
                          className={secondaryBtnClass}
                        >
                          Save Count (MI04)
                        </button>
                        <button
                          type="button"
                          onClick={() => postPhysicalDifferences(pi.id)}
                          className={primaryBtnClass}
                        >
                          Post Differences (MI07)
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <table className="w-full text-xs">
                  <thead className="text-[#556B82] border-b border-[#E2E8F0]">
                    <tr>
                      <th className="py-1.5 text-left font-medium">Material</th>
                      <th className="py-1.5 text-right font-medium">Book Qty</th>
                      <th className="py-1.5 text-right font-medium">Counted Qty</th>
                      <th className="py-1.5 text-right font-medium">Variance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F1F5F9]">
                    {pi.items.map((it) => {
                      const val = countInputs[pi.id]?.[it.materialId] ?? it.countedQty ?? it.bookQty;
                      const diff = val - it.bookQty;
                      return (
                        <tr key={it.materialId}>
                          <td className="py-2 font-mono font-medium">{it.materialId}</td>
                          <td className="py-2 text-right font-mono tabular-nums">
                            {it.bookQty} {it.uom}
                          </td>
                          <td className="py-2 text-right">
                            {pi.status === 'Posted' ? (
                              <span className="font-mono tabular-nums">
                                {it.countedQty} {it.uom}
                              </span>
                            ) : (
                              <input
                                type="number"
                                value={val}
                                onChange={(e) =>
                                  setCountInputs((prev) => ({
                                    ...prev,
                                    [pi.id]: {
                                      ...(prev[pi.id] || {}),
                                      [it.materialId]: Number(e.target.value),
                                    },
                                  }))
                                }
                                className="w-24 px-2 py-1 text-right font-mono border border-[#CBD5E1] rounded"
                              />
                            )}
                          </td>
                          <td
                            className={`py-2 text-right font-mono tabular-nums font-semibold ${
                              diff === 0 ? 'text-[#107E3E]' : 'text-[#B91C1C]'
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff} {it.uom}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* WAREHOUSE & BINS (LS01N / LS24 / LT01 / LT10 / LX02) */}
      {activeSubTab === 'wm-bins' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold">Storage Bins &amp; Dock Slots (LX02 / LS01N)</h3>
                <p className="text-[11px] text-[#64748B]">Bin occupancy &amp; shipping staging zones</p>
              </div>
              <TCodeBadge code="LX02" />
            </div>
            <div className="space-y-2">
              {state.storageBins.map((bin) => {
                const quants = state.binQuants.filter((q) => q.binId === bin.id && q.plantId === bin.plantId);
                const occ = quants.reduce((s, q) => s + q.qty, 0);
                return (
                  <div key={`${bin.plantId}-${bin.id}`} className="p-3 border border-[#E2E8F0] rounded-md flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold text-[#0070F2]">
                        {bin.id} · Plant {bin.plantId}/{bin.slocId}
                      </div>
                      <div className="text-[11px] text-[#64748B]">
                        {bin.warehouseNo} · {bin.storageType}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono tabular-nums">
                        {formatNumber(occ)} / {formatNumber(bin.maxCapacity)}
                      </div>
                      <StatusTag
                        label={bin.status}
                        tone={bin.status === 'Dock Staging' ? 'info' : bin.status === 'Active' ? 'success' : 'warning'}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-4">
            <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">Bin Quants &amp; Batches (LS24)</h3>
                <TCodeBadge code="LS24" />
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                {state.binQuants.map((q) => (
                  <div key={q.id} className="py-2 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono font-semibold">{q.binId}</span> ·{' '}
                      <span className="font-mono text-[#0070F2]">{q.materialId}</span>
                      <div className="text-[11px] text-[#64748B] font-mono">Batch {q.batch}</div>
                    </div>
                    <div className="text-right font-mono tabular-nums font-medium">
                      {formatNumber(q.qty)} {q.uom}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold">Warehouse Transfer Orders (LT01 / LT10)</h3>
                <TCodeBadge code="LT10" />
              </div>
              <div className="divide-y divide-[#F1F5F9]">
                {state.transferOrders.map((to) => (
                  <div key={to.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="font-mono font-semibold text-[#0070F2]">
                        {to.id} · {to.type}
                      </div>
                      <div className="text-[11px] text-[#64748B] font-mono">
                        {to.materialId}: {to.qty} {to.uom} ({to.sourceBin} -&gt; {to.destBin})
                      </div>
                    </div>
                    {to.status === 'Open' ? (
                      <button
                        type="button"
                        onClick={() => confirmTransferOrder(to.id)}
                        className="text-xs font-medium text-[#107E3E] hover:underline cursor-pointer"
                      >
                        Confirm (LT10)
                      </button>
                    ) : (
                      <StatusTag label="Confirmed" tone="success" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MB03 MATERIAL DOC INSPECTOR */}
      <FioriDrawer
        open={Boolean(inspectDoc)}
        title={`Material Document ${inspectDoc?.id || ''}`}
        tcode="MB03"
        onClose={() => setInspectDoc(null)}
      >
        {inspectDoc && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3 p-3 bg-[#F8FAFC] border border-[#E2E8F0] rounded">
              <div>
                <div className="text-[#64748B]">Posting Date</div>
                <div className="font-mono font-semibold">{inspectDoc.postingDate}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Movement Type</div>
                <div className="font-mono font-semibold">
                  {inspectDoc.movementType} · {inspectDoc.movementLabel}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Material</div>
                <div className="font-mono font-semibold">{inspectDoc.materialId}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Quantity &amp; Value</div>
                <div className="font-mono font-semibold">
                  {inspectDoc.qty} {inspectDoc.uom} · {formatInr(inspectDoc.valueInr)}
                </div>
              </div>
              <div>
                <div className="text-[#64748B]">Batch</div>
                <div className="font-mono">{inspectDoc.batch}</div>
              </div>
              <div>
                <div className="text-[#64748B]">Reference</div>
                <div className="font-mono">{inspectDoc.referenceDoc || inspectDoc.reasonCode || '-'}</div>
              </div>
            </div>
          </div>
        )}
      </FioriDrawer>

      {/* CREATE PHYSICAL INV DOC DRAWER (MI01) */}
      <FioriDrawer open={piDrawerOpen} title="Create Physical Inventory Doc" tcode="MI01" onClose={() => setPiDrawerOpen(false)}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Plant" />
              <select value={piPlant} onChange={(e) => setPiPlant(e.target.value)} className={inputClass}>
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.id}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="SLoc" />
              <input type="text" value={piSloc} onChange={(e) => setPiSloc(e.target.value)} className={inputClass} />
            </div>
          </div>
          <div>
            <FieldLabel label="Select Materials for Cycle Count" />
            <div className="space-y-1.5 border border-[#E2E8F0] rounded p-3 max-h-56 overflow-y-auto">
              {state.materials.map((m) => (
                <label key={m.id} className="flex items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={piSelectedMats.includes(m.id)}
                    onChange={(e) => {
                      setPiSelectedMats((prev) =>
                        e.target.checked ? [...prev, m.id] : prev.filter((x) => x !== m.id)
                      );
                    }}
                  />
                  <span className="font-mono font-medium">{m.id}</span>
                  <span className="text-[#475569] truncate">{m.description}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setPiDrawerOpen(false)} className={secondaryBtnClass}>
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                if (piSelectedMats.length > 0) {
                  createPhysicalInventory(piPlant, piSloc, piSelectedMats);
                }
                setPiDrawerOpen(false);
              }}
              className={primaryBtnClass}
            >
              Create Count Doc
            </button>
          </div>
        </div>
      </FioriDrawer>

      {/* CREATE STORAGE BIN DRAWER (LS01N) */}
      <FioriDrawer open={binDrawerOpen} title="Create Warehouse Storage Bin" tcode="LS01N" onClose={() => setBinDrawerOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createStorageBin(binForm);
            setBinDrawerOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Bin Coordinate" required />
              <input type="text" required value={binForm.id} onChange={(e) => setBinForm({ ...binForm, id: e.target.value })} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="Storage Type" />
              <input type="text" value={binForm.storageType} onChange={(e) => setBinForm({ ...binForm, storageType: e.target.value })} className={inputClass} />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Plant" />
              <select value={binForm.plantId} onChange={(e) => setBinForm({ ...binForm, plantId: e.target.value })} className={inputClass}>
                {PLANTS.map((p) => (
                  <option key={p.id} value={p.id}>{p.id}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="SLoc" />
              <input type="text" value={binForm.slocId} onChange={(e) => setBinForm({ ...binForm, slocId: e.target.value })} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="Max Capacity" />
              <input type="number" value={binForm.maxCapacity} onChange={(e) => setBinForm({ ...binForm, maxCapacity: Number(e.target.value) })} className={inputClass} />
            </div>
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setBinDrawerOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" className={primaryBtnClass}>Create Bin</button>
          </div>
        </form>
      </FioriDrawer>

      {/* CREATE TRANSFER ORDER DRAWER (LT01) */}
      <FioriDrawer open={toDrawerOpen} title="Create WM Transfer Order" tcode="LT01" onClose={() => setToDrawerOpen(false)}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const mat = state.materials.find((m) => m.id === toForm.materialId);
            createTransferOrder({ ...toForm, uom: mat?.uom || 'EA' });
            setToDrawerOpen(false);
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Task Type" />
              <select value={toForm.type} onChange={(e) => setToForm({ ...toForm, type: e.target.value as 'Putaway' | 'Picking' | 'Bin-to-Bin' })} className={inputClass}>
                <option value="Picking">Picking</option>
                <option value="Putaway">Putaway</option>
                <option value="Bin-to-Bin">Bin-to-Bin</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Material" />
              <select value={toForm.materialId} onChange={(e) => setToForm({ ...toForm, materialId: e.target.value })} className={inputClass}>
                {state.materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.id}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Source Bin" />
              <select value={toForm.sourceBin} onChange={(e) => setToForm({ ...toForm, sourceBin: e.target.value })} className={inputClass}>
                {state.storageBins.map((b) => (
                  <option key={`${b.plantId}-${b.id}`} value={b.id}>{b.id}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Dest Bin" />
              <select value={toForm.destBin} onChange={(e) => setToForm({ ...toForm, destBin: e.target.value })} className={inputClass}>
                {state.storageBins.map((b) => (
                  <option key={`${b.plantId}-${b.id}`} value={b.id}>{b.id}</option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel label="Qty" />
              <input type="number" min={1} value={toForm.qty} onChange={(e) => setToForm({ ...toForm, qty: Number(e.target.value) })} className={inputClass} />
            </div>
          </div>
          <div className="pt-3 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setToDrawerOpen(false)} className={secondaryBtnClass}>Cancel</button>
            <button type="submit" className={primaryBtnClass}>Create Transfer Order</button>
          </div>
        </form>
      </FioriDrawer>
    </div>
  );
}
