import { TCodeDefinition, ModuleId } from '../types/erp';

export const TCODE_DIRECTORY: TCodeDefinition[] = [
  // Control Tower
  { code: 'ZSCM', title: 'Executive SCM Control Tower', module: 'control-tower', subTab: 'overview', mode: 'display', description: 'KPIs, supply chain analytics & exception queues' },

  // Master Data
  { code: 'MM01', title: 'Create Material Master', module: 'master-data', subTab: 'materials', mode: 'create', description: 'Create new material master record' },
  { code: 'MM02', title: 'Change Material Master', module: 'master-data', subTab: 'materials', mode: 'change', description: 'Edit material prices, MRP & safety stock' },
  { code: 'MM03', title: 'Display Material Master', module: 'master-data', subTab: 'materials', mode: 'display', description: 'Inspect material specifications & valuation' },
  { code: 'MM60', title: 'Materials List', module: 'master-data', subTab: 'materials', mode: 'list', description: 'Catalog of all active materials across plants' },
  { code: 'XK01', title: 'Create Vendor Master', module: 'master-data', subTab: 'vendors', mode: 'create', description: 'Register new vendor / supplier' },
  { code: 'BP', title: 'Manage Business Partner', module: 'master-data', subTab: 'vendors', mode: 'list', description: 'Central Vendor & Customer Business Partner directory' },
  { code: 'MK03', title: 'Display Purchasing Vendor', module: 'master-data', subTab: 'vendors', mode: 'display', description: 'Inspect vendor purchasing terms & GST status' },
  { code: 'MKVZ', title: 'List of Vendors', module: 'master-data', subTab: 'vendors', mode: 'list', description: 'Vendor master directory with ratings & lead times' },
  { code: 'XD01', title: 'Create Customer Master', module: 'master-data', subTab: 'customers', mode: 'create', description: 'Onboard new customer account' },
  { code: 'VD03', title: 'Display Customer Master', module: 'master-data', subTab: 'customers', mode: 'display', description: 'Inspect customer shipping point, route & credit limit' },
  { code: 'OX09', title: 'Organizational & Network Master', module: 'master-data', subTab: 'org', mode: 'display', description: 'Company Codes, Plants, SLocs, Bins & Transport Lanes' },

  // Materials Management & P2P
  { code: 'ME51N', title: 'Create Purchase Requisition', module: 'procurement', subTab: 'requisitions', mode: 'create', description: 'Create new internal procurement request' },
  { code: 'ME52N', title: 'Change Purchase Requisition', module: 'procurement', subTab: 'requisitions', mode: 'change', description: 'Modify PR quantities or delivery dates' },
  { code: 'ME53N', title: 'Display Purchase Requisition', module: 'procurement', subTab: 'requisitions', mode: 'display', description: 'View Purchase Requisition details' },
  { code: 'ME54N', title: 'Release Purchase Requisition', module: 'procurement', subTab: 'requisitions', mode: 'action', description: 'Approve PR and convert to Purchase Order' },
  { code: 'ME5A', title: 'Purchase Requisitions List', module: 'procurement', subTab: 'requisitions', mode: 'list', description: 'Monitor all open & converted PRs' },
  { code: 'ME41', title: 'Create Request for Quotation', module: 'procurement', subTab: 'rfq', mode: 'create', description: 'Issue RFQ to qualified suppliers' },
  { code: 'ME47', title: 'Maintain Quotation', module: 'procurement', subTab: 'rfq', mode: 'change', description: 'Compare & award vendor quotations' },
  { code: 'ME31K', title: 'Create Outline Contract', module: 'procurement', subTab: 'rfq', mode: 'create', description: 'Create quantity contract agreement' },
  { code: 'ME21N', title: 'Create Purchase Order', module: 'procurement', subTab: 'orders', mode: 'create', description: 'Create PO with pricing, plant & delivery schedule' },
  { code: 'ME22N', title: 'Change Purchase Order', module: 'procurement', subTab: 'orders', mode: 'change', description: 'Edit open Purchase Order items' },
  { code: 'ME23N', title: 'Display Purchase Order', module: 'procurement', subTab: 'orders', mode: 'display', description: 'Inspect PO fulfillment & 3-way status' },
  { code: 'ME28', title: 'Release Purchase Orders', module: 'procurement', subTab: 'orders', mode: 'action', description: 'Collective release / approval of POs' },
  { code: 'ME29N', title: 'Individual PO Release', module: 'procurement', subTab: 'orders', mode: 'action', description: 'Approve individual Purchase Order' },
  { code: 'ME2M', title: 'Purchase Orders by Material', module: 'procurement', subTab: 'orders', mode: 'list', description: 'PO reporting filtered by material' },
  { code: 'ME2N', title: 'Purchase Orders by PO Number', module: 'procurement', subTab: 'orders', mode: 'list', description: 'PO reporting & open commitment tracker' },
  { code: 'MIGO', title: 'Goods Movement (GR / GI / Transfer)', module: 'procurement', subTab: 'gr', mode: 'create', description: 'Post Goods Receipt 101 against PO or stock movements' },
  { code: 'MIRO', title: 'Enter Incoming Invoice', module: 'procurement', subTab: 'invoices', mode: 'create', description: '3-Way Match Vendor Invoice Verification' },
  { code: 'MIR4', title: 'Display Invoice Document', module: 'procurement', subTab: 'invoices', mode: 'display', description: 'View posted or blocked vendor invoice' },
  { code: 'MRBR', title: 'Release Blocked Invoices', module: 'procurement', subTab: 'invoices', mode: 'action', description: 'Review variance & release blocked invoices' },

  // Inventory & Warehouse Management
  { code: 'MMBE', title: 'Stock Overview', module: 'inventory', subTab: 'overview', mode: 'display', description: 'Real-time Unrestricted, QI, Blocked & In-Transit stock' },
  { code: 'MB52', title: 'Warehouse Stocks of Material', module: 'inventory', subTab: 'overview', mode: 'list', description: 'Valuation and stock balances by storage location' },
  { code: 'MB5T', title: 'Stock in Transit', module: 'inventory', subTab: 'overview', mode: 'list', description: 'Monitor inter-plant and inbound stock in transit' },
  { code: 'MB5B', title: 'Stocks for Posting Date', module: 'inventory', subTab: 'overview', mode: 'list', description: 'Historical stock position & valuation check' },
  { code: 'MB1B', title: 'Transfer Posting (Legacy Quick Mode)', module: 'inventory', subTab: 'movements', mode: 'create', description: 'Quick transfer posting (301/311)' },
  { code: 'MB1A', title: 'Goods Withdrawal (Legacy Quick Mode)', module: 'inventory', subTab: 'movements', mode: 'create', description: 'Quick goods issue / scrapping (201/261/551)' },
  { code: 'MB51', title: 'Material Document List', module: 'inventory', subTab: 'documents', mode: 'list', description: 'Full audit trail of all stock movements' },
  { code: 'MB03', title: 'Display Material Document', module: 'inventory', subTab: 'documents', mode: 'display', description: 'Inspect Material Document details & accounting value' },
  { code: 'MI01', title: 'Create Physical Inventory Doc', module: 'inventory', subTab: 'phys-inv', mode: 'create', description: 'Initiate cycle count document' },
  { code: 'MI04', title: 'Enter Inventory Count', module: 'inventory', subTab: 'phys-inv', mode: 'change', description: 'Record physical bin count quantities' },
  { code: 'MI07', title: 'Post Inventory Differences', module: 'inventory', subTab: 'phys-inv', mode: 'action', description: 'Reconcile book vs physical stock variances' },
  { code: 'LS01N', title: 'Create Storage Bin', module: 'inventory', subTab: 'wm-bins', mode: 'create', description: 'Define warehouse storage bin & capacity' },
  { code: 'LS24', title: 'Display Quants for Material', module: 'inventory', subTab: 'wm-bins', mode: 'display', description: 'Inspect bin-level stock quants & batches' },
  { code: 'LT01', title: 'Create Transfer Order', module: 'inventory', subTab: 'wm-bins', mode: 'create', description: 'Execute bin-to-bin putaway or picking task' },
  { code: 'LT10', title: 'Stock Transfer Bin-to-Bin', module: 'inventory', subTab: 'wm-bins', mode: 'action', description: 'Confirm warehouse transfer orders' },
  { code: 'LX02', title: 'WM Stock List', module: 'inventory', subTab: 'wm-bins', mode: 'list', description: 'Complete warehouse bin occupancy & dock status' },

  // Sales & Distribution (O2C)
  { code: 'VA01', title: 'Create Sales Order', module: 'sales-distribution', subTab: 'orders', mode: 'create', description: 'Create customer order with live ATP check' },
  { code: 'VA02', title: 'Change Sales Order', module: 'sales-distribution', subTab: 'orders', mode: 'change', description: 'Update sales order schedule or quantities' },
  { code: 'VA03', title: 'Display Sales Order', module: 'sales-distribution', subTab: 'orders', mode: 'display', description: 'Inspect customer order fulfillment' },
  { code: 'VA05', title: 'List of Sales Orders', module: 'sales-distribution', subTab: 'orders', mode: 'list', description: 'Monitor open & delivered customer orders' },
  { code: 'CO09', title: 'Availability Overview (ATP)', module: 'sales-distribution', subTab: 'atp', mode: 'display', description: 'Real-time Available-to-Promise stock check' },
  { code: 'VL01N', title: 'Create Outbound Delivery', module: 'sales-distribution', subTab: 'deliveries', mode: 'create', description: 'Create delivery against Sales Order' },
  { code: 'VL02N', title: 'Change Outbound Delivery / PGI', module: 'sales-distribution', subTab: 'deliveries', mode: 'change', description: 'Pick, pack, verify compliance & Post Goods Issue (601)' },
  { code: 'VL03N', title: 'Display Outbound Delivery', module: 'sales-distribution', subTab: 'deliveries', mode: 'display', description: 'Inspect delivery & picking status' },
  { code: 'VL06O', title: 'Outbound Delivery Monitor', module: 'sales-distribution', subTab: 'deliveries', mode: 'list', description: 'Monitor deliveries for picking, GI & dispatch' },
  { code: 'VL10B', title: 'Orders Due for Delivery', module: 'sales-distribution', subTab: 'deliveries', mode: 'list', description: 'Sales orders & STOs ready for delivery creation' },
  { code: 'VF01', title: 'Create Billing Document', module: 'sales-distribution', subTab: 'billing', mode: 'create', description: 'Generate customer GST invoice from PGI delivery' },
  { code: 'VF02', title: 'Change Billing Document', module: 'sales-distribution', subTab: 'billing', mode: 'change', description: 'Post billing document to accounting' },
  { code: 'VF03', title: 'Display Billing Document', module: 'sales-distribution', subTab: 'billing', mode: 'display', description: 'View customer invoice & tax breakdown' },
  { code: 'VF04', title: 'Process Billing Due List', module: 'sales-distribution', subTab: 'billing', mode: 'list', description: 'Deliveries ready for customer billing' },

  // Transportation Management
  { code: 'VT01N', title: 'Create Shipment', module: 'transportation', subTab: 'shipments', mode: 'create', description: 'Group deliveries, assign carrier, fleet & route' },
  { code: 'VT02N', title: 'Change Shipment / Milestones', module: 'transportation', subTab: 'shipments', mode: 'change', description: 'Update gate-in, transit milestones & TAT' },
  { code: 'VT03N', title: 'Display Shipment', module: 'transportation', subTab: 'shipments', mode: 'display', description: 'Inspect shipment route, freight cost & ATA' },
  { code: 'VT11', title: 'Shipment List & Tracking', module: 'transportation', subTab: 'tracking', mode: 'list', description: 'Monitor transit milestones & demurrage alerts' },

  // Demand Planning & MRP
  { code: 'MD61', title: 'Create Demand Forecast (PIR)', module: 'mrp-demand', subTab: 'pir', mode: 'create', description: 'Create Planned Independent Requirements' },
  { code: 'MD62', title: 'Change Demand Forecast (PIR)', module: 'mrp-demand', subTab: 'pir', mode: 'change', description: 'Adjust forecast volumes by material & period' },
  { code: 'MD01', title: 'Total MRP Run (Plant)', module: 'mrp-demand', subTab: 'mrp', mode: 'action', description: 'Execute live net requirements calculation & PR proposals' },
  { code: 'MD02', title: 'Single-Item MRP Run', module: 'mrp-demand', subTab: 'mrp', mode: 'action', description: 'Run MRP calculation for specific material' },
  { code: 'MD04', title: 'Stock / Requirements List', module: 'mrp-demand', subTab: 'mrp', mode: 'display', description: 'Supply vs demand pegging & shortage resolution' },
  { code: 'MD07', title: 'Current Material Overview', module: 'mrp-demand', subTab: 'mrp', mode: 'list', description: 'Days of supply & exception monitoring across materials' },

  // Quality Management & Compliance
  { code: 'QA01', title: 'Create Inspection Lot', module: 'quality', subTab: 'lots', mode: 'create', description: 'Create manual or pre-dispatch inspection lot' },
  { code: 'QA32', title: 'Inspection Lot Selection / UD', module: 'quality', subTab: 'lots', mode: 'action', description: 'Make Usage Decision (Unrestricted / Blocked)' },
  { code: 'QE51N', title: 'Results Recording', module: 'quality', subTab: 'lots', mode: 'change', description: 'Record lab measurements & tolerance checks' },

  // Document Flow
  { code: 'VBFA', title: 'Visual Document Flow Viewer', module: 'document-flow', subTab: 'flow', mode: 'display', description: 'Interactive end-to-end upstream & downstream document tree' },
];

