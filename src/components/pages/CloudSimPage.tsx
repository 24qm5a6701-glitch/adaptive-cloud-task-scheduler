import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import { VirtualMachine, VmType } from '../../types';
import computeRackImg from '../../assets/images/server_compute_rack_1791106520663.jpg';
import memoryNodeImg from '../../assets/images/server_memory_node_1791106535075.jpg';
import storageChassisImg from '../../assets/images/server_storage_chassis_1791106549240.jpg';
import datacenterAisleImg from '../../assets/images/server_cluster_datacenter_1791106563208.jpg';
import {
  Cpu,
  Server,
  Layers,
  Zap,
  Activity,
  CheckCircle2,
  DollarSign,
  Play,
  Sparkles,
  Info,
  Maximize2,
  X,
  Gauge,
  Thermometer,
  ShieldCheck,
  Radio,
  Clock,
  Filter,
  ArrowRight,
  HardDrive
} from 'lucide-react';

// Helper to resolve server hardware visual picture and specs
const getServerHardwareProfile = (vm: VirtualMachine) => {
  switch (vm.vmType) {
    case 'COMPUTE_OPTIMIZED':
      return {
        image: computeRackImg,
        chassis: '1U Ultra-Dense Compute Blade',
        formFactor: '1U Rackmount',
        processor: `${vm.cpuCores}x Intel Xeon Platinum 8480+ @ 3.8 GHz`,
        cooling: 'High-Velocity Dual Counter-Rotating Fans',
        powerModel: 'Linear Dynamic Contention (120W - 280W)',
        badgeColor: 'border-sky-500/40 text-sky-400 bg-sky-950/40',
      };
    case 'MEMORY_OPTIMIZED':
      return {
        image: memoryNodeImg,
        chassis: '2U Enterprise High-Memory Node',
        formFactor: '2U Rackmount',
        processor: `${vm.cpuCores}x AMD EPYC 9654 96-Core Processor`,
        cooling: 'Liquid-Assisted Heat Pipe Chamber',
        powerModel: 'Memory Contention Linear Scale (160W - 340W)',
        badgeColor: 'border-purple-500/40 text-purple-400 bg-purple-950/40',
      };
    case 'STORAGE_OPTIMIZED':
      return {
        image: storageChassisImg,
        chassis: '4U NVMe High-IOPS Storage Array',
        formFactor: '4U Hot-Swap Chassis',
        processor: `${vm.cpuCores}x Intel Xeon Gold 6430`,
        cooling: 'Redundant N+1 Hot-Pluggable Blowers',
        powerModel: 'IO Dynamic Burst Model (200W - 420W)',
        badgeColor: 'border-amber-500/40 text-amber-400 bg-amber-950/40',
      };
    case 'GENERAL_PURPOSE':
    default:
      return {
        image: computeRackImg,
        chassis: '2U Balanced Enterprise Server',
        formFactor: '2U Rackmount',
        processor: `${vm.cpuCores}x AMD EPYC 7763 64-Core`,
        cooling: 'Active Multi-Zone Airflow Duct',
        powerModel: 'Standard Linear Workload Model (140W - 300W)',
        badgeColor: 'border-emerald-500/40 text-emerald-400 bg-emerald-950/40',
      };
  }
};

