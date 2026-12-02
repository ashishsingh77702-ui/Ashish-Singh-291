import React, { useEffect, useState } from 'react';
import { Edit2, Eye, Plus, Search } from 'lucide-react';
import { useErp } from '../context/ErpContext';
import {
  COMPANY_CODES,
  PLANTS,
  SHIPPING_POINTS,
  STORAGE_LOCATIONS,
  TRANSPORT_LANES,
} from '../data/seedData';
import { CustomerMaster, MaterialMaster, MaterialType, MrpType, PriceControl, UoM, VendorMaster } from '../types/erp';
import { formatInr, formatNumber, nextDocId } from '../utils/formatters';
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

export function MasterDataView() {
  const {
    state,
    activeSubTab,
    activeTCode,
    focusedDocId,
    navigateModule,
    saveMaterial,
    saveVendor,
    saveCustomer,
  } = useErp();

  const [search, setSearch] = useState('');
  const [matDrawer, setMatDrawer] = useState<{ open: boolean; mode: 'create' | 'edit' | 'display'; item?: MaterialMaster }>({
    open: false,
    mode: 'display',
  });
  const [vndDrawer, setVndDrawer] = useState<{ open: boolean; mode: 'create' | 'edit' | 'display'; item?: VendorMaster }>({
    open: false,
    mode: 'display',
  });
  const [cusDrawer, setCusDrawer] = useState<{ open: boolean; mode: 'create' | 'edit' | 'display'; item?: CustomerMaster }>({
    open: false,
    mode: 'display',
  });

  // Material Form State
  const [matForm, setMatForm] = useState<MaterialMaster>({
    id: '',
    description: '',
    type: 'RAW',
    uom: 'EA',
    valuationClass: '3000',
    priceControl: 'V',
    standardPrice: 1000,
    mrpType: 'PD',
    safetyStock: 20,
    reorderPoint: 40,
    plants: ['1010'],
    weightKgPerUnit: 1,
  });

  // Vendor Form State
  const [vndForm, setVndForm] = useState<VendorMaster>({
    id: '',
    name: '',
    city: '',
    country: 'IN',
    gstin: '',
    complianceStatus: 'Verified',
    paymentTerms: 'NT30',
    incoterms: 'DDP',
    plannedDeliveryDays: 5,
    rating: 4.5,
  });

  // Customer Form State
  const [cusForm, setCusForm] = useState<CustomerMaster>({
    id: '',
    name: '',
    city: '',
    country: 'IN',
    shippingPoint: 'SP10',
    creditLimit: 25000000,
    creditUsed: 0,
    route: 'Domestic Trunk',
    deliveryPriority: '02 Standard',
  });

  // React to direct T-code entry (e.g. MM01, XK01, XD01, MM02, MM03)
  useEffect(() => {
    if (activeTCode.code === 'MM01') {
      openMaterialDrawer('create');
    } else if ((activeTCode.code === 'MM02' || activeTCode.code === 'MM03') && focusedDocId) {
      const m = state.materials.find((x) => x.id === focusedDocId);
      if (m) openMaterialDrawer(activeTCode.code === 'MM02' ? 'edit' : 'display', m);
    } else if (activeTCode.code === 'XK01') {
      openVendorDrawer('create');
    } else if (activeTCode.code === 'XD01') {
      openCustomerDrawer('create');
    }
  }, [activeTCode.code, focusedDocId]);

  const openMaterialDrawer = (mode: 'create' | 'edit' | 'display', item?: MaterialMaster) => {
    if (mode === 'create') {
      setMatForm({
        id: nextDocId('MAT-', state.materials.map((m) => m.id), 1008),
        description: '',
        type: 'RAW',
        uom: 'EA',
        valuationClass: '3000',
        priceControl: 'V',
        standardPrice: 1200,
        mrpType: 'PD',
        safetyStock: 25,
        reorderPoint: 50,
        plants: ['1010'],
        weightKgPerUnit: 5,
      });
    } else if (item) {
      setMatForm({ ...item });
    }
    setMatDrawer({ open: true, mode, item });
  };

  const openVendorDrawer = (mode: 'create' | 'edit' | 'display', item?: VendorMaster) => {
    if (mode === 'create') {
      setVndForm({
        id: nextDocId('VND-', state.vendors.map((v) => v.id), 2006),
        name: '',
        city: 'Pune, MH',
        country: 'IN',
        gstin: '27AAACC0000A1Z5',
        complianceStatus: 'Verified',
        paymentTerms: 'NT30',
        incoterms: 'DDP',
        plannedDeliveryDays: 5,
        rating: 4.5,
      });
    } else if (item) {
      setVndForm({ ...item });
    }
    setVndDrawer({ open: true, mode, item });
  };

  const openCustomerDrawer = (mode: 'create' | 'edit' | 'display', item?: CustomerMaster) => {
    if (mode === 'create') {
      setCusForm({
        id: nextDocId('CUS-', state.customers.map((c) => c.id), 3005),
        name: '',
        city: 'Bengaluru, KA',
        country: 'IN',
        shippingPoint: 'SP20',
        creditLimit: 30000000,
        creditUsed: 0,
        route: 'BLR Industrial Corridor',
        deliveryPriority: '01 High',
      });
    } else if (item) {
      setCusForm({ ...item });
    }
    setCusDrawer({ open: true, mode, item });
  };

  const handleSaveMat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!matForm.description.trim()) return;
    saveMaterial(matForm, matDrawer.mode === 'create');
    setMatDrawer({ open: false, mode: 'display' });
  };

  const handleSaveVnd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vndForm.name.trim()) return;
    saveVendor(vndForm, vndDrawer.mode === 'create');
    setVndDrawer({ open: false, mode: 'display' });
  };

  const handleSaveCus = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cusForm.name.trim()) return;
    saveCustomer(cusForm, cusDrawer.mode === 'create');
    setCusDrawer({ open: false, mode: 'display' });
  };

  return (
    <div className="space-y-4">
      <ModuleHeader
        tcode={activeTCode.code}
        title="Master Data Management"
        subtitle="Centralized Material, Business Partner (Vendor & Customer), and Organizational Network Master."
        actions={
          <>
            {activeSubTab === 'materials' && (
              <button type="button" onClick={() => openMaterialDrawer('create')} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Create Material (MM01)</span>
              </button>
            )}
            {activeSubTab === 'vendors' && (
              <button type="button" onClick={() => openVendorDrawer('create')} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Create Vendor (XK01)</span>
              </button>
            )}
            {activeSubTab === 'customers' && (
              <button type="button" onClick={() => openCustomerDrawer('create')} className={primaryBtnClass}>
                <Plus className="w-3.5 h-3.5" />
                <span>Create Customer (XD01)</span>
              </button>
            )}
          </>
        }
      />

      <SubTabBar
        active={activeSubTab}
        onSelect={(id, tc) => navigateModule('master-data', id, tc)}
        tabs={[
          { id: 'materials', label: 'Materials Catalog', tcode: 'MM60' },
          { id: 'vendors', label: 'Vendors & BP', tcode: 'MKVZ' },
          { id: 'customers', label: 'Customers & BP', tcode: 'VD03' },
          { id: 'org', label: 'Org & Network Structure', tcode: 'OX09' },
        ]}
      />

      {activeSubTab !== 'org' && (
        <div className="flex items-center justify-between gap-3 bg-white border border-[#DDE3EA] rounded-md px-3.5 py-2.5">
          <div className="relative flex-1 max-w-md">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter master records by ID, description, city, GSTIN..."
              className="w-full pl-8 pr-3 py-1.5 text-xs border border-[#CBD5E1] rounded focus:outline-none focus:border-[#0070F2]"
            />
          </div>
          <span className="text-xs text-[#64748B] font-mono">
            {activeSubTab === 'materials' && `${state.materials.length} Materials`}
            {activeSubTab === 'vendors' && `${state.vendors.length} Vendors`}
            {activeSubTab === 'customers' && `${state.customers.length} Customers`}
          </span>
        </div>
      )}

      {/* MATERIALS TAB (MM01/MM02/MM03/MM60) */}
      {activeSubTab === 'materials' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">Material ID</th>
                  <th className="px-3 py-2.5 text-left font-medium">Description</th>
                  <th className="px-3 py-2.5 text-left font-medium">Type / UoM</th>
                  <th className="px-3 py-2.5 text-left font-medium">Val. Class / Ctrl</th>
                  <th className="px-3 py-2.5 text-right font-medium">Unit Price (INR)</th>
                  <th className="px-3 py-2.5 text-left font-medium">MRP</th>
                  <th className="px-3 py-2.5 text-right font-medium">Safety / ROP</th>
                  <th className="px-3 py-2.5 text-left font-medium">Plants</th>
                  <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.materials
                  .filter(
                    (m) =>
                      !search ||
                      m.id.toLowerCase().includes(search.toLowerCase()) ||
                      m.description.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((m) => (
                    <tr key={m.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{m.id}</td>
                      <td className="px-3 py-2.5 font-medium text-[#1D2D3E]">{m.description}</td>
                      <td className="px-3 py-2.5 font-mono">
                        <StatusTag label={m.type} tone={m.type === 'FIN' ? 'info' : 'neutral'} />{' '}
                        <span className="ml-1 text-[#475569]">{m.uom}</span>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#475569]">
                        {m.valuationClass} / {m.priceControl}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                        {formatInr(m.standardPrice)}
                      </td>
                      <td className="px-3 py-2.5 font-mono">{m.mrpType}</td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatNumber(m.safetyStock)} / {formatNumber(m.reorderPoint)}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-[#475569]">
                        {m.plants.join(', ')}
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openMaterialDrawer('display', m)}
                          className="inline-flex items-center gap-1 text-[#475569] hover:text-[#1D2D3E] cursor-pointer"
                          title="Display Material (MM03)"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>MM03</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openMaterialDrawer('edit', m)}
                          className="inline-flex items-center gap-1 text-[#0070F2] hover:underline cursor-pointer"
                          title="Change Material (MM02)"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          <span>MM02</span>
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* VENDORS TAB (XK01/BP/MK03/MKVZ) */}
      {activeSubTab === 'vendors' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">Vendor ID</th>
                  <th className="px-3 py-2.5 text-left font-medium">Business Partner Name</th>
                  <th className="px-3 py-2.5 text-left font-medium">GSTIN / Tax ID</th>
                  <th className="px-3 py-2.5 text-left font-medium">Compliance</th>
                  <th className="px-3 py-2.5 text-left font-medium">Terms / Incoterms</th>
                  <th className="px-3 py-2.5 text-right font-medium">Lead Time</th>
                  <th className="px-3 py-2.5 text-right font-medium">Rating</th>
                  <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.vendors
                  .filter(
                    (v) =>
                      !search ||
                      v.id.toLowerCase().includes(search.toLowerCase()) ||
                      v.name.toLowerCase().includes(search.toLowerCase()) ||
                      v.gstin.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((v) => (
                    <tr key={v.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{v.id}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[#1D2D3E]">{v.name}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {v.city}, {v.country}
                        </div>
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[#334155]">{v.gstin}</td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={v.complianceStatus}
                          tone={
                            v.complianceStatus === 'Verified'
                              ? 'success'
                              : v.complianceStatus === 'Pending Audit'
                              ? 'warning'
                              : 'danger'
                          }
                        />
                      </td>
                      <td className="px-3 py-2.5 font-mono">
                        {v.paymentTerms} · {v.incoterms}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {v.plannedDeliveryDays} d
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums font-semibold">
                        {v.rating.toFixed(1)} / 5
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openVendorDrawer('display', v)}
                          className="text-[#475569] hover:text-[#1D2D3E] cursor-pointer"
                        >
                          MK03
                        </button>
                        <button
                          type="button"
                          onClick={() => openVendorDrawer('edit', v)}
                          className="text-[#0070F2] hover:underline cursor-pointer"
                        >
                          Edit BP
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* CUSTOMERS TAB (XD01/BP/VD03) */}
      {activeSubTab === 'customers' && (
        <div className="bg-white border border-[#DDE3EA] rounded-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="px-3 py-2.5 text-left font-medium">Customer ID</th>
                  <th className="px-3 py-2.5 text-left font-medium">Account Name</th>
                  <th className="px-3 py-2.5 text-left font-medium">Shipping Pt / Route</th>
                  <th className="px-3 py-2.5 text-left font-medium">Priority</th>
                  <th className="px-3 py-2.5 text-right font-medium">Credit Limit</th>
                  <th className="px-3 py-2.5 text-right font-medium">Exposure</th>
                  <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {state.customers
                  .filter(
                    (c) =>
                      !search ||
                      c.id.toLowerCase().includes(search.toLowerCase()) ||
                      c.name.toLowerCase().includes(search.toLowerCase())
                  )
                  .map((c) => (
                    <tr key={c.id} className="hover:bg-[#F8FAFC]">
                      <td className="px-3 py-2.5 font-mono font-semibold text-[#0070F2]">{c.id}</td>
                      <td className="px-3 py-2.5">
                        <div className="font-medium text-[#1D2D3E]">{c.name}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {c.city}, {c.country}
                        </div>
                      </td>
                      <td className="px-3 py-2.5">
                        <span className="font-mono font-medium">{c.shippingPoint}</span> · {c.route}
                      </td>
                      <td className="px-3 py-2.5">
                        <StatusTag
                          label={c.deliveryPriority}
                          tone={c.deliveryPriority.startsWith('01') ? 'warning' : 'neutral'}
                        />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatInr(c.creditLimit)}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                        {formatInr(c.creditUsed)}
                      </td>
                      <td className="px-3 py-2.5 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openCustomerDrawer('display', c)}
                          className="text-[#475569] hover:text-[#1D2D3E] cursor-pointer"
                        >
                          VD03
                        </button>
                        <button
                          type="button"
                          onClick={() => openCustomerDrawer('edit', c)}
                          className="text-[#0070F2] hover:underline cursor-pointer"
                        >
                          Edit BP
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ORG & NETWORK MASTER (OX09) */}
      {activeSubTab === 'org' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Company Codes &amp; Plants</h3>
              <TCodeBadge code="OX10" />
            </div>
            <div className="space-y-2 mb-4">
              {COMPANY_CODES.map((cc) => (
                <div key={cc.id} className="p-2.5 bg-[#F8FAFC] border border-[#E2E8F0] rounded text-xs flex justify-between">
                  <div>
                    <span className="font-mono font-semibold text-[#0070F2]">{cc.id}</span> · {cc.name}
                  </div>
                  <span className="font-mono text-[#64748B]">{cc.currency} / {cc.country}</span>
                </div>
              ))}
            </div>
            <table className="w-full text-xs border-t border-[#E2E8F0]">
              <thead className="text-[#556B82]">
                <tr>
                  <th className="py-2 text-left font-medium">Plant</th>
                  <th className="py-2 text-left font-medium">Facility Name</th>
                  <th className="py-2 text-left font-medium">CoCd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {PLANTS.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 font-mono font-semibold">{p.id}</td>
                    <td className="py-2">{p.name} ({p.city})</td>
                    <td className="py-2 font-mono">{p.companyCode}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-md p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Storage Locations &amp; Shipping Points</h3>
              <TCodeBadge code="OX09" />
            </div>
            <table className="w-full text-xs mb-4">
              <thead className="text-[#556B82] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-1.5 text-left font-medium">Plant / SLoc</th>
                  <th className="py-1.5 text-left font-medium">Description</th>
                  <th className="py-1.5 text-left font-medium">Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9]">
                {STORAGE_LOCATIONS.map((s) => (
                  <tr key={`${s.plantId}-${s.id}`}>
                    <td className="py-1.5 font-mono font-semibold">{s.plantId} / {s.id}</td>
                    <td className="py-1.5">{s.name}</td>
                    <td className="py-1.5"><StatusTag label={s.type} tone="neutral" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-[#E2E8F0] pt-3">
              <div className="text-xs font-semibold mb-2">Shipping Points</div>
              <div className="space-y-1.5">
                {SHIPPING_POINTS.map((sp) => (
                  <div key={sp.id} className="text-xs flex justify-between text-[#334155]">
                    <span><strong className="font-mono">{sp.id}</strong> · {sp.name}</span>
                    <span className="font-mono text-[#64748B]">Plant {sp.plantId} · {sp.loadingTimeHrs}h load</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="bg-white border border-[#DDE3EA] rounded-md p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Transport Lanes, Carriers &amp; Warehouse Bins</h3>
              <span className="font-mono text-[11px] text-[#64748B]">{state.storageBins.length} Active Bins</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-[#F8FAFC] text-[#556B82] border-b border-[#E2E8F0]">
                  <tr>
                    <th className="px-3 py-2 text-left font-medium">Lane ID</th>
                    <th className="px-3 py-2 text-left font-medium">Origin Plant</th>
                    <th className="px-3 py-2 text-left font-medium">Destination</th>
                    <th className="px-3 py-2 text-left font-medium">Primary Carrier</th>
                    <th className="px-3 py-2 text-right font-medium">Distance</th>
                    <th className="px-3 py-2 text-right font-medium">Transit</th>
                    <th className="px-3 py-2 text-right font-medium">Rate / MT</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {TRANSPORT_LANES.map((l) => (
                    <tr key={l.id}>
                      <td className="px-3 py-2 font-mono font-semibold">{l.id}</td>
                      <td className="px-3 py-2 font-mono">{l.originPlant}</td>
                      <td className="px-3 py-2">{l.destination}</td>
                      <td className="px-3 py-2 font-medium">{l.carrier}</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatNumber(l.distanceKm)} km</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{l.transitDays} d</td>
                      <td className="px-3 py-2 text-right font-mono tabular-nums">{formatInr(l.baseRatePerTon)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MATERIAL DRAWER (MM01/MM02/MM03) */}
      <FioriDrawer
        open={matDrawer.open}
        title={
          matDrawer.mode === 'create'
            ? 'Create Material Master'
            : matDrawer.mode === 'edit'
            ? `Change Material ${matForm.id}`
            : `Display Material ${matForm.id}`
        }
        tcode={matDrawer.mode === 'create' ? 'MM01' : matDrawer.mode === 'edit' ? 'MM02' : 'MM03'}
        onClose={() => setMatDrawer({ open: false, mode: 'display' })}
      >
        <form onSubmit={handleSaveMat} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Material ID" required />
              <input
                type="text"
                disabled={matDrawer.mode !== 'create'}
                value={matForm.id}
                onChange={(e) => setMatForm({ ...matForm, id: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Material Type" required />
              <select
                disabled={matDrawer.mode === 'display'}
                value={matForm.type}
                onChange={(e) => setMatForm({ ...matForm, type: e.target.value as MaterialType })}
                className={inputClass}
              >
                <option value="RAW">RAW - Raw Material</option>
                <option value="SEMI">SEMI - Semifinished</option>
                <option value="FIN">FIN - Finished Product</option>
                <option value="PKG">PKG - Packaging</option>
              </select>
            </div>
          </div>

          <div>
            <FieldLabel label="Material Description" required />
            <input
              type="text"
              required
              disabled={matDrawer.mode === 'display'}
              value={matForm.description}
              onChange={(e) => setMatForm({ ...matForm, description: e.target.value })}
              placeholder="e.g. Precision Forged Differential Gear"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Base UoM" />
              <select
                disabled={matDrawer.mode === 'display'}
                value={matForm.uom}
                onChange={(e) => setMatForm({ ...matForm, uom: e.target.value as UoM })}
                className={inputClass}
              >
                <option value="EA">EA</option>
                <option value="KG">KG</option>
                <option value="MT">MT</option>
                <option value="L">L</option>
                <option value="PAL">PAL</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Valuation Class" />
              <input
                type="text"
                disabled={matDrawer.mode === 'display'}
                value={matForm.valuationClass}
                onChange={(e) => setMatForm({ ...matForm, valuationClass: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Price Control" />
              <select
                disabled={matDrawer.mode === 'display'}
                value={matForm.priceControl}
                onChange={(e) => setMatForm({ ...matForm, priceControl: e.target.value as PriceControl })}
                className={inputClass}
              >
                <option value="V">V - Moving Avg</option>
                <option value="S">S - Standard</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Standard / Moving Price (INR)" />
              <input
                type="number"
                disabled={matDrawer.mode === 'display'}
                value={matForm.standardPrice}
                onChange={(e) => setMatForm({ ...matForm, standardPrice: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="MRP Type" />
              <select
                disabled={matDrawer.mode === 'display'}
                value={matForm.mrpType}
                onChange={(e) => setMatForm({ ...matForm, mrpType: e.target.value as MrpType })}
                className={inputClass}
              >
                <option value="PD">PD - MRP Net Req</option>
                <option value="VB">VB - Reorder Point</option>
                <option value="ND">ND - No Planning</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Safety Stock" />
              <input
                type="number"
                disabled={matDrawer.mode === 'display'}
                value={matForm.safetyStock}
                onChange={(e) => setMatForm({ ...matForm, safetyStock: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Reorder Point" />
              <input
                type="number"
                disabled={matDrawer.mode === 'display'}
                value={matForm.reorderPoint}
                onChange={(e) => setMatForm({ ...matForm, reorderPoint: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <FieldLabel label="Assigned Plants" />
            <div className="flex gap-3 flex-wrap">
              {PLANTS.map((p) => {
                const checked = matForm.plants.includes(p.id);
                return (
                  <label key={p.id} className="inline-flex items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      disabled={matDrawer.mode === 'display'}
                      checked={checked}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...matForm.plants, p.id]
                          : matForm.plants.filter((id) => id !== p.id);
                        setMatForm({ ...matForm, plants: next.length ? next : [p.id] });
                      }}
                    />
                    <span className="font-mono">{p.id}</span> ({p.city})
                  </label>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setMatDrawer({ open: false, mode: 'display' })}
              className={secondaryBtnClass}
            >
              Close
            </button>
            {matDrawer.mode !== 'display' && (
              <button type="submit" className={primaryBtnClass}>
                Save Material
              </button>
            )}
          </div>
        </form>
      </FioriDrawer>

      {/* VENDOR DRAWER */}
      <FioriDrawer
        open={vndDrawer.open}
        title={vndDrawer.mode === 'create' ? 'Create Vendor Master' : `Vendor ${vndForm.id}`}
        tcode={vndDrawer.mode === 'create' ? 'XK01' : 'MK03'}
        onClose={() => setVndDrawer({ open: false, mode: 'display' })}
      >
        <form onSubmit={handleSaveVnd} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Vendor ID" />
              <input type="text" disabled value={vndForm.id} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="GSTIN / Tax ID" />
              <input
                type="text"
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.gstin}
                onChange={(e) => setVndForm({ ...vndForm, gstin: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <FieldLabel label="Vendor Name" required />
            <input
              type="text"
              required
              disabled={vndDrawer.mode === 'display'}
              value={vndForm.name}
              onChange={(e) => setVndForm({ ...vndForm, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="City" />
              <input
                type="text"
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.city}
                onChange={(e) => setVndForm({ ...vndForm, city: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Compliance Status" />
              <select
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.complianceStatus}
                onChange={(e) => setVndForm({ ...vndForm, complianceStatus: e.target.value as VendorMaster['complianceStatus'] })}
                className={inputClass}
              >
                <option value="Verified">Verified</option>
                <option value="Pending Audit">Pending Audit</option>
                <option value="On Hold">On Hold</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <FieldLabel label="Payment Terms" />
              <input
                type="text"
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.paymentTerms}
                onChange={(e) => setVndForm({ ...vndForm, paymentTerms: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Incoterms" />
              <select
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.incoterms}
                onChange={(e) => setVndForm({ ...vndForm, incoterms: e.target.value as VendorMaster['incoterms'] })}
                className={inputClass}
              >
                <option value="DDP">DDP</option>
                <option value="CIF">CIF</option>
                <option value="FOB">FOB</option>
                <option value="EXW">EXW</option>
              </select>
            </div>
            <div>
              <FieldLabel label="Lead Time (Days)" />
              <input
                type="number"
                disabled={vndDrawer.mode === 'display'}
                value={vndForm.plannedDeliveryDays}
                onChange={(e) => setVndForm({ ...vndForm, plannedDeliveryDays: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setVndDrawer({ open: false, mode: 'display' })} className={secondaryBtnClass}>
              Close
            </button>
            {vndDrawer.mode !== 'display' && (
              <button type="submit" className={primaryBtnClass}>
                Save Vendor
              </button>
            )}
          </div>
        </form>
      </FioriDrawer>

      {/* CUSTOMER DRAWER */}
      <FioriDrawer
        open={cusDrawer.open}
        title={cusDrawer.mode === 'create' ? 'Create Customer Master' : `Customer ${cusForm.id}`}
        tcode={cusDrawer.mode === 'create' ? 'XD01' : 'VD03'}
        onClose={() => setCusDrawer({ open: false, mode: 'display' })}
      >
        <form onSubmit={handleSaveCus} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Customer ID" />
              <input type="text" disabled value={cusForm.id} className={inputClass} />
            </div>
            <div>
              <FieldLabel label="Shipping Point" />
              <select
                disabled={cusDrawer.mode === 'display'}
                value={cusForm.shippingPoint}
                onChange={(e) => setCusForm({ ...cusForm, shippingPoint: e.target.value })}
                className={inputClass}
              >
                {SHIPPING_POINTS.map((sp) => (
                  <option key={sp.id} value={sp.id}>
                    {sp.id} · {sp.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <FieldLabel label="Customer Name" required />
            <input
              type="text"
              required
              disabled={cusDrawer.mode === 'display'}
              value={cusForm.name}
              onChange={(e) => setCusForm({ ...cusForm, name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="City" />
              <input
                type="text"
                disabled={cusDrawer.mode === 'display'}
                value={cusForm.city}
                onChange={(e) => setCusForm({ ...cusForm, city: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Credit Limit (INR)" />
              <input
                type="number"
                disabled={cusDrawer.mode === 'display'}
                value={cusForm.creditLimit}
                onChange={(e) => setCusForm({ ...cusForm, creditLimit: Number(e.target.value) })}
                className={inputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <FieldLabel label="Route" />
              <input
                type="text"
                disabled={cusDrawer.mode === 'display'}
                value={cusForm.route}
                onChange={(e) => setCusForm({ ...cusForm, route: e.target.value })}
                className={inputClass}
              />
            </div>
            <div>
              <FieldLabel label="Delivery Priority" />
              <select
                disabled={cusDrawer.mode === 'display'}
                value={cusForm.deliveryPriority}
                onChange={(e) => setCusForm({ ...cusForm, deliveryPriority: e.target.value as CustomerMaster['deliveryPriority'] })}
                className={inputClass}
              >
                <option value="01 High">01 High</option>
                <option value="02 Standard">02 Standard</option>
                <option value="03 Bulk">03 Bulk</option>
              </select>
            </div>
          </div>
          <div className="pt-4 border-t border-[#E2E8F0] flex justify-end gap-2">
            <button type="button" onClick={() => setCusDrawer({ open: false, mode: 'display' })} className={secondaryBtnClass}>
              Close
            </button>
            {cusDrawer.mode !== 'display' && (
              <button type="submit" className={primaryBtnClass}>
                Save Customer
              </button>
            )}
          </div>
        </form>
      </FioriDrawer>
    </div>
  );
}
