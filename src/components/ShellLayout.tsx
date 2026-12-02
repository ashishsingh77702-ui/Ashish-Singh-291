import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderOpen,
  Home,
  Menu,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS, STORAGE_LOCATIONS } from '../data/seedData';
import { NAV_MODULES, TCODE_DIRECTORY } from '../data/tcodes';
import { UserRole } from '../types/erp';
import { FioriDrawer, StatusTag, TCodeBadge } from './FioriUi';

const ROLES: UserRole[] = [
  'Supply Chain VP',
  'MM Procurement Buyer',
  'Warehouse & IM Lead',
  'SD Logistics Coordinator',
  'QM Compliance Inspector',
];

export function ShellLayout({ children }: { children: React.ReactNode }) {
  const {
    state,
    activeModule,
    activeSubTab,
    activeTCode,
    selectedPlant,
    selectedSloc,
    userRole,
    toasts,
    setSelectedPlant,
    setSelectedSloc,
    setUserRole,
    navigateTCode,
    navigateModule,
    dismissToast,
    resetDemoData,
  } = useErp();

  const [railCollapsed, setRailCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    'control-tower': true,
    'master-data': true,
    procurement: true,
    inventory: true,
    'sales-distribution': true,
    transportation: true,
    'mrp-demand': true,
    quality: true,
    'document-flow': true,
  });
  const [tcodeInput, setTcodeInput] = useState('');
  const [tcodeDropdownOpen, setTcodeDropdownOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [directoryFilter, setDirectoryFilter] = useState('');
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // T-Code Autocomplete
  const tcodeSuggestions = useMemo(() => {
    const cleaned = tcodeInput.trim().toUpperCase().replace(/^\/[NO]/, '');
    if (!cleaned) return TCODE_DIRECTORY.slice(0, 8);
    return TCODE_DIRECTORY.filter(
      (t) =>
        t.code.includes(cleaned) ||
        t.title.toUpperCase().includes(cleaned) ||
        t.description.toUpperCase().includes(cleaned)
    ).slice(0, 10);
  }, [tcodeInput]);

  // Global Search Results across ERP entities
  const globalResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: { id: string; label: string; type: string; tcode: string }[] = [];

    state.materials.forEach((m) => {
      if (m.id.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) {
        hits.push({ id: m.id, label: m.description, type: 'Material', tcode: 'MM03' });
      }
    });
    state.purchaseRequisitions.forEach((p) => {
      if (p.id.toLowerCase().includes(q) || p.materialId.toLowerCase().includes(q)) {
        hits.push({ id: p.id, label: `${p.qty} ${p.uom} · ${p.materialId}`, type: 'Purchase Req', tcode: 'ME53N' });
      }
    });
    state.purchaseOrders.forEach((po) => {
      if (po.id.toLowerCase().includes(q) || po.vendorId.toLowerCase().includes(q)) {
        hits.push({ id: po.id, label: `Vendor ${po.vendorId} · ${po.status}`, type: 'Purchase Order', tcode: 'ME23N' });
      }
    });
    state.salesOrders.forEach((so) => {
      if (so.id.toLowerCase().includes(q) || so.customerId.toLowerCase().includes(q)) {
        hits.push({ id: so.id, label: `Customer ${so.customerId} · ${so.status}`, type: 'Sales Order', tcode: 'VA03' });
      }
    });
    state.outboundDeliveries.forEach((d) => {
      if (d.id.toLowerCase().includes(q) || d.soId.toLowerCase().includes(q)) {
        hits.push({ id: d.id, label: `${d.materialId} · ${d.pgiStatus}`, type: 'Outbound Del', tcode: 'VL03N' });
      }
    });
    state.shipments.forEach((s) => {
      if (s.id.toLowerCase().includes(q) || s.carrier.toLowerCase().includes(q) || s.vehicleNumber.toLowerCase().includes(q)) {
        hits.push({ id: s.id, label: `${s.carrier} · ${s.milestone}`, type: 'Shipment', tcode: 'VT03N' });
      }
    });
    state.vendorInvoices.forEach((inv) => {
      if (inv.id.toLowerCase().includes(q) || inv.poId.toLowerCase().includes(q)) {
        hits.push({ id: inv.id, label: `PO ${inv.poId} · ${inv.status}`, type: 'Vendor Invoice', tcode: 'MIR4' });
      }
    });
    return hits.slice(0, 10);
  }, [globalQuery, state]);

  // Live Exceptions for Notification Popover
  const exceptions = useMemo(() => {
    const items: { id: string; title: string; detail: string; tcode: string; docId?: string; tone: 'danger' | 'warning' }[] = [];
    state.shipments
      .filter((s) => s.milestone === 'Delayed' || s.demurrageRisk === 'High')
      .forEach((s) =>
        items.push({
          id: `exp-${s.id}`,
          title: `Shipment ${s.id} (${s.milestone})`,
          detail: `${s.carrier} · Demurrage Risk: ${s.demurrageRisk}`,
          tcode: 'VT02N',
          docId: s.id,
          tone: 'danger',
        })
      );
    state.vendorInvoices
      .filter((i) => i.status === 'Blocked for Payment')
      .forEach((i) =>
        items.push({
          id: `exp-${i.id}`,
          title: `Blocked Invoice ${i.id}`,
          detail: `${i.varianceType} on ${i.poId}`,
          tcode: 'MRBR',
          docId: i.id,
          tone: 'warning',
        })
      );
    state.materials.forEach((mat) => {
      const totalUnres = state.stockBalances
        .filter((b) => b.materialId === mat.id)
        .reduce((s, b) => s + b.unrestricted, 0);
      if (totalUnres < mat.safetyStock) {
        items.push({
          id: `exp-stk-${mat.id}`,
          title: `Safety Stock Breach: ${mat.id}`,
          detail: `Unrestricted ${totalUnres} ${mat.uom} < Safety ${mat.safetyStock} ${mat.uom}`,
          tcode: 'MD04',
          docId: mat.id,
          tone: 'danger',
        });
      }
    });
    state.inspectionLots
      .filter((l) => l.usageDecision === 'Pending')
      .forEach((l) =>
        items.push({
          id: `exp-${l.id}`,
          title: `Pending QM Usage Decision: ${l.id}`,
          detail: `${l.materialId} (${l.qty} ${l.uom})`,
          tcode: 'QA32',
          docId: l.id,
          tone: 'warning',
        })
      );
    return items;
  }, [state]);

  const availableSlocs = useMemo(() => {
    if (selectedPlant === 'ALL') return STORAGE_LOCATIONS;
    return STORAGE_LOCATIONS.filter((s) => s.plantId === selectedPlant);
  }, [selectedPlant]);

  const handleTcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!tcodeInput.trim()) return;
    const ok = navigateTCode(tcodeInput);
    if (ok) {
      setTcodeInput('');
      setTcodeDropdownOpen(false);
    }
  };

  const filteredDirectory = useMemo(() => {
    const q = directoryFilter.trim().toLowerCase();
    if (!q) return TCODE_DIRECTORY;
    return TCODE_DIRECTORY.filter(
      (t) =>
        t.code.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [directoryFilter]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F7F7] text-[#32363A]">
      {/* Authentic SAP Fiori Shell Header (#354A5F) */}
      <header className="sticky top-0 z-40 h-12 bg-[#354A5F] text-white border-b border-[#283949] px-3 lg:px-4 flex items-center justify-between gap-3">
        {/* Left: Home, SAP Wordmark & Mobile Toggle */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden p-1.5 rounded hover:bg-[#435B73] text-white cursor-pointer"
            aria-label="Toggle navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigateTCode('ZSCM')}
            title="SAP Fiori Launchpad Home"
            className="p-1.5 rounded hover:bg-[#435B73] text-white cursor-pointer"
          >
            <Home className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => navigateTCode('ZSCM')}
            className="flex items-center gap-2 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="inline-flex items-center justify-center px-2 py-0.5 bg-[#0A6ED1] text-white font-bold text-[11px] tracking-wider rounded-sm">
              SAP
            </span>
            <span className="font-semibold text-sm tracking-tight text-white hidden sm:inline">
              S/4HANA Fiori Launchpad
            </span>
          </button>
        </div>

        {/* Center: SAP GUI OK-Code Command Bar + T-Code Directory + Global Search */}
        <div className="flex items-center gap-2 flex-1 max-w-2xl min-w-0">
          <div className="relative w-48 sm:w-56 shrink-0">
            <form onSubmit={handleTcodeSubmit} className="flex items-center bg-white rounded-sm overflow-hidden border border-[#243444]">
              <button
                type="submit"
                title="Execute T-Code"
                className="px-2 py-1.5 bg-[#EFF4F9] hover:bg-[#DCE7F2] text-[#107E3E] border-r border-[#D9E0E6] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              </button>
              <input
                type="text"
                value={tcodeInput}
                onFocus={() => setTcodeDropdownOpen(true)}
                onBlur={() => setTimeout(() => setTcodeDropdownOpen(false), 180)}
                onChange={(e) => {
                  setTcodeInput(e.target.value);
                  setTcodeDropdownOpen(true);
                }}
                placeholder="/nME21N, VA01, MIGO..."
                aria-label="SAP Transaction Code Command Bar"
                className="w-full px-2 py-1 text-xs font-mono text-[#32363A] placeholder:text-[#89919A] focus:outline-none"
              />
            </form>
            {tcodeDropdownOpen && tcodeSuggestions.length > 0 && (
              <div className="absolute left-0 top-full mt-1 w-80 bg-white text-[#32363A] border border-[#C4CDD5] rounded-sm shadow-lg z-50 max-h-72 overflow-y-auto">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-[#6A6D70] bg-[#EFF4F9] border-b border-[#D9E0E6]">
                  SAP Transaction Match (/n prefix supported)
                </div>
                {tcodeSuggestions.map((t) => (
                  <button
                    key={t.code}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      navigateTCode(t.code);
                      setTcodeInput('');
                      setTcodeDropdownOpen(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#EFF4F9] flex items-center justify-between gap-2 border-b border-[#F2F4F7] last:border-b-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#32363A] truncate">{t.title}</div>
                      <div className="text-[11px] text-[#6A6D70] truncate">{t.description}</div>
                    </div>
                    <TCodeBadge code={t.code} />
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDirectoryOpen(true)}
            className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#435B73] hover:bg-[#516B85] border border-[#5B7793] rounded-sm text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>T-Codes</span>
          </button>

          {/* Global Search */}
          <div className="relative flex-1 min-w-[120px] hidden sm:block">
            <Search className="w-3.5 h-3.5 text-[#D1E0EE] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={globalQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setGlobalQuery(e.target.value)}
              placeholder="Search Material, PO, SO, Delivery, Shipment..."
              className="w-full pl-8 pr-3 py-1 text-xs bg-[#283949] border border-[#4D667E] rounded-sm text-white placeholder:text-[#A9BDCE] focus:outline-none focus:border-[#89C4FF]"
            />
            {searchFocused && globalResults.length > 0 && (
              <div className="absolute left-0 top-full mt-1 w-full min-w-[300px] bg-white text-[#32363A] border border-[#C4CDD5] rounded-sm shadow-lg z-50 max-h-72 overflow-y-auto">
                {globalResults.map((hit) => (
                  <button
                    key={`${hit.type}-${hit.id}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      navigateTCode(hit.tcode, hit.id);
                      setGlobalQuery('');
                      setSearchFocused(false);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-[#EFF4F9] flex items-center justify-between gap-2 border-b border-[#F2F4F7] last:border-b-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-mono font-semibold text-[#0A6ED1]">{hit.id}</div>
                      <div className="text-[11px] text-[#6A6D70] truncate">
                        {hit.type} · {hit.label}
                      </div>
                    </div>
                    <TCodeBadge code={hit.tcode} />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Context Switcher, Notifications, Role, Reset */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden xl:flex items-center gap-1 bg-[#283949] border border-[#4D667E] rounded-sm px-2 py-1">
            <select
              value={selectedPlant}
              onChange={(e) => {
                setSelectedPlant(e.target.value);
                setSelectedSloc('ALL');
              }}
              aria-label="Active Plant"
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="text-[#32363A]">
                All Plants
              </option>
              {PLANTS.map((p) => (
                <option key={p.id} value={p.id} className="text-[#32363A]">
                  {p.id} · {p.city}
                </option>
              ))}
            </select>
            <span className="text-[#7E96AC] text-xs">/</span>
            <select
              value={selectedSloc}
              onChange={(e) => setSelectedSloc(e.target.value)}
              aria-label="Active Storage Location"
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer max-w-[105px]"
            >
              <option value="ALL" className="text-[#32363A]">
                All SLocs
              </option>
              {availableSlocs.map((s) => (
                <option key={`${s.plantId}-${s.id}`} value={s.id} className="text-[#32363A]">
                  {s.id} · {s.type}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((v) => !v)}
              className="relative p-1.5 rounded hover:bg-[#435B73] text-white cursor-pointer"
              aria-label="Exception notifications"
            >
              <Bell className="w-4 h-4" />
              {exceptions.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-4 px-1 flex items-center justify-center rounded-sm bg-[#BB0000] text-[10px] font-bold text-white tabular-nums">
                  {exceptions.length}
                </span>
              )}
            </button>
            {notifOpen && (
              <div className="absolute right-0 top-full mt-1.5 w-80 sm:w-96 bg-white text-[#32363A] border border-[#C4CDD5] rounded-sm shadow-xl z-50">
                <div className="flex items-center justify-between px-3.5 py-2 border-b border-[#D9E0E6] bg-[#EFF4F9]">
                  <span className="text-xs font-semibold">SAP Alerts &amp; Exceptions ({exceptions.length})</span>
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    className="text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-[#F2F4F7]">
                  {exceptions.length === 0 ? (
                    <div className="p-4 text-xs text-[#6A6D70]">No active supply chain exceptions.</div>
                  ) : (
                    exceptions.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        onClick={() => {
                          navigateTCode(ex.tcode, ex.docId);
                          setNotifOpen(false);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#EFF4F9] flex items-start justify-between gap-2 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <AlertTriangle
                              className={`w-3.5 h-3.5 shrink-0 ${
                                ex.tone === 'danger' ? 'text-[#BB0000]' : 'text-[#E9730C]'
                              }`}
                            />
                            <span className="text-xs font-medium truncate">{ex.title}</span>
                          </div>
                          <div className="text-[11px] text-[#6A6D70] mt-0.5">{ex.detail}</div>
                        </div>
                        <TCodeBadge code={ex.tcode} />
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <select
            value={userRole}
            onChange={(e) => setUserRole(e.target.value as UserRole)}
            aria-label="User Role"
            className="hidden md:block bg-[#283949] border border-[#4D667E] rounded-sm px-2 py-1 text-xs text-white focus:outline-none cursor-pointer"
          >
            {ROLES.map((r) => (
              <option key={r} value={r} className="text-[#32363A]">
                {r}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={resetDemoData}
            title="Reset Demo Data to Baseline"
            className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-[#435B73] hover:bg-[#516B85] border border-[#5B7793] rounded-sm text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Container */}
      <div className="flex flex-1 min-h-0">
        {/* SAP Easy Access Tree Navigation Rail (Desktop) */}
        <aside
          className={`hidden lg:flex flex-col bg-white border-r border-[#D9E0E6] transition-[width] duration-200 shrink-0 ${
            railCollapsed ? 'w-16' : 'w-64'
          }`}
        >
          <div className="flex items-center justify-between px-3 py-2 border-b border-[#E5E9ED] bg-[#EFF4F9]">
            {!railCollapsed && (
              <span className="text-[11px] font-semibold text-[#354A5F]">SAP Easy Access Menu</span>
            )}
            <button
              type="button"
              onClick={() => setRailCollapsed((v) => !v)}
              aria-label="Collapse navigation rail"
              className="p-1 rounded hover:bg-[#DCE6F0] text-[#354A5F] ml-auto cursor-pointer"
            >
              {railCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>

          <nav className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
            {NAV_MODULES.map((group) => {
              const isGroupActive = activeModule === group.id;
              const isExpanded = expandedGroups[group.id] ?? true;
              return (
                <div key={group.id}>
                  {railCollapsed ? (
                    <button
                      type="button"
                      onClick={() => navigateTCode(group.primaryTCode)}
                      title={`${group.label} (${group.primaryTCode})`}
                      className={`w-full flex flex-col items-center justify-center py-2 px-1 rounded-sm text-[10px] font-mono font-semibold cursor-pointer ${
                        isGroupActive
                          ? 'bg-[#E5F0FA] text-[#0A6ED1]'
                          : 'text-[#32363A] hover:bg-[#F2F4F7]'
                      }`}
                    >
                      <span>{group.primaryTCode}</span>
                    </button>
                  ) : (
                    <div>
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.id)}
                        className="w-full flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold text-[#32363A] hover:bg-[#F2F4F7] rounded-sm cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5 text-[#6A6D70] shrink-0" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5 text-[#6A6D70] shrink-0" />
                        )}
                        {isExpanded ? (
                          <FolderOpen className="w-3.5 h-3.5 text-[#E9A13B] shrink-0" />
                        ) : (
                          <Folder className="w-3.5 h-3.5 text-[#E9A13B] shrink-0" />
                        )}
                        <span className="truncate">{group.label}</span>
                      </button>

                      {isExpanded && (
                        <div className="pl-5 space-y-0.5 mt-0.5">
                          {group.items.map((item) => {
                            const resolved = TCODE_DIRECTORY.find((t) => t.code === item.tcode);
                            const isItemActive =
                              activeModule === group.id &&
                              (resolved ? activeSubTab === resolved.subTab : activeTCode.code === item.tcode);
                            return (
                              <button
                                key={item.tcode}
                                type="button"
                                onClick={() => navigateTCode(item.tcode)}
                                className={`w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded-sm text-xs transition-colors cursor-pointer ${
                                  isItemActive
                                    ? 'bg-[#E5F0FA] text-[#0A6ED1] font-semibold'
                                    : 'text-[#32363A] hover:bg-[#F2F4F7]'
                                }`}
                              >
                                <span className="truncate">{item.label}</span>
                                <span
                                  className={`font-mono text-[10px] px-1 py-0.5 rounded-sm border shrink-0 ${
                                    isItemActive
                                      ? 'bg-white border-[#B3D4F5] text-[#0A6ED1]'
                                      : 'bg-[#F7F7F7] border-[#D9E0E6] text-[#6A6D70]'
                                  }`}
                                >
                                  {item.tcode}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>
        </aside>

        {/* Mobile Nav Overlay */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex bg-[#354A5F]/40">
            <div className="w-72 bg-white h-full overflow-y-auto p-3 border-r border-[#D9E0E6]">
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#D9E0E6]">
                <span className="text-sm font-semibold">SAP Easy Access</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded hover:bg-[#F2F4F7]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3">
                {NAV_MODULES.map((group) => (
                  <div key={group.id}>
                    <div className="px-2 py-1 text-[11px] font-semibold text-[#6A6D70]">{group.label}</div>
                    {group.items.map((item) => (
                      <button
                        key={item.tcode}
                        type="button"
                        onClick={() => {
                          navigateTCode(item.tcode);
                          setMobileMenuOpen(false);
                        }}
                        className="w-full flex items-center justify-between px-2.5 py-2 text-xs rounded-sm hover:bg-[#EFF4F9]"
                      >
                        <span>{item.label}</span>
                        <TCodeBadge code={item.tcode} />
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Main Content Viewport */}
        <main className="flex-1 min-w-0 p-4 lg:p-5 overflow-x-hidden">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#6A6D70]">
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                onClick={() => navigateTCode('ZSCM')}
                className="hover:text-[#0A6ED1] font-medium cursor-pointer"
              >
                SAP Fiori Launchpad
              </button>
              <span>/</span>
              <span className="text-[#32363A] font-medium">{activeTCode.title}</span>
              <span>·</span>
              <span className="font-mono text-[11px]">
                Plant: {selectedPlant === 'ALL' ? 'All (1010/1020/2010)' : selectedPlant}
              </span>
              <span>·</span>
              <span className="font-mono text-[11px]">SLoc: {selectedSloc}</span>
            </div>
            <button
              type="button"
              onClick={() => navigateModule('document-flow', 'flow', 'VBFA')}
              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
            >
              Document Flow Viewer (VBFA)
            </button>
          </div>

          {children}
        </main>
      </div>

      {/* T-Code Directory Drawer */}
      <FioriDrawer
        open={directoryOpen}
        title="SAP S/4HANA Logistics T-Code Directory"
        tcode="SE93"
        onClose={() => setDirectoryOpen(false)}
        widthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6A6D70] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={directoryFilter}
              onChange={(e) => setDirectoryFilter(e.target.value)}
              placeholder="Filter by T-Code (e.g. ME21N, VA01, MIGO, VL02N) or description..."
              className="w-full pl-9 pr-3 py-2 text-xs border border-[#89919A] rounded-sm focus:outline-none focus:border-[#0A6ED1]"
            />
          </div>

          <div className="border border-[#D9E0E6] rounded-sm divide-y divide-[#F2F4F7]">
            {filteredDirectory.map((t) => (
              <button
                key={t.code}
                type="button"
                onClick={() => {
                  navigateTCode(t.code);
                  setDirectoryOpen(false);
                }}
                className="w-full px-4 py-2.5 text-left hover:bg-[#EFF4F9] flex items-center justify-between gap-3 cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <TCodeBadge code={t.code} />
                    <span className="text-xs font-semibold text-[#32363A]">{t.title}</span>
                  </div>
                  <p className="text-[11px] text-[#6A6D70] mt-0.5">{t.description}</p>
                </div>
                <StatusTag label={t.mode || 'view'} tone="info" />
              </button>
            ))}
          </div>
        </div>
      </FioriDrawer>

      {/* SAP Status Message Bar / Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto bg-white border border-[#C4CDD5] rounded-sm shadow-lg p-3 flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusTag label={toast.tone.toUpperCase()} tone={toast.tone} />
                  <span className="text-xs font-semibold text-[#32363A] truncate">{toast.title}</span>
                </div>
                {toast.detail && <p className="text-[11px] text-[#6A6D70] mt-1">{toast.detail}</p>}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="text-[#6A6D70] hover:text-[#32363A] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
