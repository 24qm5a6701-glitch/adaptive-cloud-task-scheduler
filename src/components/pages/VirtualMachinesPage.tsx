import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { ApiClient } from '../../api';
import { VirtualMachine, VmStatus } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Server,
  Cpu,
  Database,
  Zap,
  DollarSign,
  Activity,
  Search,
  Filter,
  Layers,
  LayoutGrid,
  List,
  Eye,
  CheckCircle2,
  AlertTriangle,
  RotateCw
} from 'lucide-react';

export const VirtualMachinesPage: React.FC = () => {
  const { vms, tasks, setSelectedVmId, refreshAll } = useScheduler();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [hostFilter, setHostFilter] = useState('ALL');
  const [viewMode, setViewMode] = useState<'TABLE' | 'GRID'>('TABLE');

  const filteredVms = useMemo(() => {
    return vms.filter(vm => {
      const matchSearch =
        vm.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        vm.hostId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchStatus = statusFilter === 'ALL' || vm.status === statusFilter;
      const matchType = typeFilter === 'ALL' || vm.vmType === typeFilter;
      const matchHost = hostFilter === 'ALL' || vm.hostId === hostFilter;

      return matchSearch && matchStatus && matchType && matchHost;
    });
  }, [vms, searchTerm, statusFilter, typeFilter, hostFilter]);

  const hostsList = Array.from(new Set(vms.map(v => v.hostId)));
  const typesList = Array.from(new Set(vms.map(v => v.vmType)));

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'AVAILABLE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> AVAILABLE
          </span>
        );
      case 'BUSY':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse" /> BUSY
          </span>
        );
      case 'RESERVED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" /> RESERVED
          </span>
        );
      case 'OVERLOADED':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-400" /> OVERLOADED
          </span>
        );
      case 'MAINTENANCE':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-yellow-500/10 text-yellow-300 border border-yellow-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-yellow-400" /> MAINTENANCE
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-mono font-medium bg-slate-800 text-slate-400 border border-slate-700">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-500" /> OFFLINE
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Server className="w-5 h-5 text-indigo-400" />
            Virtual Machine Cluster Inventory
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Heterogeneous virtualized compute instances simulated in CloudSim Plus environment
          </p>
        </div>

        {/* Status Counters & View Toggle */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-xs font-mono">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-slate-400">Available:</span>
              <span className="text-emerald-400 font-bold">{vms.filter(v => v.status === 'AVAILABLE').length}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-sky-400" />
              <span className="text-slate-400">Busy:</span>
              <span className="text-sky-400 font-bold">{vms.filter(v => v.status === 'BUSY' || v.status === 'RESERVED').length}</span>
            </div>
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-900 border border-slate-800">
              <span className="w-2 h-2 rounded-full bg-rose-400" />
              <span className="text-slate-400">Overload:</span>
              <span className="text-rose-400 font-bold">{vms.filter(v => v.status === 'OVERLOADED').length}</span>
            </div>
          </div>

          <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-slate-400">
            <button
              onClick={() => setViewMode('TABLE')}
              className={`p-1.5 rounded ${viewMode === 'TABLE' ? 'bg-slate-800 text-white' : 'hover:text-slate-200'}`}
              title="Dense Table View"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('GRID')}
              className={`p-1.5 rounded ${viewMode === 'GRID' ? 'bg-slate-800 text-white' : 'hover:text-slate-200'}`}
              title="Card Grid View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 p-3.5 rounded-xl border border-slate-800">
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search VM ID, instance name, or host..."
              className="w-full pl-9 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-200 focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="BUSY">Busy</option>
            <option value="RESERVED">Reserved</option>
            <option value="OVERLOADED">Overloaded</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="OFFLINE">Offline</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Instance Classes</option>
            {typesList.map(t => (
              <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
            ))}
          </select>

          <select
            value={hostFilter}
            onChange={(e) => setHostFilter(e.target.value)}
            className="px-3 py-1.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300 focus:outline-none focus:border-indigo-500"
          >
            <option value="ALL">All Physical Hosts</option>
            {hostsList.map(h => (
              <option key={h} value={h}>{h}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Table View */}
      {viewMode === 'TABLE' ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs font-mono">
              <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">VM ID / Name</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Host / DC</th>
                  <th className="px-4 py-3">Specs (Cores/RAM)</th>
                  <th className="px-4 py-3">MIPS</th>
                  <th className="px-4 py-3">CPU Util</th>
                  <th className="px-4 py-3">RAM Util</th>
                  <th className="px-4 py-3">Queue</th>
                  <th className="px-4 py-3">Hourly Cost</th>
                  <th className="px-4 py-3">Power</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredVms.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="px-4 py-12 text-center text-slate-500 font-mono">
                      No virtual machines matching current filters found.
                    </td>
                  </tr>
                ) : (
                  filteredVms.map((vm) => (
                    <tr
                      key={vm.id}
                      onClick={() => setSelectedVmId(vm.id)}
                      className="hover:bg-slate-800/40 transition-colors cursor-pointer group"
                    >
                      <td className="px-4 py-3 font-medium text-slate-200">
                        <div className="font-bold group-hover:text-indigo-300">{vm.id}</div>
                        <div className="text-[10px] text-slate-500 font-sans">{vm.name}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <span className="text-[11px]">{vm.vmType.replace(/_/g, ' ')}</span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        <div>{vm.hostId}</div>
                        <div className="text-[10px] text-indigo-400">{vm.dataCenterId}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        <span className="font-semibold text-white">{vm.cpuCores}c</span> · {vm.ramGb}GB
                      </td>
                      <td className="px-4 py-3 text-sky-400 font-medium">{vm.mips}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${vm.cpuUtilization > 85 ? 'bg-rose-500' : 'bg-sky-500'}`}
                              style={{ width: `${Math.min(100, Math.max(5, vm.cpuUtilization))}%` }}
                            />
                          </div>
                          <span className={`text-[11px] ${vm.cpuUtilization > 85 ? 'text-rose-400 font-bold' : 'text-slate-300'}`}>
                            {vm.cpuUtilization.toFixed(0)}%
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-12 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-purple-500"
                              style={{ width: `${Math.min(100, Math.max(5, vm.ramUtilization))}%` }}
                            />
                          </div>
                          <span className="text-[11px] text-slate-300">{vm.ramUtilization.toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`font-semibold ${vm.queueLength > 0 ? 'text-amber-300' : 'text-slate-500'}`}>
                          {vm.queueLength}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-emerald-400 font-medium">
                        ${(vm.costPerSecond * 3600).toFixed(3)}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {vm.energyRateWatts}W
                      </td>
                      <td className="px-4 py-3">{getStatusBadge(vm.status)}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVmId(vm.id);
                          }}
                          className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-xs transition-colors inline-flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" /> Inspect
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 font-mono">
          {filteredVms.map((vm) => (
            <div
              key={vm.id}
              onClick={() => setSelectedVmId(vm.id)}
              className="p-5 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 transition-all shadow-md cursor-pointer group space-y-3"
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-bold text-white text-sm group-hover:text-indigo-300">{vm.id}</div>
                  <div className="text-[10px] text-slate-400 font-sans">{vm.name}</div>
                  <div className="text-[10px] text-indigo-400 font-semibold">{vm.vmType.replace(/_/g, ' ')}</div>
                </div>
                {getStatusBadge(vm.status)}
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px] p-2.5 rounded-lg bg-slate-950/70 border border-slate-800">
                <div className="text-slate-400">
                  CPU: <span className="text-white font-bold">{vm.cpuCores} Cores</span>
                </div>
                <div className="text-slate-400">
                  RAM: <span className="text-white font-bold">{vm.ramGb} GB</span>
                </div>
                <div className="text-slate-400">
                  MIPS: <span className="text-sky-300 font-bold">{vm.mips}</span>
                </div>
                <div className="text-slate-400">
                  Cost: <span className="text-emerald-400 font-bold">${(vm.costPerSecond * 3600).toFixed(2)}/hr</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-400">Load: {vm.cpuUtilization.toFixed(0)}%</span>
                  <span className="text-slate-500">Q:{vm.queueLength}</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${vm.cpuUtilization > 85 ? 'bg-rose-500' : 'bg-sky-500'}`}
                    style={{ width: `${Math.min(100, Math.max(5, vm.cpuUtilization))}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
