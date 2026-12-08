import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import {
  Task,
  VirtualMachine,
  SchedulerDecision,
  OverviewMetrics,
  SchedulerConfig,
  Experiment,
  SystemLog,
  AppNotification,
} from '../types';
import { ApiClient } from '../api';

export type NavigationTab = 
  | 'dashboard'
  | 'admin_dashboard'
  | 'external_app_dashboard'
  | 'applications'
  | 'task_queue'
  | 'task_history'
  | 'task_submission'
  | 'virtual_machines'
  | 'hosts_datacenter'
  | 'resource_monitor'
  | 'live_scheduler'
  | 'scheduling_decisions'
  | 'dynamic_weights'
  | 'cloudsim'
  | 'simulation_runs'
  | 'execution_records'
  | 'experiments'
  | 'baseline_comparison'
  | 'ablation_study'
  | 'research_metrics'
  | 'events'
  | 'system_logs'
  | 'api_docs'
  | 'settings_research'
  | 'workload_generator'
  | 'health_reports';

interface SchedulerContextType {
  activeTab: NavigationTab;
  setActiveTab: (tab: NavigationTab) => void;
  tasks: Task[];
  vms: VirtualMachine[];
  decisions: SchedulerDecision[];
  overview: OverviewMetrics | null;
  schedulerStatus: { running: boolean; queueLength: number } | null;
  config: SchedulerConfig | null;
  experiments: Experiment[];
  logs: SystemLog[];
  selectedTaskId: string | null;
  setSelectedTaskId: (id: string | null) => void;
  selectedVmId: string | null;
  setSelectedVmId: (id: string | null) => void;
  selectedDecisionId: string | null;
  setSelectedDecisionId: (id: string | null) => void;
  isCommandPaletteOpen: boolean;
  setIsCommandPaletteOpen: (open: boolean) => void;
  isSubmitModalOpen: boolean;
  setIsSubmitModalOpen: (open: boolean) => void;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  notifications: AppNotification[];
  dismissNotification: (id: string) => void;
  clearAllNotifications: () => void;
  isDemoRunning: boolean;
  sseConnected: boolean;
  theme: 'light' | 'dark';
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  refreshAll: () => Promise<void>;
  runOneClickDemo: () => Promise<void>;
  triggerSchedulerCycle: () => Promise<void>;
  toggleSchedulerPause: () => Promise<void>;
}

const SchedulerContext = createContext<SchedulerContextType | undefined>(undefined);