export interface NavModuleGroup {
  id: ModuleId;
  label: string;
  primaryTCode: string;
  items: { label: string; tcode: string }[];
}

export const NAV_MODULES: NavModuleGroup[] = [
  {
    id: 'control-tower',
    label: 'SCM Control Tower',
    primaryTCode: 'ZSCM',
    items: [{ label: 'Executive Overview', tcode: 'ZSCM' }],
  },
  {
    id: 'master-data',
    label: 'Master Data',
    primaryTCode: 'MM60',
    items: [
      { label: 'Material Master', tcode: 'MM60' },
      { label: 'Vendor / BP Master', tcode: 'MKVZ' },
      { label: 'Customer Master', tcode: 'VD03' },
      { label: 'Org & Network', tcode: 'OX09' },
    ],
  },
  {
    id: 'procurement',
    label: 'Materials Mgmt (P2P)',
    primaryTCode: 'ME2N',
    items: [
      { label: 'Purchase Requisitions', tcode: 'ME5A' },
      { label: 'RFQs & Contracts', tcode: 'ME47' },
      { label: 'Purchase Orders', tcode: 'ME2N' },
      { label: 'Goods Receipt (101)', tcode: 'MIGO' },
      { label: 'Invoice Verification', tcode: 'MIRO' },
    ],
  },
  {
    id: 'inventory',
    label: 'Inventory & WM',
    primaryTCode: 'MMBE',
    items: [
      { label: 'Stock Overview', tcode: 'MMBE' },
      { label: 'Goods Movements', tcode: 'MB1B' },
      { label: 'Material Documents', tcode: 'MB51' },
      { label: 'Physical Inventory', tcode: 'MI01' },
      { label: 'Warehouse & Bins', tcode: 'LX02' },
    ],
  },
  {
    id: 'sales-distribution',
    label: 'Sales & Dist (O2C)',
    primaryTCode: 'VA05',
    items: [
      { label: 'Sales Orders', tcode: 'VA05' },
      { label: 'ATP Check', tcode: 'CO09' },
      { label: 'Outbound Deliveries', tcode: 'VL06O' },
      { label: 'Customer Billing', tcode: 'VF04' },
    ],
  },
  {
    id: 'transportation',
    label: 'Transportation (TM)',
    primaryTCode: 'VT11',
    items: [
      { label: 'Shipment Planning', tcode: 'VT01N' },
      { label: 'Transit & TAT Monitor', tcode: 'VT11' },
    ],
  },
  {
    id: 'mrp-demand',
    label: 'Demand & MRP',
    primaryTCode: 'MD04',
    items: [
      { label: 'Demand Forecast (PIR)', tcode: 'MD61' },
      { label: 'MRP & Stock/Req List', tcode: 'MD04' },
    ],
  },
  {
    id: 'quality',
    label: 'Quality & Compliance',
    primaryTCode: 'QA32',
    items: [
      { label: 'Inspection Lots & UD', tcode: 'QA32' },
      { label: 'Results Recording', tcode: 'QE51N' },
    ],
  },
  {
    id: 'document-flow',
    label: 'Document Flow',
    primaryTCode: 'VBFA',
    items: [{ label: 'Document Tree Viewer', tcode: 'VBFA' }],
  },
];

export function resolveTCode(rawInput: string): TCodeDefinition | null {
  const cleaned = rawInput
    .trim()
    .toUpperCase()
    .replace(/^\/[NO]/, '');
  return TCODE_DIRECTORY.find((t) => t.code === cleaned) || null;
}
