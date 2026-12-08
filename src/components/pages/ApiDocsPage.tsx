import React, { useState } from 'react';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  FileCode,
  Send,
  CheckCircle2,
  Copy,
  Terminal,
  Layers,
  ArrowRight
} from 'lucide-react';

export const ApiDocsPage: React.FC = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState<'submitTask' | 'getTasks' | 'getVms' | 'getHealth'>('submitTask');
  const [testResponse, setTestResponse] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const endpoints = [
    {
      id: 'submitTask',
      method: 'POST',
      path: '/api/v1/tasks',
      summary: 'External Application Task Ingestion',
      auth: 'X-API-Key: sk_live_...',
      body: `{
  "externalTaskId": "APP-EXT-101",
  "applicationId": "app_image_proc",
  "taskType": "IMAGE_PROCESSING",
  "priority": 8,
  "cpuRequirement": 4,
  "ramRequirement": 8,
  "inputSizeMb": 250,
  "estimatedOperations": 150000000
}`,
    },
    {
      id: 'getTasks',
      method: 'GET',
      path: '/api/v1/tasks',
      summary: 'Retrieve Task Registry with Filter Query Parameters',
      auth: 'Optional Bearer / API Key',
      body: '',
    },
    {
      id: 'getVms',
      method: 'GET',
      path: '/api/v1/vms',
      summary: 'Virtual Machine Catalogue & Utilization Telemetry',
      auth: 'None',
      body: '',
    },
    {
      id: 'getHealth',
      method: 'GET',
      path: '/api/health',
      summary: 'Cluster & Daemon Health Check Endpoint',
      auth: 'None',
      body: '',
    },
  ];

  const activeEp = endpoints.find(e => e.id === selectedEndpoint)!;

  const handleTestCall = async () => {
    setTesting(true);
    setTestResponse(null);

    try {
      let res;
      if (activeEp.method === 'POST') {
        res = await fetch(activeEp.path, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-API-Key': 'sk_live_adaptive_image_processor_key_2026',
          },
          body: activeEp.body,
        });
      } else {
        res = await fetch(activeEp.path);
      }

      const json = await res.json();
      setTestResponse(JSON.stringify(json, null, 2));
    } catch (err: any) {
      setTestResponse(JSON.stringify({ error: err.message }, null, 2));
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="space-y-6 font-mono antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white flex items-center gap-2">
          <FileCode className="w-5 h-5 text-indigo-400" />
          <span>OpenAPI / REST API Documentation</span>
        </h2>
        <p className="text-xs text-slate-400">
          Standards-compliant REST endpoints for external application task submission and scheduler control.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left (5 cols): Endpoints list */}
        <div className="lg:col-span-5 space-y-2">
          <div className="text-xs font-semibold uppercase text-slate-400 px-1 mb-2">Available Endpoints</div>
          {endpoints.map(ep => {
            const isSelected = ep.id === selectedEndpoint;
            return (
              <button
                key={ep.id}
                onClick={() => {
                  setSelectedEndpoint(ep.id as any);
                  setTestResponse(null);
                }}
                className={`w-full text-left p-3.5 rounded-xl border transition-all space-y-1.5 ${
                  isSelected
                    ? 'bg-slate-900 border-indigo-500 shadow-md shadow-indigo-500/10'
                    : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                    ep.method === 'POST' ? 'bg-sky-500/20 text-sky-400' : 'bg-emerald-500/20 text-emerald-400'
                  }`}>
                    {ep.method}
                  </span>
                  <span className="text-[10px] text-slate-500">{ep.auth}</span>
                </div>
                <div className="text-xs font-bold text-white">{ep.path}</div>
                <div className="text-[11px] text-slate-400">{ep.summary}</div>
              </button>
            );
          })}
        </div>

        {/* Right (7 cols): Interactive Sandbox Console */}
        <div className="lg:col-span-7 p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                  activeEp.method === 'POST' ? 'bg-sky-500/20 text-sky-400' : 'bg-emerald-500/20 text-emerald-400'
                }`}>
                  {activeEp.method}
                </span>
                <span className="text-sm font-bold text-white">{activeEp.path}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">{activeEp.summary}</p>
            </div>

            <button
              onClick={handleTestCall}
              disabled={testing}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/20 transition-all disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testing ? 'Sending...' : 'Send Request'}</span>
            </button>
          </div>

          {activeEp.body && (
            <div className="space-y-1.5">
              <span className="text-[11px] text-slate-400 uppercase">JSON Request Body Payload:</span>
              <pre className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 text-xs overflow-x-auto">
                {activeEp.body}
              </pre>
            </div>
          )}

          {/* Response Inspector */}
          <div className="space-y-1.5 pt-2">
            <span className="text-[11px] text-slate-400 uppercase">Live Server Response Output:</span>
            <pre className="p-3.5 rounded-lg bg-slate-950 border border-slate-800 text-emerald-400 text-xs overflow-x-auto max-h-72">
              {testResponse || '// Click "Send Request" to test live HTTP execution'}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
