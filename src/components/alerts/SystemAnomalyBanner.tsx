import React, { useState, useMemo } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import {
  AlertTriangle,
  Gauge,
  Zap,
  SlidersHorizontal,
  RefreshCw,
  X,
  CheckCircle2,
  ArrowRight,
  TrendingUp,
  Cpu,
  ShieldAlert
} from 'lucide-react';

interface SystemAnomalyBannerProps {
  onRebalanceTriggered?: () => void;
}

export const SystemAnomalyBanner: React.FC<SystemAnomalyBannerProps> = ({ onRebalanceTriggered }) => {
  const { vms, decisions, triggerSchedulerCycle } = useScheduler();

  // Configurable thresholds
  const [latencyThresholdMs, setLatencyThresholdMs] = useState<number>(0.8);
  const [imbalanceThresholdPercent, setImbalanceThresholdPercent] = useState<number>(45);
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [dismissed, setDismissed] = useState<boolean>(false);
  const [simulatedSpike, setSimulatedSpike] = useState<boolean>(false);
  const [isRebalancing, setIsRebalancing] = useState<boolean>(false);

  // Compute live latency metrics
  const latestLatency = useMemo(() => {
    if (simulatedSpike) return 1.84;
    if (decisions.length > 0 && decisions[0].decisionTimeMs) {
      return Number(decisions[0].decisionTimeMs.toFixed(2));
    }
    return 0.24;
  }, [decisions, simulatedSpike]);

  // Compute live resource imbalance metrics
  const { cpuSpread, overloadedCount, maxVm, minVm } = useMemo(() => {
    if (!vms || vms.length === 0) {
      return { cpuSpread: 0, overloadedCount: 0, maxVm: null, minVm: null };
    }

    if (simulatedSpike) {
      return {
        cpuSpread: 68.5,
        overloadedCount: 2,
        maxVm: vms[0] || null,
        minVm: vms[vms.length - 1] || null,
      };
    }

    const cpuUtils = vms.map(v => v.cpuUtilization);
    const maxVal = Math.max(...cpuUtils);
    const minVal = Math.min(...cpuUtils);
    const spread = Number((maxVal - minVal).toFixed(1));
    const overloads = vms.filter(v => v.status === 'OVERLOADED' || v.cpuUtilization >= 85).length;
    const maxNode = vms.find(v => v.cpuUtilization === maxVal) || null;
    const minNode = vms.find(v => v.cpuUtilization === minVal) || null;

    return {
      cpuSpread: spread,
      overloadedCount: overloads,
      maxVm: maxNode,
      minVm: minNode,
    };
  }, [vms, simulatedSpike]);

  // Evaluate triggering conditions
  const isLatencyAlert = latestLatency > latencyThresholdMs;
  const isImbalanceAlert = cpuSpread > imbalanceThresholdPercent || overloadedCount > 0;
  const hasActiveAlert = (isLatencyAlert || isImbalanceAlert) && !dismissed;

  const handleRebalance = async () => {
    setIsRebalancing(true);
    try {
      await triggerSchedulerCycle();
      if (onRebalanceTriggered) onRebalanceTriggered();
      if (simulatedSpike) setSimulatedSpike(false);
    } finally {
      setTimeout(() => {
        setIsRebalancing(false);
        setDismissed(false);
      }, 800);
    }
  };

  return (
    <div className="space-y-2">
      {/* Alert Banner / Overlay */}
      {hasActiveAlert ? (
        <div className="relative overflow-hidden rounded-xl border border-amber-500/40 bg-gradient-to-r from-amber-950/60 via-slate-900 to-rose-950/40 p-4 shadow-lg backdrop-blur-md transition-all">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            {/* Alert Diagnostic Information */}
            <div className="flex items-start gap-3.5">
              <div className="mt-0.5 p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex-shrink-0">
                <AlertTriangle className="w-5 h-5 animate-pulse" />
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-white tracking-tight flex items-center gap-1.5 font-mono">
                    <span>Active System Anomaly Detected</span>
                  </h4>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                    HIGH PRIORITY
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-mono">
                  {isLatencyAlert && (
                    <span className="flex items-center gap-1">
                      <Gauge className="w-3.5 h-3.5 text-rose-400" />
                      <span>Latency:</span>
                      <strong className="text-rose-400 tabular-nums">{latestLatency}ms</strong>
                      <span className="text-slate-500">(Threshold: &gt;{latencyThresholdMs}ms)</span>
                    </span>
                  )}

                  {isLatencyAlert && isImbalanceAlert && (
                    <span aria-hidden="true" className="text-slate-600">·</span>
                  )}

                  {isImbalanceAlert && (
                    <span className="flex items-center gap-1">
                      <Cpu className="w-3.5 h-3.5 text-amber-400" />
                      <span>Load Skew:</span>
                      <strong className="text-amber-400 tabular-nums">{cpuSpread}%</strong>
                      <span className="text-slate-500">
                        (Max {maxVm ? `${maxVm.id} (${maxVm.cpuUtilization}%)` : ''} vs Min {minVm ? `${minVm.id} (${minVm.cpuUtilization}%)` : ''})
                      </span>
                      {overloadedCount > 0 && (
                        <span className="text-rose-400 font-semibold">
                          [{overloadedCount} Overloaded Node{overloadedCount > 1 ? 's' : ''}]
                        </span>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Resolution Controls */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
              <button
                onClick={handleRebalance}
                disabled={isRebalancing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20 transition-all font-mono disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRebalancing ? 'animate-spin' : ''}`} />
                <span>{isRebalancing ? 'Rebalancing Cluster...' : 'Auto-Rebalance Now'}</span>
              </button>

              <button
                onClick={() => setShowConfig(!showConfig)}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-colors font-mono"
                title="Configure anomaly detection thresholds"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
                <span>Thresholds</span>
              </button>

              <button
                onClick={() => setDismissed(true)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                title="Dismiss alert"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Quiet Status Indicator when nominal + Test trigger button */
        <div className="flex items-center justify-between px-4 py-2 rounded-lg bg-slate-900/60 border border-slate-800 text-xs text-slate-400 font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span className="text-slate-300">Telemetry Health Monitor:</span>
            <span className="text-emerald-400 font-medium">Nominal</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Latency: <strong className="text-slate-200">{latestLatency}ms</strong> (Limit: {latencyThresholdMs}ms)</span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>Skew: <strong className="text-slate-200">{cpuSpread}%</strong> (Limit: {imbalanceThresholdPercent}%)</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setSimulatedSpike(!simulatedSpike);
                setDismissed(false);
              }}
              className="text-[11px] text-amber-400 hover:text-amber-300 font-mono underline decoration-amber-500/40 underline-offset-2 transition-colors"
            >
              {simulatedSpike ? 'Clear Stress Test' : 'Run Synthetic Load Test'}
            </button>
            <span aria-hidden="true" className="text-slate-700">|</span>
            <button
              onClick={() => setShowConfig(!showConfig)}
              className="text-[11px] text-indigo-400 hover:text-indigo-300 font-mono transition-colors"
            >
              Configure
            </button>
          </div>
        </div>
      )}

      {/* Threshold Configuration Drawer */}
      {showConfig && (
        <div className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-3 font-mono text-xs shadow-md">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="font-semibold text-white flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-400" />
              <span>Anomaly Detection Threshold Configuration</span>
            </span>
            <button
              onClick={() => setShowConfig(false)}
              className="text-slate-400 hover:text-white"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-slate-300">
                <span>System Latency Alarm Threshold:</span>
                <span className="text-indigo-300 font-bold tabular-nums">{latencyThresholdMs} ms</span>
              </div>
              <input
                type="range"
                min="0.2"
                max="3.0"
                step="0.1"
                value={latencyThresholdMs}
                onChange={e => {
                  setLatencyThresholdMs(Number(e.target.value));
                  setDismissed(false);
                }}
                className="w-full accent-indigo-500 bg-slate-800"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>0.2 ms (Strict)</span>
                <span>1.5 ms (Standard)</span>
                <span>3.0 ms (Relaxed)</span>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-slate-300">
                <span>Resource Imbalance (CPU Skew) Threshold:</span>
                <span className="text-indigo-300 font-bold tabular-nums">{imbalanceThresholdPercent}%</span>
              </div>
              <input
                type="range"
                min="20"
                max="80"
                step="5"
                value={imbalanceThresholdPercent}
                onChange={e => {
                  setImbalanceThresholdPercent(Number(e.target.value));
                  setDismissed(false);
                }}
                className="w-full accent-indigo-500 bg-slate-800"
              />
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>20% (Aggressive Rebalance)</span>
                <span>45% (Standard)</span>
                <span>80% (Permissive)</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
