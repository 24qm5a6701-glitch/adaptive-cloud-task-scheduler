import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useScheduler } from '../context/SchedulerContext';
import {
  Search,
  X,
  Clock,
  Server,
  FileText,
  ArrowRight,
  Layers,
  Cpu,
  CheckCircle2,
  AlertTriangle,
  Info,
  Activity,
  CornerDownLeft,
  ChevronRight
} from 'lucide-react';

export const GlobalSearch: React.FC = () => {
  const {
    tasks,
    vms,
    logs,
    setActiveTab,
    setSelectedTaskId,
  } = useScheduler();

  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global keyboard shortcut: Cmd+K / Ctrl+K to focus search, Esc to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Click outside listener to close dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filtered Tasks
  const matchedTasks = useMemo(() => {
    if (!query.trim()) return tasks.slice(0, 4);
    const q = query.toLowerCase();
    return tasks
      .filter(t =>
        t.id.toLowerCase().includes(q) ||
        t.taskType.toLowerCase().includes(q) ||
        t.applicationId.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        (t.assignedVmId && t.assignedVmId.toLowerCase().includes(q))
      )
      .slice(0, 5);
  }, [tasks, query]);

  // Filtered VMs
  const matchedVms = useMemo(() => {
    if (!query.trim()) return vms.slice(0, 4);
    const q = query.toLowerCase();
    return vms
      .filter(v =>
        v.id.toLowerCase().includes(q) ||
        (v.name && v.name.toLowerCase().includes(q)) ||
        v.dataCenterId.toLowerCase().includes(q) ||
        v.vmType.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q) ||
        `${v.cpuCores}c`.includes(q) ||
        `${v.ramGb}gb`.includes(q)
      )
      .slice(0, 5);
  }, [vms, query]);

  // Filtered Logs
  const matchedLogs = useMemo(() => {
    if (!query.trim()) return logs.slice(0, 4);
    const q = query.toLowerCase();
    return logs
      .filter(l =>
        l.message.toLowerCase().includes(q) ||
        l.category.toLowerCase().includes(q) ||
        l.level.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [logs, query]);

  const hasAnyResults = matchedTasks.length > 0 || matchedVms.length > 0 || matchedLogs.length > 0;

  const handleSelectTask = (taskId: string) => {
    setSelectedTaskId(taskId);
    setActiveTab('live_scheduler');
    setIsOpen(false);
    setQuery('');
  };

  const handleSelectVm = (vmId: string) => {
    setActiveTab('virtual_machines');
    setIsOpen(false);
    setQuery('');
  };

  const handleSelectLog = () => {
    setActiveTab('experiments');
    setIsOpen(false);
    setQuery('');
  };

  return (
    <div ref={containerRef} className="relative w-64 md:w-80 lg:w-96 font-mono text-xs">
      {/* Search Input Box */}
      <div className="relative flex items-center">
        <div className="absolute left-3 text-slate-500 pointer-events-none">
          <Search className="w-3.5 h-3.5" />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={e => {
            setQuery(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          placeholder="Search Tasks, VMs, Logs... (Ctrl+K)"
          className="w-full bg-slate-950/80 border border-slate-800 rounded-lg pl-8 pr-16 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/50 transition-all font-sans"
        />

        <div className="absolute right-2 flex items-center gap-1">
          {query ? (
            <button
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 rounded text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-block px-1.5 py-0.5 text-[10px] text-slate-500 bg-slate-900 border border-slate-800 rounded">
              ⌘K
            </kbd>
          )}
        </div>
      </div>

      {/* Dropdown Results Palette */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-slate-900 border border-slate-800 rounded-xl shadow-2xl z-50 max-h-[460px] overflow-y-auto divide-y divide-slate-800/80 backdrop-blur-xl">
          {/* Header context */}
          <div className="p-2 px-3 bg-slate-950/90 text-[10px] text-slate-400 flex items-center justify-between">
            <span>
              {query.trim() ? `Search results for "${query}"` : 'Quick Navigation (Recent System Entities)'}
            </span>
            <span className="text-slate-500">Esc to close</span>
          </div>

          {!hasAnyResults ? (
            <div className="p-8 text-center text-slate-500 space-y-1">
              <Search className="w-6 h-6 mx-auto text-slate-600 mb-2" />
              <p className="font-semibold text-slate-400">No matching entities found</p>
              <p className="text-[11px] text-slate-500 font-sans">
                Try searching by Task ID (e.g. TASK-), VM name (e.g. VM-01), or log message keywords.
              </p>
            </div>
          ) : (
            <>
              {/* Group 1: Tasks */}
              {matchedTasks.length > 0 && (
                <div className="p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold text-sky-400 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Clock className="w-3 h-3" />
                      <span>Tasks ({matchedTasks.length})</span>
                    </span>
                    <span className="text-[9px] text-slate-500 lowercase">click to audit</span>
                  </div>

                  <div className="space-y-0.5">
                    {matchedTasks.map(t => {
                      const isCompleted = t.status === 'COMPLETED';
                      const isRunning = t.status === 'RUNNING';
                      return (
                        <button
                          key={t.id}
                          onClick={() => handleSelectTask(t.id)}
                          className="w-full text-left p-2 rounded-lg hover:bg-slate-800/60 transition-colors flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isCompleted
                                  ? 'bg-emerald-400'
                                  : isRunning
                                  ? 'bg-sky-400 animate-pulse'
                                  : 'bg-amber-400'
                              }`}
                            />
                            <span className="font-bold text-white group-hover:text-indigo-300 transition-colors truncate">
                              {t.id}
                            </span>
                            <span className="text-[10px] text-slate-400 truncate">
                              {t.taskType}
                            </span>
                            {t.assignedVmId && (
                              <span className="text-[10px] text-indigo-400 bg-indigo-500/10 px-1.5 py-0.2 rounded border border-indigo-500/20">
                                {t.assignedVmId}
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                                isCompleted
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : isRunning
                                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                            >
                              {t.status}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group 2: Virtual Machines */}
              {matchedVms.length > 0 && (
                <div className="p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold text-purple-400 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Server className="w-3 h-3" />
                      <span>Virtual Machines ({matchedVms.length})</span>
                    </span>
                    <span className="text-[9px] text-slate-500 lowercase">click to inspect</span>
                  </div>

                  <div className="space-y-0.5">
                    {matchedVms.map(v => {
                      const isAvail = v.status === 'AVAILABLE';
                      const isBusy = v.status === 'BUSY' || v.status === 'RESERVED';
                      const isOver = v.status === 'OVERLOADED';
                      return (
                        <button
                          key={v.id}
                          onClick={() => handleSelectVm(v.id)}
                          className="w-full text-left p-2 rounded-lg hover:bg-slate-800/60 transition-colors flex items-center justify-between group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isOver
                                  ? 'bg-rose-400 animate-ping'
                                  : isBusy
                                  ? 'bg-sky-400 animate-pulse'
                                  : isAvail
                                  ? 'bg-emerald-400'
                                  : 'bg-slate-500'
                              }`}
                            />
                            <span className="font-bold text-white group-hover:text-purple-300 transition-colors">
                              {v.id}
                            </span>
                            <span className="text-[10px] text-slate-400">
                              {v.dataCenterId} · {v.cpuCores}c/{v.ramGb}GB
                            </span>
                          </div>

                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-[10px] text-slate-400">
                              Load: <strong className="text-slate-200">{v.cpuUtilization}%</strong>
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-semibold ${
                                isOver
                                  ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                                  : isBusy
                                  ? 'bg-sky-500/10 text-sky-400 border border-sky-500/20'
                                  : isAvail
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-slate-800 text-slate-400'
                              }`}
                            >
                              {v.status}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors" />
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Group 3: System & Application Logs */}
              {matchedLogs.length > 0 && (
                <div className="p-2 space-y-1">
                  <div className="px-2 py-1 text-[10px] font-semibold text-amber-400 uppercase tracking-wider flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <FileText className="w-3 h-3" />
                      <span>System Logs ({matchedLogs.length})</span>
                    </span>
                    <span className="text-[9px] text-slate-500 lowercase">click for audit logs</span>
                  </div>

                  <div className="space-y-0.5">
                    {matchedLogs.map(l => (
                      <button
                        key={l.id}
                        onClick={handleSelectLog}
                        className="w-full text-left p-2 rounded-lg hover:bg-slate-800/60 transition-colors flex items-center justify-between group gap-2"
                      >
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className={`px-1 py-0.2 rounded text-[9px] font-bold ${
                              l.level === 'ERROR'
                                ? 'bg-rose-500/20 text-rose-400'
                                : l.level === 'WARN'
                                ? 'bg-amber-500/20 text-amber-400'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {l.level}
                          </span>
                          <span className="text-[10px] text-indigo-400 truncate flex-shrink-0">
                            [{l.category}]
                          </span>
                          <span className="text-[11px] text-slate-300 group-hover:text-white transition-colors truncate font-sans">
                            {l.message}
                          </span>
                        </div>

                        <ChevronRight className="w-3.5 h-3.5 text-slate-600 group-hover:text-slate-300 transition-colors flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Footer Navigation Tip */}
          <div className="p-2.5 px-3 bg-slate-950 flex items-center justify-between text-[10px] text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>Select entity to navigate immediately</span>
            </span>
            <div className="flex items-center gap-2">
              <span className="flex items-center gap-1">
                <kbd className="px-1 py-0.2 bg-slate-900 border border-slate-800 rounded">↵</kbd> Select
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
