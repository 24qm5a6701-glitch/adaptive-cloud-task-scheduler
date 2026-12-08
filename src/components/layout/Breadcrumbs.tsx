import React from 'react';
import { useScheduler, NavigationTab } from '../../context/SchedulerContext';
import { ChevronRight, Server, Layers, Cpu, PlaySquare, FlaskConical, Settings, Activity } from 'lucide-react';

export const Breadcrumbs: React.FC = () => {
  const { activeTab, setActiveTab } = useScheduler();

  const getBreadcrumbData = (tab: NavigationTab): { section: string; sectionIcon: any; pageName: string } => {
    switch (tab) {
      case 'dashboard':
      case 'admin_dashboard':
        return { section: 'Overview', sectionIcon: Cpu, pageName: 'Dashboard' };
      case 'external_app_dashboard':
        return { section: 'Workloads', sectionIcon: Layers, pageName: 'External Applications' };
      case 'applications':
        return { section: 'Workloads', sectionIcon: Layers, pageName: 'Applications' };
      case 'task_queue':
        return { section: 'Workloads', sectionIcon: Layers, pageName: 'Task Queue' };
      case 'task_history':
        return { section: 'Workloads', sectionIcon: Layers, pageName: 'Task History' };
      case 'task_submission':
        return { section: 'Workloads', sectionIcon: Layers, pageName: 'Submit Task' };
      case 'virtual_machines':
        return { section: 'Infrastructure', sectionIcon: Server, pageName: 'Virtual Machines' };
      case 'hosts_datacenter':
        return { section: 'Infrastructure', sectionIcon: Server, pageName: 'Hosts / Datacenter' };
      case 'resource_monitor':
        return { section: 'Infrastructure', sectionIcon: Activity, pageName: 'Resource Monitor' };
      case 'live_scheduler':
        return { section: 'Scheduler', sectionIcon: PlaySquare, pageName: 'Live Scheduler' };
      case 'scheduling_decisions':
        return { section: 'Scheduler', sectionIcon: PlaySquare, pageName: 'Scheduling Decisions' };
      case 'dynamic_weights':
        return { section: 'Scheduler', sectionIcon: PlaySquare, pageName: 'Dynamic Weights' };
      case 'cloudsim':
        return { section: 'Simulation', sectionIcon: Server, pageName: 'CloudSim Simulator' };
      case 'simulation_runs':
        return { section: 'Simulation', sectionIcon: Server, pageName: 'Simulation Runs' };
      case 'execution_records':
        return { section: 'Simulation', sectionIcon: Server, pageName: 'Execution Records' };
      case 'experiments':
        return { section: 'Research', sectionIcon: FlaskConical, pageName: 'Experiment Runner' };
      case 'baseline_comparison':
        return { section: 'Research', sectionIcon: FlaskConical, pageName: 'Algorithm Comparison' };
      case 'ablation_study':
        return { section: 'Research', sectionIcon: FlaskConical, pageName: 'Ablation Study' };
      case 'research_metrics':
        return { section: 'Research', sectionIcon: FlaskConical, pageName: 'Research Metrics' };
      case 'events':
        return { section: 'System', sectionIcon: Settings, pageName: 'Events' };
      case 'system_logs':
        return { section: 'System', sectionIcon: Settings, pageName: 'System Logs' };
      case 'api_docs':
        return { section: 'System', sectionIcon: Settings, pageName: 'API Documentation' };
      case 'settings_research':
        return { section: 'System', sectionIcon: Settings, pageName: 'Settings' };
      default:
        return { section: 'Overview', sectionIcon: Cpu, pageName: 'Dashboard' };
    }
  };

  const { section, sectionIcon: SectionIcon, pageName } = getBreadcrumbData(activeTab);

  return (
    <nav className="flex items-center gap-1.5 text-xs font-mono text-slate-500 mb-4 select-none">
      <button
        onClick={() => setActiveTab('dashboard')}
        className="hover:text-indigo-600 dark:hover:text-slate-200 transition-colors flex items-center gap-1 font-medium text-slate-600 dark:text-slate-400"
      >
        <Server className="w-3.5 h-3.5 text-indigo-500" />
        <span>Datacenter</span>
      </button>

      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

      <span className="text-slate-500 flex items-center gap-1">
        <SectionIcon className="w-3.5 h-3.5 text-slate-400" />
        <span>{section}</span>
      </span>

      <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />

      <span className="text-slate-800 dark:text-slate-200 font-semibold bg-slate-100 dark:bg-slate-800/60 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700/50">
        {pageName}
      </span>
    </nav>
  );
};