export const SchedulerProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [activeTab, setActiveTab] = useState<NavigationTab>('dashboard');
  const [tasks, setTasks] = useState<Task[]>([]);
  const [vms, setVms] = useState<VirtualMachine[]>([]);
  const [decisions, setDecisions] = useState<SchedulerDecision[]>([]);
  const [overview, setOverview] = useState<OverviewMetrics | null>(null);
  const [schedulerStatus, setSchedulerStatus] = useState<{ running: boolean; queueLength: number } | null>(null);
  const [config, setConfig] = useState<SchedulerConfig | null>(null);
  const [experiments, setExperiments] = useState<Experiment[]>([]);
  const [logs, setLogs] = useState<SystemLog[]>([]);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedVmId, setSelectedVmId] = useState<string | null>(null);
  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'notif-1',
      title: 'Datacenter Health Nominal',
      message: '15/15 heterogeneous instances operational across 3 availability zones.',
      type: 'SUCCESS',
      timestamp: new Date().toISOString(),
      read: false,
    },
    {
      id: 'notif-2',
      title: 'Adaptive AI Engine Active',
      message: 'Sensitivity weighting coupling matrix calibrated to dynamic cluster load.',
      type: 'INFO',
      timestamp: new Date(Date.now() - 60000).toISOString(),
      read: false,
    }
  ]);
  const [isDemoRunning, setIsDemoRunning] = useState<boolean>(false);
  const [sseConnected, setSseConnected] = useState<boolean>(false);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      localStorage.removeItem('adaptive_theme');
    } catch {}
    return 'light';
  });

  useEffect(() => {
    try {
      localStorage.setItem('adaptive_theme', theme);
    } catch {}
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  }, []);

  const clearAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const refreshAll = useCallback(async () => {
    try {
      const [tList, vList, dList, oMetrics, sStatus, sCfg, eList, lList] = await Promise.all([
        ApiClient.getTasks().catch(() => []),
        ApiClient.getVms().catch(() => []),
        ApiClient.getDecisions(30).catch(() => []),
        ApiClient.getOverviewMetrics().catch(() => null),
        ApiClient.getSchedulerStatus().catch(() => null),
        ApiClient.getSchedulerConfig().catch(() => null),
        ApiClient.getExperiments().catch(() => []),
        ApiClient.getLogs(undefined, 50).catch(() => []),
      ]);

      setTasks(tList);
      setVms(vList);
      setDecisions(dList);
      if (oMetrics) setOverview(oMetrics);
      if (sStatus) setSchedulerStatus({ running: sStatus.running, queueLength: sStatus.queueLength });
      if (sCfg) setConfig(sCfg);
      setExperiments(eList);
      setLogs(lList);
    } catch (err) {
      console.error('Error refreshing scheduler data:', err);
    }
  }, []);

  // Initialize and establish Server-Sent Events (SSE) connection
  useEffect(() => {
    refreshAll();

    const evtSource = new EventSource('/api/v1/live');

    evtSource.onopen = () => {
      setSseConnected(true);
    };

    evtSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'CONNECTED') {
          setSseConnected(true);
          return;
        }

        // On any significant cluster event, gently trigger data refresh
        if (
          data.type === 'TASK_QUEUED' ||
          data.type === 'TASK_PROFILED' ||
          data.type === 'PREDICTION_COMPLETED' ||
          data.type === 'WEIGHTS_CALCULATED' ||
          data.type === 'CANDIDATES_SELECTED' ||
          data.type === 'TASK_ASSIGNED' ||
          data.type === 'TASK_STARTED' ||
          data.type === 'TASK_COMPLETED' ||
          data.type === 'VM_RELEASED' ||
          data.type === 'VM_SELECTED' ||
          data.type === 'RESOURCE_SCAN' ||
          data.type === 'SCHEDULER_CYCLE' ||
          data.type === 'EXPERIMENT_UPDATE'
        ) {
          refreshAll();
        }
      } catch (e) {
        console.error('SSE JSON error', e);
      }
    };

    evtSource.onerror = () => {
      setSseConnected(false);
    };

    // Polling fallback every 3 seconds to guarantee freshness
    const interval = setInterval(() => {
      refreshAll();
    }, 3000);

    return () => {
      evtSource.close();
      clearInterval(interval);
    };
  }, [refreshAll]);

  const runOneClickDemo = async () => {
    setIsDemoRunning(true);
    try {
      await ApiClient.runCompleteDemo();
      await refreshAll();
      setActiveTab('live_scheduler');
    } catch (err) {
      console.error('Failed to run complete demo:', err);
    } finally {
      setTimeout(() => setIsDemoRunning(false), 2500);
    }
  };

  const triggerSchedulerCycle = async () => {
    try {
      await ApiClient.runSchedulerCycle();
      await refreshAll();
    } catch (err) {
      console.error('Error running cycle:', err);
    }
  };

  const toggleSchedulerPause = async () => {
    try {
      if (schedulerStatus?.running) {
        await ApiClient.pauseScheduler();
      } else {
        await ApiClient.resumeScheduler();
      }
      await refreshAll();
    } catch (err) {
      console.error('Error toggling scheduler:', err);
    }
  };

  return (
    <SchedulerContext.Provider
      value={{
        activeTab,
        setActiveTab,
        tasks,
        vms,
        decisions,
        overview,
        schedulerStatus,
        config,
        experiments,
        logs,
        selectedTaskId,
        setSelectedTaskId,
        selectedVmId,
        setSelectedVmId,
        selectedDecisionId,
        setSelectedDecisionId,
        isCommandPaletteOpen,
        setIsCommandPaletteOpen,
        isSubmitModalOpen,
        setIsSubmitModalOpen,
        sidebarCollapsed,
        setSidebarCollapsed,
        notifications,
        dismissNotification,
        clearAllNotifications,
        isDemoRunning,
        sseConnected,
        theme,
        setTheme,
        toggleTheme,
        refreshAll,
        runOneClickDemo,
        triggerSchedulerCycle,
        toggleSchedulerPause,
      }}
    >
      {children}
    </SchedulerContext.Provider>
  );
};

export const useScheduler = () => {
  const context = useContext(SchedulerContext);
  if (!context) {
    throw new Error('useScheduler must be used within a SchedulerProvider');
  }
  return context;
};
