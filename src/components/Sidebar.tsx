import React from 'react';
import { useScheduler, NavigationTab } from '../context/SchedulerContext';
import {
  LayoutDashboard,
  AppWindow,
  Layers,
  Shield,
  ListOrdered,
  Clock,
  Server,
  Network,
  Activity,
  PlaySquare,
  GitCommit,
  Sliders,
  Cpu,
  History,
  FileText,
  FlaskConical,
  BarChart3,
  GitFork,
  Award,
  Bell,
  Terminal,
  FileCode,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap
} from 'lucide-react';

interface NavItem {
  id: NavigationTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | number;
  highlight?: boolean;
}

export const Sidebar: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    overview,
    tasks,
    vms,
    decisions,
    sidebarCollapsed,
    setSidebarCollapsed,
    theme,
  } = useScheduler();

  const queuedCount = overview?.tasks.queued ?? tasks.filter(t => t.status === 'QUEUED' || t.status === 'WAITING_FOR_RESOURCE').length;
  const availVms = `${overview?.vms.available ?? vms.filter(v => v.status === 'AVAILABLE').length}/${overview?.vms.total ?? 15}`;

  const navGroups: { group: string; items: NavItem[] }[] = [
    {
      group: 'DASHBOARDS',
      items: [
        { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
        { id: 'external_app_dashboard', label: 'External App Dashboard', icon: Layers },
      ],
    },
    {
      group: 'WORKLOADS',
      items: [
        { id: 'applications', label: 'External Applications', icon: AppWindow },
        { id: 'task_queue', label: 'Task Queue', icon: ListOrdered, badge: queuedCount },
        { id: 'task_history', label: 'Task History', icon: Clock },
      ],
    },
    {
      group: 'INFRASTRUCTURE',
      items: [
        { id: 'virtual_machines', label: 'Virtual Machines', icon: Server, badge: availVms },
        { id: 'hosts_datacenter', label: 'Hosts / Datacenter', icon: Network },
        { id: 'resource_monitor', label: 'Resource Monitor', icon: Activity },
      ],
    },
    {
      group: 'SCHEDULER',
      items: [
        { id: 'live_scheduler', label: 'Live Scheduler', icon: PlaySquare, highlight: true },
        { id: 'scheduling_decisions', label: 'Scheduling Decisions', icon: GitCommit, badge: decisions.length > 0 ? decisions.length : undefined },
        { id: 'dynamic_weights', label: 'Dynamic Weights', icon: Sliders },
      ],
    },
    {
      group: 'SIMULATION',
      items: [
        { id: 'cloudsim', label: 'CloudSim Simulator', icon: Cpu },
        { id: 'simulation_runs', label: 'Simulation Runs', icon: History },
        { id: 'execution_records', label: 'Execution Records', icon: FileText },
      ],
    },
    {
      group: 'RESEARCH',
      items: [
        { id: 'experiments', label: 'Experiment Runner', icon: FlaskConical },
        { id: 'baseline_comparison', label: 'Algorithm Comparison', icon: BarChart3 },
        { id: 'ablation_study', label: 'Ablation Study', icon: GitFork },
        { id: 'research_metrics', label: 'Research Metrics', icon: Award },
      ],
    },
    {
      group: 'SYSTEM',
      items: [
        { id: 'events', label: 'Events', icon: Bell },
        { id: 'system_logs', label: 'Logs', icon: Terminal },
        { id: 'api_docs', label: 'API Documentation', icon: FileCode },
        { id: 'settings_research', label: 'Settings', icon: Settings },
      ],
    },
  ];

  return (
    <aside
      className={`border-r ${
        theme === 'dark' ? 'border-slate-800 bg-slate-900/80 text-slate-100' : 'border-slate-200 bg-white text-slate-800'
      } backdrop-blur-md flex flex-col justify-between flex-shrink-0 select-none transition-all duration-200 z-20 ${
        sidebarCollapsed ? 'w-16' : 'w-60 lg:w-64'
      }`}
    >
      {/* Scrollable Navigation List */}
      <div className={`flex-1 overflow-y-auto py-3 px-2 space-y-5 scrollbar-thin ${
        theme === 'dark' ? 'scrollbar-thumb-slate-800' : 'scrollbar-thumb-slate-300'
      }`}>
        {navGroups.map((group, gIdx) => (
          <div key={gIdx} className="space-y-1">
            {!sidebarCollapsed && (
              <h3 className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-500 px-2.5 mb-1">
                {group.group}
              </h3>
            )}
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`w-full flex items-center ${
                      sidebarCollapsed ? 'justify-center px-0 py-2.5' : 'justify-between px-2.5 py-1.5'
                    } rounded-lg text-xs font-mono font-medium transition-all group relative ${
                      isActive
                        ? theme === 'dark'
                          ? 'bg-indigo-600/20 text-white border border-indigo-500/40 shadow-sm shadow-indigo-500/10'
                          : 'bg-indigo-50 text-indigo-700 font-semibold border border-indigo-200 shadow-xs'
                        : theme === 'dark'
                          ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60 border border-transparent'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-transparent'
                    } ${item.highlight && !isActive ? (theme === 'dark' ? 'text-sky-300 font-semibold' : 'text-sky-600 font-semibold') : ''}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : item.highlight
                            ? 'text-sky-500'
                            : 'text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-200'
                        }`}
                      />
                      {!sidebarCollapsed && (
                        <span className="truncate text-left">{item.label}</span>
                      )}
                    </div>

                    {!sidebarCollapsed && item.badge !== undefined && (
                      <span
                        className={`text-[10px] font-mono px-1.5 py-0.2 rounded font-semibold shrink-0 ml-1.5 ${
                          isActive
                            ? theme === 'dark'
                              ? 'bg-indigo-500/30 text-indigo-200 border border-indigo-500/40'
                              : 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                            : theme === 'dark'
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}

                    {/* Tooltip on collapsed */}
                    {sidebarCollapsed && (
                      <div className={`absolute left-full ml-2 px-2.5 py-1 text-xs font-mono rounded-md shadow-lg border whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-50 ${
                        theme === 'dark'
                          ? 'bg-slate-900 text-slate-200 border-slate-700'
                          : 'bg-white text-slate-800 border-slate-200 shadow-md'
                      }`}>
                        {item.label}
                        {item.badge !== undefined && ` (${item.badge})`}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Collapse Toggle & Footer Controls */}
      <div className={`p-2 border-t ${
        theme === 'dark' ? 'border-slate-800/80 bg-slate-950/60' : 'border-slate-200 bg-slate-50/80'
      } flex items-center justify-between`}>
        {!sidebarCollapsed && (
          <div className="text-[10px] font-mono text-slate-500 px-1 truncate">
            AdaptiveAI Control Plane
          </div>
        )}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className={`p-1.5 rounded-lg transition-colors ${
            theme === 'dark'
              ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/60'
          } ${sidebarCollapsed ? 'mx-auto' : ''}`}
          title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {sidebarCollapsed ? (
            <ChevronRight className="w-4 h-4" />
          ) : (
            <ChevronLeft className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
};
