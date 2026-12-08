import React, { useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  Server,
  Cpu,
  Database,
  HardDrive,
  Activity,
  Layers,
  Globe,
  ShieldCheck,
  Zap,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';

export const HostsDatacenterPage: React.FC = () => {
  const { vms, setSelectedVmId } = useScheduler();

  // Group VMs by Host ID
  const hosts = useMemo(() => {
    const hostMap: Record<string, {
      id: string;
      datacenterId: string;
      rack: string;
      vms: typeof vms;
      totalCores: number;
      totalRam: number;
      totalStorage: number;
      avgCpuUtil: number;
      avgRamUtil: number;
      totalWatts: number;
    }> = {};

    vms.forEach(vm => {
      if (!hostMap[vm.hostId]) {
        hostMap[vm.hostId] = {
          id: vm.hostId,
          datacenterId: vm.dataCenterId,
          rack: `RACK-${vm.hostId.slice(-4)}`,
          vms: [],
          totalCores: 0,
          totalRam: 0,
          totalStorage: 0,
          avgCpuUtil: 0,
          avgRamUtil: 0,
          totalWatts: 0,
        };
      }
      const h = hostMap[vm.hostId];
      h.vms.push(vm);
      h.totalCores += vm.cpuCores;
      h.totalRam += vm.ramGb;
      h.totalStorage += vm.storageGb;
      h.totalWatts += vm.energyRateWatts;
    });

    Object.values(hostMap).forEach(h => {
      const count = Math.max(1, h.vms.length);
      h.avgCpuUtil = h.vms.reduce((acc, v) => acc + v.cpuUtilization, 0) / count;
      h.avgRamUtil = h.vms.reduce((acc, v) => acc + v.ramUtilization, 0) / count;
    });

    return Object.values(hostMap);
  }, [vms]);

  const datacenters = useMemo(() => {
    const dcs = Array.from(new Set(vms.map(v => v.dataCenterId)));
    return dcs.map(dc => {
      const dcVms = vms.filter(v => v.dataCenterId === dc);
      const dcCores = dcVms.reduce((acc, v) => acc + v.cpuCores, 0);
      const dcRam = dcVms.reduce((acc, v) => acc + v.ramGb, 0);
      const avail = dcVms.filter(v => v.status === 'AVAILABLE').length;
      return {
        id: dc,
        vmCount: dcVms.length,
        cores: dcCores,
        ram: dcRam,
        available: avail,
      };
    });
  }, [vms]);

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight font-mono flex items-center gap-2.5">
            <Server className="w-5 h-5 text-indigo-400" />
            Physical Hosts & Datacenter Infrastructure
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            Underlying compute racks, hypervisors, and availability zones powering the VM cluster
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono">
          <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300">
            Active Hosts: <span className="font-bold text-white">{hosts.length}</span>
          </div>
          <div className="px-3 py-1.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
            Datacenter Zones: <span className="font-bold">{datacenters.length}</span>
          </div>
        </div>
      </div>

      {/* Datacenter Regions Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {datacenters.map(dc => (
          <div key={dc.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2 font-mono">
                <Globe className="w-4 h-4 text-sky-400" />
                <span className="font-semibold text-slate-200 text-sm">{dc.id}</span>
              </div>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                HEALTHY
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs font-mono pt-2 border-t border-slate-800/60">
              <div>
                <div className="text-[10px] text-slate-500">VMS</div>
                <div className="font-bold text-slate-200">{dc.available}/{dc.vmCount}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">CORES</div>
                <div className="font-bold text-slate-200">{dc.cores}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500">RAM</div>
                <div className="font-bold text-slate-200">{dc.ram} GB</div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Physical / Virtual Hosts Grid */}
      <div className="space-y-4">
        <h2 className="text-xs font-semibold text-slate-300 uppercase tracking-wider font-mono flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-400" />
          Hardware Hosts & Hypervisor Racks ({hosts.length})
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {hosts.map(host => (
            <div key={host.id} className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4">
              {/* Host Title */}
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-white font-mono">{host.id}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                      {host.datacenterId}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono mt-0.5">
                    Rack ID: {host.rack} • PDU Power: {host.totalWatts}W Allocated
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded border border-emerald-500/20">
                  <CheckCircle2 className="w-3.5 h-3.5" /> ONLINE
                </span>
              </div>

              {/* Host Capacities & Utilization */}
              <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-800/80">
                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Cpu className="w-3 h-3 text-sky-400" /> Host CPU Utilization:
                    </span>
                    <span className="text-slate-200 font-semibold">{host.avgCpuUtil.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${host.avgCpuUtil > 80 ? 'bg-rose-500' : 'bg-sky-500'}`}
                      style={{ width: `${Math.min(100, Math.max(5, host.avgCpuUtil))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">{host.totalCores} Physical Compute Cores</div>
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between text-xs font-mono">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Database className="w-3 h-3 text-purple-400" /> Host RAM Commitment:
                    </span>
                    <span className="text-slate-200 font-semibold">{host.avgRamUtil.toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-purple-500"
                      style={{ width: `${Math.min(100, Math.max(5, host.avgRamUtil))}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">{host.totalRam} GB Total Memory</div>
                </div>
              </div>

              {/* Mapped VMs on this Host */}
              <div className="pt-2 border-t border-slate-800/60">
                <div className="text-[11px] font-mono text-slate-400 mb-2 flex items-center justify-between">
                  <span>Provisioned VMs on Host ({host.vms.length}):</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {host.vms.map(vm => (
                    <button
                      key={vm.id}
                      onClick={() => setSelectedVmId(vm.id)}
                      className="p-2 bg-slate-950/60 border border-slate-800/80 hover:border-indigo-500/40 rounded-lg text-left text-xs font-mono transition-colors group flex items-center justify-between"
                    >
                      <div className="truncate">
                        <div className="font-semibold text-slate-200 truncate group-hover:text-indigo-300">
                          {vm.name}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {vm.cpuCores}c • {vm.ramGb}GB • {vm.cpuUtilization.toFixed(0)}%
                        </div>
                      </div>
                      <span className={`w-2 h-2 rounded-full shrink-0 ml-1.5 ${
                        vm.status === 'AVAILABLE' ? 'bg-emerald-400' :
                        vm.status === 'BUSY' ? 'bg-sky-400' :
                        vm.status === 'OVERLOADED' ? 'bg-rose-400' : 'bg-amber-400'
                      }`} />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
