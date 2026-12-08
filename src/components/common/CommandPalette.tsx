import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useScheduler, NavigationTab } from '../../context/SchedulerContext';
import {
  Search,
  X,
  Server,
  Layers,
  AppWindow,
  GitCommit,
  ArrowRight,
  Clock,
  Play,
  RotateCw,
  PlusCircle,
  FileCode,
  Sliders,
  FlaskConical,
  BarChart3,
  Cpu,
  Shield
} from 'lucide-react';

export const CommandPalette: React.FC = () => {
  const {
    isCommandPaletteOpen,
    setIsCommandPaletteOpen,
    tasks,
    vms,
    decisions,
    setActiveTab,
    setSelectedTaskId,
    setSelectedVmId,
    triggerSchedulerCycle,
    setIsSubmitModalOpen,
  } = useScheduler();

  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global shortcut listeners (Ctrl+K, Cmd+K, or '/')
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen(!isCommandPaletteOpen);
      } else if (e.key === '/' && !isCommandPaletteOpen && !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setIsCommandPaletteOpen(true);
      } else if (e.key === 'Escape' && isCommandPaletteOpen) {
        setIsCommandPaletteOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isCommandPaletteOpen, setIsCommandPaletteOpen]);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isCommandPaletteOpen]);

  interface SearchItem {
    id: string;
    title: string;
    subtitle: string;
    category: 'TASK' | 'VM' | 'ACTION' | 'NAVIGATION' | 'DECISION';
    icon: React.ComponentType<{ className?: string }>;
    onSelect: () => void;
    badge?: string;
    badgeColor?: string;
  }

  const items = useMemo<SearchItem[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SearchItem[] = [];

    // Quick Actions
    const actions: SearchItem[] = [
      {
        id: 'act-submit',
        title: 'Submit Computational Task',
        subtitle: 'Ingest workload into scheduler queue',
        category: 'ACTION',
        icon: PlusCircle,
        onSelect: () => {
          setIsCommandPaletteOpen(false);
          setIsSubmitModalOpen(true);
        },
      },
      {
        id: 'act-cycle',
        title: 'Run Immediate Scheduler Cycle',
        subtitle: 'Evaluate queued tasks, score candidate VMs and dispatch',
        category: 'ACTION',
        icon: RotateCw,
        onSelect: () => {
          setIsCommandPaletteOpen(false);
          triggerSchedulerCycle();
        },
      },
      {
        id: 'nav-admin-dashboard',
        title: 'Admin Control Plane Dashboard',
        subtitle: 'Datacenter cluster infrastructure KPIs, host telemetry & scheduler controls',
        category: 'NAVIGATION',
        icon: Shield,
        onSelect: () => {
          setActiveTab('admin_dashboard');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'nav-app-dashboard',
        title: 'External Application Tenant Dashboard',
        subtitle: 'Client application metrics, task queue, SLA latency & developer API keys',
        category: 'NAVIGATION',
        icon: AppWindow,
        onSelect: () => {
          setActiveTab('external_app_dashboard');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'nav-live',
        title: 'Live Pipeline Visualizer',
        subtitle: 'Real-time task scheduling and execution flow',
        category: 'NAVIGATION',
        icon: Play,
        onSelect: () => {
          setActiveTab('live_scheduler');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'nav-vms',
        title: 'Virtual Machines Control Plane',
        subtitle: 'Inspect 15 heterogeneous cloud VM instances',
        category: 'NAVIGATION',
        icon: Server,
        onSelect: () => {
          setActiveTab('virtual_machines');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'nav-weights',
        title: 'Dynamic Objective Weights',
        subtitle: 'Sensitivity coupling matrix & context signals',
        category: 'NAVIGATION',
        icon: Sliders,
        onSelect: () => {
          setActiveTab('dynamic_weights');
          setIsCommandPaletteOpen(false);
        },
      },
      {
        id: 'nav-experiments',
        title: 'Academic Benchmark Experiments',
        subtitle: 'Run comparative scenarios vs FCFS, RR, Min-Min',
        category: 'NAVIGATION',
        icon: FlaskConical,
        onSelect: () => {
          setActiveTab('experiments');
          setIsCommandPaletteOpen(false);
        },
      },
    ];

    if (!q) {
      return actions.slice(0, 5);
    }

    // Filter Tasks
    tasks.forEach(t => {
      const match =
        t.id.toLowerCase().includes(q) ||
        (t.externalTaskId && t.externalTaskId.toLowerCase().includes(q)) ||
        t.taskType.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q);

      if (match) {
        results.push({
          id: `task-${t.id}`,
          title: `${t.id} ${t.externalTaskId ? `(${t.externalTaskId})` : ''}`,
          subtitle: `${t.taskType.replace(/_/g, ' ')} • Priority ${t.priority} • CPU: ${t.cpuRequirement}c • RAM: ${t.ramRequirement}GB`,
          category: 'TASK',
          icon: Layers,
          badge: t.status,
          badgeColor:
            t.status === 'COMPLETED' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
            t.status === 'RUNNING' ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' :
            t.status === 'QUEUED' ? 'bg-amber-500/20 text-amber-300 border-amber-500/30' :
            'bg-slate-700/50 text-slate-300 border-slate-600',
          onSelect: () => {
            setSelectedTaskId(t.id);
            setIsCommandPaletteOpen(false);
          },
        });
      }
    });

    // Filter VMs
    vms.forEach(v => {
      const match =
        v.id.toLowerCase().includes(q) ||
        v.name.toLowerCase().includes(q) ||
        v.vmType.toLowerCase().includes(q) ||
        v.hostId.toLowerCase().includes(q);

      if (match) {
        results.push({
          id: `vm-${v.id}`,
          title: `${v.name} (${v.id})`,
          subtitle: `${v.vmType.replace(/_/g, ' ')} • ${v.cpuCores} vCPU • ${v.ramGb}GB RAM • ${v.mips} MIPS • ${v.hostId}`,
          category: 'VM',
          icon: Server,
          badge: v.status,
          badgeColor:
            v.status === 'AVAILABLE' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
            v.status === 'BUSY' ? 'bg-sky-500/20 text-sky-300 border-sky-500/30' :
            v.status === 'OVERLOADED' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' :
            'bg-amber-500/20 text-amber-300 border-amber-500/30',
          onSelect: () => {
            setSelectedVmId(v.id);
            setIsCommandPaletteOpen(false);
          },
        });
      }
    });

    // Filter Decisions
    decisions.forEach(d => {
      if (d.id.toLowerCase().includes(q) || d.taskId.toLowerCase().includes(q) || d.selectedVmId.toLowerCase().includes(q)) {
        results.push({
          id: `dec-${d.id}`,
          title: `Decision ${d.id} for ${d.taskId}`,
          subtitle: `Selected ${d.selectedVmId} • Evaluated ${d.candidateVmIds.length} candidate VMs`,
          category: 'DECISION',
          icon: GitCommit,
          badge: d.selectedVmId,
          badgeColor: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
          onSelect: () => {
            setActiveTab('scheduling_decisions');
            setIsCommandPaletteOpen(false);
          },
        });
      }
    });

    // Filter Actions & Navigation
    actions.forEach(a => {
      if (a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)) {
        results.push(a);
      }
    });

    return results.slice(0, 15);
  }, [query, tasks, vms, decisions, setActiveTab, setSelectedTaskId, setSelectedVmId, setIsCommandPaletteOpen, triggerSchedulerCycle, setIsSubmitModalOpen]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < items.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : items.length - 1));
    } else if (e.key === 'Enter' && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].onSelect();
    }
  };

  if (!isCommandPaletteOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm transition-opacity"
        onClick={() => setIsCommandPaletteOpen(false)}
      />

      {/* Palette Card */}
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl shadow-slate-950/80 overflow-hidden flex flex-col z-10 antialiased">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-800 bg-slate-900/90 gap-3">
          <Search className="w-5 h-5 text-indigo-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search tasks, VMs, decisions, or jump to page... (e.g. TASK-1001, VM-07, c6g)"
            className="flex-1 bg-transparent border-0 text-slate-100 text-sm focus:outline-none placeholder:text-slate-500 font-sans"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-slate-500 hover:text-slate-300 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] font-mono font-medium text-slate-400 bg-slate-800 border border-slate-700 rounded">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 divide-y divide-slate-800/40">
          {items.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-sm">
              No matching tasks, virtual machines, or commands found for "{query}".
            </div>
          ) : (
            items.map((item, index) => {
              const isSelected = index === selectedIndex;
              const Icon = item.icon;
              return (
                <div
                  key={item.id}
                  onClick={item.onSelect}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors ${
                    isSelected ? 'bg-indigo-600/20 text-white border border-indigo-500/30' : 'text-slate-300 hover:bg-slate-800/60'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`p-2 rounded-md ${isSelected ? 'bg-indigo-500/20 text-indigo-300' : 'bg-slate-800 text-slate-400'}`}>
                      <Icon className="w-4 h-4 shrink-0" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate flex items-center gap-2">
                        <span>{item.title}</span>
                        {item.badge && (
                          <span className={`text-[10px] font-mono uppercase px-1.5 py-0.2 rounded border ${item.badgeColor || 'bg-slate-800 text-slate-300 border-slate-700'}`}>
                            {item.badge}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">{item.subtitle}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    <span className="text-[10px] uppercase font-mono text-slate-500">{item.category}</span>
                    <ArrowRight className={`w-3.5 h-3.5 ${isSelected ? 'text-indigo-400' : 'text-slate-600'}`} />
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2 border-t border-slate-800/80 bg-slate-950/60 flex items-center justify-between text-[11px] text-slate-500 font-mono">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
            <span>ESC Close</span>
          </div>
          <div>AdaptiveAI Control Plane Search</div>
        </div>
      </div>
    </div>
  );
};
