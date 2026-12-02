import React, { useMemo } from 'react';
import {
  Boxes,
  ClipboardCheck,
  FileSpreadsheet,
  GitBranch,
  PackageCheck,
  Receipt,
  ShoppingCart,
  Truck,
  TrendingUp,
  Warehouse,
} from 'lucide-react';
import { useErp } from '../context/ErpContext';
import { PLANTS } from '../data/seedData';
import { formatInr, formatNumber } from '../utils/formatters';
import { StatusTag, TCodeBadge } from './FioriUi';

export function ControlTowerView() {
  const { state, selectedPlant, navigateTCode, computeMrpRows } = useErp();

  const metrics = useMemo(() => {
    const filteredBalances = state.stockBalances.filter(
      (b) => selectedPlant === 'ALL' || b.plantId === selectedPlant
    );

    const totalStockValueInr = filteredBalances.reduce((sum, b) => {
      const mat = state.materials.find((m) => m.id === b.materialId);
      const totalUnits = b.unrestricted + b.qualityInspection + b.blocked + b.inTransit;
      return sum + totalUnits * (mat?.standardPrice || 0);
    }, 0);

    const mrpRows = computeMrpRows(selectedPlant);
    const avgDos =
      mrpRows.length > 0
        ? Math.round(mrpRows.reduce((s, r) => s + r.daysOfSupply, 0) / mrpRows.length)
        : 0;

    const openPOs = state.purchaseOrders.filter(
      (p) =>
        (selectedPlant === 'ALL' || p.plantId === selectedPlant) &&
        p.status !== 'Invoiced' &&
        p.status !== 'Fully Received'
    );
    const openPoValue = openPOs.reduce(
      (s, p) => s + p.items.reduce((is, it) => is + (it.orderedQty - it.receivedQty) * it.netPrice, 0),
      0
    );

    const pendingOutbound = state.outboundDeliveries.filter(
      (d) =>
        (selectedPlant === 'ALL' || d.plantId === selectedPlant) && d.pgiStatus !== 'PGI Posted'
    ).length;

    const pendingInbound = state.purchaseOrders.filter(
      (p) =>
        (selectedPlant === 'ALL' || p.plantId === selectedPlant) &&
        (p.status === 'Released' || p.status === 'Partially Received')
    ).length;

    const totalFreightCost = state.shipments.reduce((s, sh) => s + sh.freightCostInr, 0);
    const totalTons = Math.max(
      1,
      state.shipments.reduce((s, sh) => s + sh.weightMt, 0)
    );
    const freightPerTon = Math.round(totalFreightCost / totalTons);

    const onTimeShipments = state.shipments.filter((s) => s.milestone !== 'Delayed').length;
    const otifPct = state.shipments.length
      ? Math.round((onTimeShipments / state.shipments.length) * 1000) / 10
      : 100;

    const stockoutAlerts = mrpRows.filter((r) => r.status !== 'Adequate');
    const delayedShipments = state.shipments.filter(
      (s) => s.milestone === 'Delayed' || s.demurrageRisk === 'High'
    );
    const blockedInvoices = state.vendorInvoices.filter((i) => i.status === 'Blocked for Payment');
    const pendingGrForInvoice = state.purchaseOrders.filter((po) =>
      po.items.some((it) => it.receivedQty > it.invoicedQty)
    );
    const pendingQmLots = state.inspectionLots.filter((l) => l.usageDecision === 'Pending');

    return {
      totalStockValueInr,
      avgDos,
      openPoCount: openPOs.length,
      openPoValue,
      pendingOutbound,
      pendingInbound,
      freightPerTon,
      otifPct,
      stockoutAlerts,
      delayedShipments,
      blockedInvoices,
      pendingGrForInvoice,
      pendingQmLots,
      totalExceptions:
        stockoutAlerts.length +
        delayedShipments.length +
        blockedInvoices.length +
        pendingGrForInvoice.length +
        pendingQmLots.length,
    };
  }, [state, selectedPlant, computeMrpRows]);

  const plantValuation = useMemo(() => {
    return PLANTS.map((plant) => {
      const value = state.stockBalances
        .filter((b) => b.plantId === plant.id)
        .reduce((sum, b) => {
          const mat = state.materials.find((m) => m.id === b.materialId);
          return (
            sum +
            (b.unrestricted + b.qualityInspection + b.blocked + b.inTransit) *
              (mat?.standardPrice || 0)
          );
        }, 0);
      return { plantId: plant.id, name: plant.name, city: plant.city, value };
    });
  }, [state]);

  const maxPlantVal = Math.max(1, ...plantValuation.map((p) => p.value));

  return (
    <div className="space-y-6">
      {/* SAP Fiori Section 1: KPI Monitor Numeric Tiles */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h1 className="text-base font-semibold text-[#32363A]">Supply Chain KPI Monitor</h1>
          <span className="text-xs text-[#6A6D70] font-mono">SAP S/4HANA Live OVP · ZSCM</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
          <button
            type="button"
            onClick={() => navigateTCode('VT11')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">OTIF Delivery Rate</div>
            <div
              className={`text-3xl font-light font-mono tabular-nums my-2 ${
                metrics.otifPct >= 90 ? 'text-[#107E3E]' : 'text-[#E9730C]'
              }`}
            >
              {metrics.otifPct}%
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span>Target 95.0%</span>
              <span className="font-mono text-[#0A6ED1]">VT11</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTCode('MMBE')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">Days of Supply</div>
            <div className="text-3xl font-light font-mono tabular-nums my-2 text-[#0A6ED1]">
              {metrics.avgDos} d
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span className="truncate">{formatInr(metrics.totalStockValueInr)}</span>
              <span className="font-mono text-[#0A6ED1] ml-1">MMBE</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTCode('ME2N')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">Open Purchase Orders</div>
            <div className="text-3xl font-light font-mono tabular-nums my-2 text-[#32363A]">
              {metrics.openPoCount}
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span className="font-mono truncate">{formatInr(metrics.openPoValue)}</span>
              <span className="font-mono text-[#0A6ED1] ml-1">ME2N</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTCode('VL06O')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">Pending Deliveries</div>
            <div className="text-3xl font-light font-mono tabular-nums my-2 text-[#32363A]">
              {metrics.pendingInbound}/{metrics.pendingOutbound}
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span>Inbound / Outbound</span>
              <span className="font-mono text-[#0A6ED1]">VL06O</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTCode('VT01N')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">Freight Cost / MT</div>
            <div className="text-2xl font-light font-mono tabular-nums my-2 text-[#32363A]">
              {formatInr(metrics.freightPerTon)}
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span>{state.shipments.length} Active Loads</span>
              <span className="font-mono text-[#0A6ED1]">VT01N</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigateTCode('MD04')}
            className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-colors flex flex-col justify-between min-h-[124px] cursor-pointer"
          >
            <div className="text-xs font-medium text-[#32363A]">Open Exceptions</div>
            <div
              className={`text-3xl font-light font-mono tabular-nums my-2 ${
                metrics.totalExceptions > 0 ? 'text-[#BB0000]' : 'text-[#107E3E]'
              }`}
            >
              {metrics.totalExceptions}
            </div>
            <div className="flex items-center justify-between text-[11px] text-[#6A6D70]">
              <span>Actionable Alerts</span>
              <span className="font-mono text-[#0A6ED1]">MD04</span>
            </div>
          </button>
        </div>
      </section>

      {/* SAP Fiori Launchpad App Tiles */}
      <section>
        <h2 className="text-sm font-semibold text-[#32363A] mb-3">SAP Fiori Launchpad Applications</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {[
            { tcode: 'ME51N', title: 'Create Purchase Req.', sub: `${state.purchaseRequisitions.length} Active PRs`, icon: FileSpreadsheet },
            { tcode: 'ME21N', title: 'Manage Purchase Orders', sub: `${state.purchaseOrders.length} Total POs`, icon: ShoppingCart },
            { tcode: 'MIGO', title: 'Post Goods Receipt', sub: 'Movement 101 / 311', icon: PackageCheck },
            { tcode: 'MIRO', title: 'Verify Supplier Invoice', sub: `${metrics.blockedInvoices.length} Blocked`, icon: Receipt },
            { tcode: 'MMBE', title: 'Stock Overview', sub: 'Plant & SLoc Balances', icon: Boxes },
            { tcode: 'LX02', title: 'Warehouse & Bins', sub: `${state.storageBins.length} Storage Bins`, icon: Warehouse },
            { tcode: 'VA01', title: 'Manage Sales Orders', sub: `${state.salesOrders.length} Customer Orders`, icon: TrendingUp },
            { tcode: 'VL02N', title: 'Outbound Delivery / PGI', sub: `${metrics.pendingOutbound} Pending GI`, icon: Truck },
            { tcode: 'VF01', title: 'Customer Billing', sub: `${state.billingDocuments.length} GST Invoices`, icon: Receipt },
            { tcode: 'MD01', title: 'Run MRP Planning', sub: 'Net Req. & Auto-PR', icon: TrendingUp },
            { tcode: 'QA32', title: 'Quality Inspection Lots', sub: `${metrics.pendingQmLots.length} Pending UD`, icon: ClipboardCheck },
            { tcode: 'VBFA', title: 'Document Flow Tree', sub: 'P2P & O2C Trace', icon: GitBranch },
          ].map((tile) => {
            const Icon = tile.icon;
            return (
              <button
                key={tile.tcode}
                type="button"
                onClick={() => navigateTCode(tile.tcode)}
                className="text-left bg-white border border-[#D9E0E6] hover:border-[#0A6ED1] rounded-md p-3.5 shadow-[0_1px_3px_rgba(0,0,0,0.04)] transition-all flex flex-col justify-between min-h-[118px] cursor-pointer group"
              >
                <div>
                  <div className="text-xs font-semibold text-[#32363A] group-hover:text-[#0A6ED1] leading-snug">
                    {tile.title}
                  </div>
                  <div className="text-[11px] text-[#6A6D70] mt-0.5">{tile.sub}</div>
                </div>
                <div className="mt-3 flex items-end justify-between">
                  <Icon className="w-5 h-5 text-[#0A6ED1]" />
                  <TCodeBadge code={tile.tcode} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Analytical Overview Cards (100% Live Data) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Plant Valuation Card */}
        <div className="lg:col-span-5 bg-white border border-[#D9E0E6] rounded-md p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E5E9ED]">
            <div>
              <h3 className="text-sm font-semibold text-[#32363A]">Plant Inventory Valuation</h3>
              <p className="text-[11px] text-[#6A6D70]">Live stock value across facilities (INR)</p>
            </div>
            <button
              type="button"
              onClick={() => navigateTCode('MMBE')}
              className="text-xs font-medium text-[#0A6ED1] hover:underline cursor-pointer"
            >
              Open MMBE
            </button>
          </div>
          <div className="space-y-3.5">
            {plantValuation.map((pv) => {
              const pct = Math.round((pv.value / maxPlantVal) * 100);
              return (
                <div key={pv.plantId}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-[#32363A]">
                      {pv.plantId} · {pv.city}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-[#32363A]">
                      {formatInr(pv.value)}
                    </span>
                  </div>
                  <div className="h-2 bg-[#EFF4F9] rounded-sm overflow-hidden">
                    <div className="h-full bg-[#0A6ED1]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Supply Chain Exceptions Worklist */}
        <div className="lg:col-span-7 bg-white border border-[#D9E0E6] rounded-md overflow-hidden">
          <div className="px-4 py-3 border-b border-[#E5E9ED] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-[#32363A]">Operational Exception Worklist</h3>
              <p className="text-[11px] text-[#6A6D70]">
                Live shortages, delayed shipments, blocked invoices &amp; pending QM lots
              </p>
            </div>
            <StatusTag
              label={`${metrics.totalExceptions} Open`}
              tone={metrics.totalExceptions > 0 ? 'warning' : 'success'}
            />
          </div>

          <div className="divide-y divide-[#F2F4F7] max-h-72 overflow-y-auto">
            {metrics.stockoutAlerts.map((row) => (
              <div key={`${row.materialId}-${row.plantId}`} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F7F9FB]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#32363A]">
                      {row.materialId} · Plant {row.plantId}
                    </span>
                    <StatusTag
                      label={row.shortageQty > 0 ? `Shortage -${formatNumber(row.shortageQty)} ${row.uom}` : 'Below Safety'}
                      tone="danger"
                    />
                  </div>
                  <div className="text-[11px] text-[#6A6D70] truncate">{row.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTCode('MD04', row.materialId)}
                  className="text-xs font-medium text-[#0A6ED1] hover:underline shrink-0 cursor-pointer"
                >
                  MD04
                </button>
              </div>
            ))}

            {metrics.delayedShipments.map((shp) => (
              <div key={shp.id} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F7F9FB]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#32363A]">{shp.id}</span>
                    <StatusTag label={`${shp.milestone} · ${shp.demurrageRisk} Risk`} tone="danger" />
                  </div>
                  <div className="text-[11px] text-[#6A6D70] truncate">
                    {shp.carrier} · {shp.route}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTCode('VT02N', shp.id)}
                  className="text-xs font-medium text-[#0A6ED1] hover:underline shrink-0 cursor-pointer"
                >
                  VT02N
                </button>
              </div>
            ))}

            {metrics.blockedInvoices.map((inv) => (
              <div key={inv.id} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F7F9FB]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#32363A]">{inv.id}</span>
                    <StatusTag label={inv.varianceType} tone="warning" />
                  </div>
                  <div className="text-[11px] text-[#6A6D70]">
                    PO {inv.poId} · {formatInr(inv.invoiceAmount)} vs {formatInr(inv.expectedAmount)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTCode('MRBR', inv.id)}
                  className="text-xs font-medium text-[#0A6ED1] hover:underline shrink-0 cursor-pointer"
                >
                  MRBR
                </button>
              </div>
            ))}

            {metrics.pendingQmLots.map((lot) => (
              <div key={lot.id} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-[#F7F9FB]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-[#32363A]">{lot.id}</span>
                    <StatusTag label="Pending Usage Decision" tone="warning" />
                  </div>
                  <div className="text-[11px] text-[#6A6D70]">
                    {lot.materialId} · {lot.qty} {lot.uom} · {lot.source}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTCode('QA32', lot.id)}
                  className="text-xs font-medium text-[#0A6ED1] hover:underline shrink-0 cursor-pointer"
                >
                  QA32
                </button>
              </div>
            ))}

            {metrics.totalExceptions === 0 && (
              <div className="px-4 py-8 text-center text-xs text-[#6A6D70]">
                All supply chain queues are clear. No open exceptions.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
