import React from 'react';
import { ControlTowerView } from './components/ControlTowerView';
import { DocumentFlowView } from './components/DocumentFlowView';
import { InventoryWarehouseView } from './components/InventoryWarehouseView';
import { MasterDataView } from './components/MasterDataView';
import { MrpDemandView } from './components/MrpDemandView';
import { ProcurementView } from './components/ProcurementView';
import { QualityComplianceView } from './components/QualityComplianceView';
import { SalesDistributionView } from './components/SalesDistributionView';
import { ShellLayout } from './components/ShellLayout';
import { TransportationView } from './components/TransportationView';
import { ErpProvider, useErp } from './context/ErpContext';

function WorkspaceRouter() {
  const { activeModule } = useErp();

  switch (activeModule) {
    case 'control-tower':
      return <ControlTowerView />;
    case 'master-data':
      return <MasterDataView />;
    case 'procurement':
      return <ProcurementView />;
    case 'inventory':
      return <InventoryWarehouseView />;
    case 'sales-distribution':
      return <SalesDistributionView />;
    case 'transportation':
      return <TransportationView />;
    case 'mrp-demand':
      return <MrpDemandView />;
    case 'quality':
      return <QualityComplianceView />;
    case 'document-flow':
      return <DocumentFlowView />;
    default:
      return <ControlTowerView />;
  }
}

export default function App() {
  return (
    <ErpProvider>
      <ShellLayout>
        <WorkspaceRouter />
      </ShellLayout>
    </ErpProvider>
  );
}
