import React from 'react';
import { SchedulerProvider, useScheduler } from './context/SchedulerContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { LoginPage } from './components/pages/LoginPage';
import { Sidebar } from './components/Sidebar';
import { CommandPalette } from './components/common/CommandPalette';
import { SubmitTaskModal } from './components/modals/SubmitTaskModal';
import { VmDetailsModal } from './components/modals/VmDetailsModal';
import { LoginModal } from './components/modals/LoginModal';
import { TaskDetailsModal } from './components/pages/TaskDetailsModal';

// Existing Pages
import { OverviewDashboard } from './components/pages/OverviewDashboard';
import { ExternalAppDashboard } from './components/pages/ExternalAppDashboard';
import { LiveSchedulerPage } from './components/pages/LiveSchedulerPage';
import { TaskSubmissionPage } from './components/pages/TaskSubmissionPage';
import { TaskQueuePage } from './components/pages/TaskQueuePage';
import { ApplicationsPage } from './components/pages/ApplicationsPage';
import { WorkloadGeneratorPage } from './components/pages/WorkloadGeneratorPage';
import { VirtualMachinesPage } from './components/pages/VirtualMachinesPage';
import { DecisionsPage } from './components/pages/DecisionsPage';
import { CloudSimPage } from './components/pages/CloudSimPage';
import { ExperimentsPage } from './components/pages/ExperimentsPage';
import { BaselineComparisonPage } from './components/pages/BaselineComparisonPage';
import { AblationStudyPage } from './components/pages/AblationStudyPage';
import { SystemLogsPage } from './components/pages/SystemLogsPage';
import { HealthReportsPage } from './components/pages/HealthReportsPage';
import { ApiDocsPage } from './components/pages/ApiDocsPage';
import { SettingsAndResearchPage } from './components/pages/SettingsAndResearchPage';

// Newly Added Control Plane Pages
import { TaskHistoryPage } from './components/pages/TaskHistoryPage';
import { HostsDatacenterPage } from './components/pages/HostsDatacenterPage';
import { ResourceMonitorPage } from './components/pages/ResourceMonitorPage';
import { DynamicWeightsPage } from './components/pages/DynamicWeightsPage';
import { SimulationRunsPage } from './components/pages/SimulationRunsPage';
import { ExecutionRecordsPage } from './components/pages/ExecutionRecordsPage';
import { ResearchMetricsPage } from './components/pages/ResearchMetricsPage';
import { EventsPage } from './components/pages/EventsPage';

const AppContent: React.FC = () => {
  const {
    activeTab,
    selectedTaskId,
    setSelectedTaskId,
    selectedVmId,
    setSelectedVmId,
    theme,
  } = useScheduler();
  const { userProfile, currentUser } = useAuth();

  // Show Login Page first when on dashboard if not authenticated
  const isAuthenticated = Boolean(userProfile || currentUser);

  if (!isAuthenticated) {
    return <LoginPage />;
  }

  const renderActivePage = () => {
    switch (activeTab) {
      // 1. OVERVIEW & DASHBOARDS
      case 'dashboard':
      case 'admin_dashboard':
        return <OverviewDashboard />;
      case 'external_app_dashboard':
        return <ExternalAppDashboard />;

      // 2. WORKLOADS
      case 'applications':
        return <ApplicationsPage />;
      case 'task_queue':
        return <TaskQueuePage />;
      case 'task_history':
        return <TaskHistoryPage />;
      case 'task_submission':
        return <TaskSubmissionPage />;
      case 'workload_generator':
        return <WorkloadGeneratorPage />;

      // 3. INFRASTRUCTURE
      case 'virtual_machines':
        return <VirtualMachinesPage />;
      case 'hosts_datacenter':
        return <HostsDatacenterPage />;
      case 'resource_monitor':
        return <ResourceMonitorPage />;

      // 4. SCHEDULER
      case 'live_scheduler':
        return <LiveSchedulerPage />;
      case 'scheduling_decisions':
        return <DecisionsPage />;
      case 'dynamic_weights':
        return <DynamicWeightsPage />;

      // 5. SIMULATION
      case 'cloudsim':
        return <CloudSimPage />;
      case 'simulation_runs':
        return <SimulationRunsPage />;
      case 'execution_records':
        return <ExecutionRecordsPage />;

      // 6. RESEARCH
      case 'experiments':
        return <ExperimentsPage />;
      case 'baseline_comparison':
        return <BaselineComparisonPage />;
      case 'ablation_study':
        return <AblationStudyPage />;
      case 'research_metrics':
        return <ResearchMetricsPage />;

      // 7. SYSTEM
      case 'events':
        return <EventsPage />;
      case 'system_logs':
        return <SystemLogsPage />;
      case 'health_reports':
        return <HealthReportsPage />;
      case 'api_docs':
        return <ApiDocsPage />;
      case 'settings_research':
        return <SettingsAndResearchPage />;

      default:
        return <OverviewDashboard />;
    }
  };

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'bg-slate-950 text-slate-100 selection:bg-indigo-500/30 selection:text-indigo-200' : 'bg-white text-slate-900 selection:bg-indigo-500/20 selection:text-indigo-900'} flex flex-col antialiased`}>
      {/* Top Application Bar */}
      <Navbar />

      {/* Main Layout Area */}
      <div className={`flex-1 flex overflow-hidden ${theme === 'dark' ? 'bg-slate-950' : 'bg-slate-50'}`}>
        {/* Left Sidebar Navigation */}
        <Sidebar />

        {/* Main Content Area */}
        <main className={`flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 ${theme === 'dark' ? 'bg-slate-950/90 text-slate-100 scrollbar-thumb-slate-800' : 'bg-slate-50/80 text-slate-900 scrollbar-thumb-slate-300'} scrollbar-thin`}>
          <div className="max-w-7xl mx-auto pb-16">
            {renderActivePage()}
          </div>
        </main>
      </div>

      {/* Global Command Palette (⌘K) */}
      <CommandPalette />

      {/* Quick Task Submission Modal */}
      <SubmitTaskModal />

      {/* Dual Login Modal (Admin & External Application) */}
      <LoginModal />

      {/* Task Details Drilldown Modal */}
      {selectedTaskId && (
        <TaskDetailsModal
          taskId={selectedTaskId}
          onClose={() => setSelectedTaskId(null)}
        />
      )}

      {/* VM Details Drilldown Modal */}
      {selectedVmId && (
        <VmDetailsModal
          vmId={selectedVmId}
          onClose={() => setSelectedVmId(null)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <SchedulerProvider>
        <AppContent />
      </SchedulerProvider>
    </AuthProvider>
  );
}