export const CloudSimPage: React.FC = () => {
  const { vms, setSelectedTaskId, setActiveTab } = useScheduler();

  // Filters & State
  const [selectedDc, setSelectedDc] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [inspectingVm, setInspectingVm] = useState<VirtualMachine | null>(null);

  // Cloudlet Simulation Probe State
  const [selectedVmId, setSelectedVmId] = useState<string>(() => vms[0]?.id || 'VM-01');
  const [testCloudletLength, setTestCloudletLength] = useState<number>(180);
  const [testPes, setTestPes] = useState<number>(4);
  const [simResult, setSimResult] = useState<any>(null);
  const [simulating, setSimulating] = useState<boolean>(false);

  // Selected VM details
  const activeVm = useMemo(() => {
    return vms.find(v => v.id === selectedVmId) || vms[0];
  }, [vms, selectedVmId]);

  const activeHardware = useMemo(() => {
    return activeVm ? getServerHardwareProfile(activeVm) : null;
  }, [activeVm]);

  // Filtered VM list for Gallery
  const filteredVms = useMemo(() => {
    return vms.filter(v => {
      const matchDc = selectedDc === 'ALL' || v.dataCenterId === selectedDc;
      const matchType = selectedType === 'ALL' || v.vmType === selectedType;
      const matchSearch =
        !searchQuery ||
        v.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        v.hostId.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDc && matchType && matchSearch;
    });
  }, [vms, selectedDc, selectedType, searchQuery]);

  // Datacenter groupings
  const datacenters = useMemo(() => {
    return Array.from(new Set(vms.map(v => v.dataCenterId)));
  }, [vms]);

  const handleRunTestSimulation = () => {
    if (!activeVm) return;
    setSimulating(true);

    setTimeout(() => {
      // Discrete-event CloudSim model computation
      const effectivePes = Math.min(testPes, activeVm.cpuCores);
      const effectiveMips = activeVm.mips * effectivePes;
      const executionTime = Number((testCloudletLength * 1000 / Math.max(1000, effectiveMips)).toFixed(3));
      const queueLatency = Number((activeVm.queueLength * 0.85).toFixed(3));
      const totalTime = Number((executionTime + queueLatency).toFixed(3));

      // Power Datacenter Model
      const dynPower = activeVm.energyRateWatts - activeVm.idleEnergyRateWatts;
      const contentionFactor = effectivePes / activeVm.cpuCores;
      const activeWatts = activeVm.idleEnergyRateWatts + dynPower * contentionFactor;
      const energyJoules = Number((activeWatts * executionTime).toFixed(2));
      const costUsd = Number((executionTime * activeVm.costPerSecond).toFixed(5));

      // Carbon footprint calculation (PUE = 1.25, 385g CO2/kWh global grid avg)
      const carbonGrams = Number(((energyJoules / 3600000) * 1.25 * 385).toFixed(4));

      setSimResult({
        vmId: activeVm.id,
        vmName: activeVm.name,
        dcId: activeVm.dataCenterId,
        hostId: activeVm.hostId,
        cloudletLength: testCloudletLength,
        allocatedPes: effectivePes,
        effectiveMips,
        executionTime,
        queueLatency,
        totalTime,
        activeWatts: Math.round(activeWatts),
        energyJoules,
        costUsd,
        carbonGrams,
        timestamp: new Date().toLocaleTimeString(),
      });
      setSimulating(false);
    }, 350);
  };

  return (
    <div className="space-y-6 font-mono text-slate-900 dark:text-slate-200">
      <Breadcrumbs />

      {/* 1. Cinematic Datacenter Infrastructure Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-slate-800 bg-slate-900 shadow-xl">
        <div className="absolute inset-0">
          <img
            src={datacenterAisleImg}
            alt="Cloud Computing Datacenter Aisle"
            className="w-full h-full object-cover object-center opacity-25 filter brightness-75 contrast-125"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-transparent" />
        </div>

        <div className="relative p-6 md:p-8 space-y-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">
              <Cpu className="w-3.5 h-3.5" />
              <span>CloudSim Plus v8.0.0</span>
            </span>
            <span className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
              <Radio className="w-3.5 h-3.5 animate-pulse" />
              <span>15 Heterogeneous Server Nodes</span>
            </span>
            <span className="px-2.5 py-1 rounded bg-slate-800 text-slate-300 border border-slate-700">
              3 Datacenters (US-East, EU-Central, AP-East)
            </span>
          </div>

          <h1 className="text-2xl md:text-3xl font-bold tracking-tight text-white font-sans">
            Cloud Simulator & Physical Server Infrastructure
          </h1>

          <p className="text-xs md:text-sm text-slate-300 leading-relaxed font-sans">
            High-fidelity discrete-event simulation environment representing the physical server hardware, multi-core processing elements, power models, and host topologies that execute incoming cloud workloads.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase">Total Hosts</span>
              <div className="text-lg font-bold text-white">8 Chassis</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase">Simulated Cores</span>
              <div className="text-lg font-bold text-sky-400">144 PEs</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase">Allocated RAM</span>
              <div className="text-lg font-bold text-purple-400">480 GB ECC</div>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/80 border border-slate-800">
              <span className="text-[10px] text-slate-400 uppercase">Power Model</span>
              <div className="text-lg font-bold text-emerald-400">Linear Active</div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Interactive Cloudlet Simulation Probe */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Play className="w-4 h-4 text-emerald-400" />
              <span>Interactive Cloudlet Simulation Probe</span>
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Transmit simulated computational instructions to a target server node and measure real-time wall-clock execution, energy dissipation, and cost.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-400">Selected Node:</span>
            <span className="px-2.5 py-1 rounded bg-indigo-950 border border-indigo-500/40 text-indigo-300 font-bold text-xs">
              {activeVm?.id} ({activeVm?.name})
            </span>
          </div>
        </div>

        {/* Selected Server Hardware Preview & Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          {/* Server Picture Thumbnail */}
          <div className="lg:col-span-4 relative rounded-xl overflow-hidden border border-slate-800 group aspect-video lg:aspect-auto h-48 bg-slate-950">
            {activeHardware && (
              <img
                src={activeHardware.image}
                alt={activeHardware.chassis}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
            <div className="absolute top-2 right-2 flex items-center gap-1.5 px-2 py-0.5 rounded bg-slate-900/90 border border-slate-800 text-[10px] text-slate-300">
              <span className={`w-2 h-2 rounded-full ${activeVm?.status === 'AVAILABLE' ? 'bg-emerald-400' : 'bg-sky-400 animate-pulse'}`} />
              <span>{activeVm?.status}</span>
            </div>
            <div className="absolute bottom-2 left-2 right-2 text-xs">
              <div className="font-bold text-white truncate">{activeVm?.id} - {activeHardware?.chassis}</div>
              <div className="text-[10px] text-slate-400 flex items-center justify-between">
                <span>{activeVm?.dataCenterId} · {activeVm?.hostId}</span>
                <span className="text-emerald-400 font-semibold">{activeVm?.mips} MIPS</span>
              </div>
            </div>
          </div>

          {/* Configuration Parameters */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              {/* Target Node Selector */}
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Target Server Node</label>
                <select
                  value={selectedVmId}
                  onChange={e => {
                    setSelectedVmId(e.target.value);
                    setSimResult(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500 text-xs"
                >
                  {vms.map(v => (
                    <option key={v.id} value={v.id}>
                      {v.id} - {v.name} ({v.cpuCores}c / {v.ramGb}GB / {v.mips} MIPS)
                    </option>
                  ))}
                </select>
              </div>

              {/* Cloudlet Length */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-slate-300 font-medium">Cloudlet Length</label>
                  <span className="text-sky-400 font-bold">{testCloudletLength} MI</span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={600}
                  step={10}
                  value={testCloudletLength}
                  onChange={e => setTestCloudletLength(Number(e.target.value))}
                  className="w-full accent-sky-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Million Instructions (MI)</span>
              </div>

              {/* Processing Elements */}
              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <label className="text-slate-300 font-medium">Allocated Cores (PEs)</label>
                  <span className="text-purple-400 font-bold">{testPes} / {activeVm?.cpuCores} Cores</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={activeVm?.cpuCores || 8}
                  step={1}
                  value={testPes}
                  onChange={e => setTestPes(Number(e.target.value))}
                  className="w-full accent-purple-500 cursor-pointer"
                />
                <span className="text-[10px] text-slate-500">Parallel processing elements</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs text-slate-400 flex items-center gap-3">
                <span>Power: <strong className="text-white">{activeVm?.idleEnergyRateWatts}W idle</strong> / <strong className="text-emerald-400">{activeVm?.energyRateWatts}W peak</strong></span>
                <span className="text-slate-600">·</span>
                <span>Rate: <strong className="text-amber-400">${activeVm?.costPerSecond}/s</strong></span>
              </div>

              <button
                onClick={handleRunTestSimulation}
                disabled={simulating}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-500 hover:to-indigo-500 text-white shadow-md shadow-sky-600/25 transition-all disabled:opacity-50"
              >
                <Sparkles className={`w-4 h-4 ${simulating ? 'animate-spin' : ''}`} />
                <span>{simulating ? 'Simulating Cloudlet...' : 'Execute Simulation on Host'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Real-time Telemetry Probe Results */}
        {simResult && (
          <div className="p-5 rounded-xl bg-slate-950 border border-sky-500/40 text-xs space-y-4 animate-in fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sky-300 font-bold border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Simulation Complete: {simResult.vmId} ({simResult.vmName})</span>
              </div>
              <div className="flex items-center gap-4 text-slate-400 text-[11px] font-normal">
                <span>Effective Capacity: <strong className="text-white">{simResult.effectiveMips} MIPS</strong></span>
                <span>Timestamp: <strong className="text-slate-300">{simResult.timestamp}</strong></span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Execution Time</div>
                <div className="text-lg font-bold text-white mt-1">{simResult.executionTime} s</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Cloudlet run duration</div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Queue Delay</div>
                <div className="text-lg font-bold text-amber-400 mt-1">{simResult.queueLatency} s</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Contention latency</div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Total Makespan</div>
                <div className="text-lg font-bold text-sky-400 mt-1">{simResult.totalTime} s</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Execution + waiting</div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Energy Dissipation</div>
                <div className="text-lg font-bold text-emerald-400 mt-1">{simResult.energyJoules} J</div>
                <div className="text-[10px] text-slate-500 mt-0.5">Draw: {simResult.activeWatts} W</div>
              </div>

              <div className="p-3 rounded-lg bg-slate-900 border border-slate-800">
                <div className="text-[10px] text-slate-400 uppercase">Operational Cost</div>
                <div className="text-lg font-bold text-amber-300 mt-1">${simResult.costUsd}</div>
                <div className="text-[10px] text-slate-500 mt-0.5">{simResult.carbonGrams}g CO2e</div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 3. Physical Server Hardware Gallery with Pictures */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Server className="w-5 h-5 text-purple-400" />
              <span>Physical Server Hardware Nodes & Virtual Machine Gallery</span>
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Inspect physical server chassis pictures, hardware configurations, live CPU/RAM utilization, and power specs for all 15 nodes.
            </p>
          </div>

          {/* Search & Region Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Datacenter Filter */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
              <span className="px-2 text-slate-500 flex items-center gap-1">
                <Filter className="w-3 h-3" />
                <span>Zone:</span>
              </span>
              <button
                onClick={() => setSelectedDc('ALL')}
                className={`px-2 py-0.5 rounded ${selectedDc === 'ALL' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                All
              </button>
              {datacenters.map(dc => (
                <button
                  key={dc}
                  onClick={() => setSelectedDc(dc)}
                  className={`px-2 py-0.5 rounded ${selectedDc === dc ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
                >
                  {dc}
                </button>
              ))}
            </div>

            {/* Type Filter */}
            <div className="flex items-center bg-slate-900 border border-slate-800 rounded-lg p-1 text-xs">
              <button
                onClick={() => setSelectedType('ALL')}
                className={`px-2 py-0.5 rounded ${selectedType === 'ALL' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                All Profiles
              </button>
              <button
                onClick={() => setSelectedType('COMPUTE_OPTIMIZED')}
                className={`px-2 py-0.5 rounded ${selectedType === 'COMPUTE_OPTIMIZED' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Compute
              </button>
              <button
                onClick={() => setSelectedType('MEMORY_OPTIMIZED')}
                className={`px-2 py-0.5 rounded ${selectedType === 'MEMORY_OPTIMIZED' ? 'bg-purple-600 text-white' : 'text-slate-400 hover:text-white'}`}
              >
                Memory
              </button>
            </div>
          </div>
        </div>

        {/* Server Cards Grid with Pictures */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredVms.map(vm => {
            const hw = getServerHardwareProfile(vm);
            const isAvail = vm.status === 'AVAILABLE';
            const isBusy = vm.status === 'BUSY' || vm.status === 'RESERVED';
            const isOver = vm.status === 'OVERLOADED';
            const isSelected = vm.id === selectedVmId;

            return (
              <div
                key={vm.id}
                className={`rounded-xl border bg-slate-900 overflow-hidden flex flex-col transition-all duration-200 hover:border-slate-700 shadow-sm ${
                  isSelected ? 'border-sky-500/80 ring-2 ring-sky-500/20' : 'border-slate-800'
                }`}
              >
                {/* Server Picture with Hardware Badges */}
                <div className="relative h-44 bg-slate-950 overflow-hidden group">
                  <img
                    src={hw.image}
                    alt={hw.chassis}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/30 to-transparent" />

                  {/* Status Indicator Chip */}
                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-950/85 backdrop-blur-md border border-slate-700/80 text-[11px] font-semibold">
                    <span
                      className={`w-2 h-2 rounded-full ${
                        isOver
                          ? 'bg-rose-400 animate-ping'
                          : isBusy
                          ? 'bg-sky-400 animate-pulse'
                          : isAvail
                          ? 'bg-emerald-400'
                          : 'bg-slate-500'
                      }`}
                    />
                    <span
                      className={
                        isOver
                          ? 'text-rose-400'
                          : isBusy
                          ? 'text-sky-300'
                          : isAvail
                          ? 'text-emerald-300'
                          : 'text-slate-400'
                      }
                    >
                      {vm.status}
                    </span>
                  </div>

                  {/* Datacenter Zone & Form Factor */}
                  <div className="absolute top-2.5 left-2.5 flex flex-col gap-1">
                    <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[10px] text-indigo-300 font-semibold backdrop-blur-sm">
                      {vm.dataCenterId}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-slate-950/80 border border-slate-800 text-[9px] text-slate-400 backdrop-blur-sm">
                      Rack: {vm.hostId}
                    </span>
                  </div>

                  {/* Server Identifier & Chassis Label */}
                  <div className="absolute bottom-2.5 left-2.5 right-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white tracking-wide">{vm.id}</span>
                        <span className="text-xs text-slate-300 truncate">({vm.name})</span>
                      </div>
                      <button
                        onClick={() => setInspectingVm(vm)}
                        className="p-1 rounded bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                        title="Zoom server photo and examine chassis specifications"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className={`inline-block mt-0.5 px-1.5 py-0.2 rounded text-[10px] border ${hw.badgeColor}`}>
                      {hw.chassis}
                    </span>
                  </div>
                </div>

                {/* Hardware Telemetry & Utilization */}
                <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between text-xs">
                  {/* CPU & RAM Utilization Gauges */}
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-400">CPU Load ({vm.cpuCores} Cores):</span>
                        <span className="text-white font-semibold">{vm.cpuUtilization}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-500 ${
                            vm.cpuUtilization > 85
                              ? 'bg-rose-500'
                              : vm.cpuUtilization > 60
                              ? 'bg-amber-400'
                              : 'bg-sky-400'
                          }`}
                          style={{ width: `${Math.min(100, vm.cpuUtilization)}%` }}
                        />
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-slate-400">RAM Load ({vm.ramGb} GB):</span>
                        <span className="text-white font-semibold">{vm.ramUtilization}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-purple-400 transition-all duration-500"
                          style={{ width: `${Math.min(100, vm.ramUtilization)}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hardware Spec Chips */}
                  <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400 bg-slate-950/60 p-2.5 rounded-lg border border-slate-800/80">
                    <div>
                      <span className="text-slate-500 block">Compute Speed:</span>
                      <span className="text-slate-200 font-semibold">{vm.mips} MIPS</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Bandwidth:</span>
                      <span className="text-slate-200 font-semibold">{vm.bandwidthMbps} Mbps</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Power Rating:</span>
                      <span className="text-emerald-400 font-semibold">{vm.energyRateWatts}W peak</span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Cost Metric:</span>
                      <span className="text-amber-300 font-semibold">${vm.costPerSecond}/s</span>
                    </div>
                  </div>

                  {/* Active Task or Queue Status */}
                  {vm.currentTaskId ? (
                    <div className="p-2 rounded bg-sky-950/30 border border-sky-500/30 flex items-center justify-between text-[11px]">
                      <span className="text-slate-300">Active Task:</span>
                      <button
                        onClick={() => setSelectedTaskId(vm.currentTaskId!)}
                        className="text-sky-400 hover:underline font-bold"
                      >
                        {vm.currentTaskId}
                      </button>
                    </div>
                  ) : (
                    <div className="text-[10px] text-slate-500 flex items-center justify-between">
                      <span>Queue Length: {vm.queueLength} tasks</span>
                      <span className="text-emerald-400">Ready for allocation</span>
                    </div>
                  )}

                  {/* Card Actions */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-800">
                    <button
                      onClick={() => {
                        setSelectedVmId(vm.id);
                        window.scrollTo({ top: 380, behavior: 'smooth' });
                      }}
                      className={`flex-1 py-1.5 px-3 rounded text-center text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                      }`}
                    >
                      {isSelected ? 'Loaded in Simulator' : 'Load in Simulator'}
                    </button>

                    <button
                      onClick={() => setInspectingVm(vm)}
                      className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs transition-colors"
                      title="Inspect chassis details"
                    >
                      Chassis Specs
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. Physical Server Rack Cabinet Elevations */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 shadow-md space-y-4">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              <span>Datacenter Server Rack Cabinet Elevations (Physical Rack Layout)</span>
            </h3>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Physical 42U rack cabinet slots and host placement across global datacenter facilities.
            </p>
          </div>
          <span className="text-xs text-slate-400">Cooling: Cold Aisle Containment</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
          {datacenters.map(dc => {
            const dcVms = vms.filter(v => v.dataCenterId === dc);
            return (
              <div key={dc} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between text-xs border-b border-slate-800 pb-2">
                  <div className="flex items-center gap-2">
                    <Server className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-white">{dc} Facility</span>
                  </div>
                  <span className="text-[10px] text-slate-400">{dcVms.length} Nodes</span>
                </div>

                {/* Rack Elevation Units */}
                <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                  {dcVms.map((vm, idx) => {
                    const hw = getServerHardwareProfile(vm);
                    return (
                      <div
                        key={vm.id}
                        onClick={() => setSelectedVmId(vm.id)}
                        className={`p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                          vm.id === selectedVmId
                            ? 'bg-indigo-950/40 border-indigo-500/50 text-indigo-200'
                            : 'bg-slate-900/80 border-slate-800 hover:border-slate-700 text-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-slate-500 font-bold">U{idx * 2 + 1}</span>
                            <span className="font-bold text-white">{vm.id}</span>
                            <span className="text-[10px] text-slate-400 truncate">{hw.formFactor}</span>
                          </div>
                          <span className={`w-2 h-2 rounded-full ${vm.status === 'AVAILABLE' ? 'bg-emerald-400' : 'bg-sky-400'}`} />
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                          <span>{vm.cpuCores}c · {vm.ramGb}GB · {vm.mips} MIPS</span>
                          <span className="text-emerald-400">{vm.energyRateWatts}W</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Detailed Server Hardware Inspection Modal */}
      {inspectingVm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl space-y-4 p-6 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Server className="w-5 h-5 text-indigo-400" />
                <h3 className="text-base font-bold text-white font-sans">
                  Server Hardware Specification: {inspectingVm.id} ({inspectingVm.name})
                </h3>
              </div>
              <button
                onClick={() => setInspectingVm(null)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* High-res Photo */}
            <div className="relative rounded-xl overflow-hidden aspect-video border border-slate-800 bg-slate-950">
              <img
                src={getServerHardwareProfile(inspectingVm).image}
                alt={inspectingVm.name}
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-3 left-3 right-3 p-3 rounded-lg bg-slate-950/90 backdrop-blur-md border border-slate-800 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-white">{getServerHardwareProfile(inspectingVm).chassis}</div>
                  <div className="text-[11px] text-slate-400">{inspectingVm.dataCenterId} Datacenter · Host Slot {inspectingVm.hostId}</div>
                </div>
                <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  {inspectingVm.status}
                </span>
              </div>
            </div>

            {/* Hardware Specification Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">Processor Architecture</span>
                <div className="text-slate-200 font-semibold mt-0.5">{getServerHardwareProfile(inspectingVm).processor}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">Compute Capacity</span>
                <div className="text-sky-300 font-semibold mt-0.5">{inspectingVm.cpuCores} Cores @ {inspectingVm.mips} MIPS</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">ECC Memory & Bandwidth</span>
                <div className="text-purple-300 font-semibold mt-0.5">{inspectingVm.ramGb} GB RAM · {inspectingVm.bandwidthMbps} Mbps</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">Power Dissipation</span>
                <div className="text-emerald-400 font-semibold mt-0.5">{inspectingVm.idleEnergyRateWatts}W idle / {inspectingVm.energyRateWatts}W peak</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">Cooling Infrastructure</span>
                <div className="text-slate-300 font-semibold mt-0.5">{getServerHardwareProfile(inspectingVm).cooling}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-500 text-[10px] uppercase">Operational Cost Rate</span>
                <div className="text-amber-300 font-semibold mt-0.5">${inspectingVm.costPerSecond}/s ($/hr: ${(inspectingVm.costPerSecond * 3600).toFixed(2)})</div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => {
                  setSelectedVmId(inspectingVm.id);
                  setInspectingVm(null);
                  window.scrollTo({ top: 380, behavior: 'smooth' });
                }}
                className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs transition-colors"
              >
                Load {inspectingVm.id} into Simulator
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
