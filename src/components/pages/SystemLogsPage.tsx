import React, { useState } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Terminal,
  Filter,
  Search,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Info,
  XCircle
} from 'lucide-react';

export const SystemLogsPage: React.FC = () => {
  const { logs, refreshAll } = useScheduler();
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [levelFilter, setLevelFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredLogs = logs.filter(log => {
    if (categoryFilter !== 'ALL' && log.category !== categoryFilter) return false;
    if (levelFilter !== 'ALL' && log.level !== levelFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return log.message.toLowerCase().includes(q) || log.id.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6 font-mono antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-indigo-400" />
            <span>Structured System Logs & Event Timeline</span>
          </h2>
          <p className="text-xs text-slate-400">
            Real-time audit log of scheduler cycles, VM monitor heartbeats, task state machine transitions, and simulation execution events.
          </p>
        </div>

        <button
          onClick={refreshAll}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-indigo-400" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Controls */}
      <div className="p-4 rounded-xl bg-slate-900/80 border border-slate-800 flex flex-wrap items-center gap-3 text-xs">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            placeholder="Search logs by keyword..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-3 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Category:</span>
          <select
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Categories</option>
            <option value="SCHEDULER">SCHEDULER</option>
            <option value="VM_MONITOR">VM_MONITOR</option>
            <option value="TASK_QUEUE">TASK_QUEUE</option>
            <option value="DISPATCHER">DISPATCHER</option>
            <option value="SIMULATION">SIMULATION</option>
            <option value="AUTH">AUTH</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-slate-500">Level:</span>
          <select
            value={levelFilter}
            onChange={e => setLevelFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Levels</option>
            <option value="INFO">INFO</option>
            <option value="WARN">WARN</option>
            <option value="ERROR">ERROR</option>
            <option value="DEBUG">DEBUG</option>
          </select>
        </div>
      </div>

      {/* Logs Feed Container */}
      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs max-h-[650px] overflow-y-auto">
        {filteredLogs.length === 0 ? (
          <div className="text-center py-8 text-slate-600">No logs found matching criteria.</div>
        ) : (
          filteredLogs.map(log => {
            let levelBadge = 'text-sky-400 bg-sky-500/10 border-sky-500/20';
            if (log.level === 'WARN') levelBadge = 'text-amber-400 bg-amber-500/10 border-amber-500/20';
            if (log.level === 'ERROR') levelBadge = 'text-rose-400 bg-rose-500/10 border-rose-500/20';

            return (
              <div
                key={log.id}
                className="p-2.5 rounded-lg bg-slate-900/60 border border-slate-800/80 hover:border-slate-700/80 flex items-start gap-3 transition-colors text-[11px]"
              >
                <span className="text-slate-500 flex-shrink-0 select-none">
                  {new Date(log.createdAt).toLocaleTimeString()}
                </span>
                <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold border flex-shrink-0 ${levelBadge}`}>
                  {log.level}
                </span>
                <span className="text-indigo-400 font-semibold flex-shrink-0">
                  [{log.category}]
                </span>
                <span className="text-slate-300 break-words flex-1 leading-relaxed">
                  {log.message}
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
