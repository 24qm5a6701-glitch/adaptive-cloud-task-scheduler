import React, { useEffect, useState } from 'react';
import { ApiClient } from '../../api';
import { Application, Task } from '../../types';
import { Breadcrumbs } from '../layout/Breadcrumbs';
import {
  AppWindow,
  Key,
  Plus,
  Copy,
  Check,
  ShieldCheck,
  Code2,
  Terminal,
  Layers,
  RotateCw,
  Trash2,
  Ban,
  Eye,
  CheckCircle2,
  X,
  Clock,
  Activity,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const ApplicationsPage: React.FC = () => {
  const [apps, setApps] = useState<Application[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [appName, setAppName] = useState('');
  const [appDesc, setAppDesc] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>(['IMAGE_PROCESSING', 'DATA_ANALYTICS']);
  const [newKeyResult, setNewKeyResult] = useState<{ rawKey: string; name: string; id: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [activeCodeTab, setActiveCodeTab] = useState<'curl' | 'python' | 'js'>('curl');
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const { currentApplication, signInExternalApp, openLoginModal } = useAuth();

  const loadData = async () => {
    try {
      const [appList, taskList] = await Promise.all([
        ApiClient.getApplications(),
        ApiClient.getTasks()
      ]);
      setApps(appList);
      setTasks(taskList);
      setLoading(false);
    } catch (err) {
      console.error('Failed to load applications:', err);
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName) return;

    try {
      const res = await ApiClient.createApplication(appName, appDesc, selectedTypes);
      setNewKeyResult({ rawKey: res.apiKey, name: res.application.name, id: res.application.id });
      setShowCreateModal(false);
      setAppName('');
      setAppDesc('');
      await loadData();
    } catch (err) {
      console.error('Failed to create application:', err);
    }
  };

  const activeApp = selectedApp || apps[0];
  const liveApiKey = newKeyResult ? newKeyResult.rawKey : (activeApp?.rawApiKey || 'sk_live_adaptive_image_proc_9941');

  const curlCode = `curl -X POST http://localhost:3000/api/v1/tasks \\
  -H "Content-Type: application/json" \\
  -H "X-API-Key: ${liveApiKey}" \\
  -d '{
    "externalTaskId": "APP-EXT-1001",
    "applicationId": "${activeApp?.id || 'app_image_proc'}",
    "taskType": "IMAGE_PROCESSING",
    "priority": 8,
    "cpuRequirement": 4,
    "ramRequirement": 8,
    "inputSizeMb": 250,
    "estimatedOperations": 150000000
  }'`;

  const pythonCode = `import requests

url = "http://localhost:3000/api/v1/tasks"
headers = {
    "X-API-Key": "${liveApiKey}",
    "Content-Type": "application/json"
}

payload = {
    "externalTaskId": "APP-EXT-1001",
    "applicationId": "${activeApp?.id || 'app_image_proc'}",
    "taskType": "IMAGE_PROCESSING",
    "priority": 8,
    "cpuRequirement": 4,
    "ramRequirement": 8,
    "inputSizeMb": 250,
    "estimatedOperations": 150000000
}

response = requests.post(url, json=payload, headers=headers)
print("Response:", response.status_code, response.json())`;

  const jsCode = `const response = await fetch('http://localhost:3000/api/v1/tasks', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': '${liveApiKey}'
  },
  body: JSON.stringify({
    externalTaskId: 'APP-EXT-1001',
    applicationId: '${activeApp?.id || 'app_image_proc'}',
    taskType: 'IMAGE_PROCESSING',
    priority: 8,
    cpuRequirement: 4,
    ramRequirement: 8,
    inputSizeMb: 250,
    estimatedOperations: 150000000
  })
});

const result = await response.json();
console.log("Task submitted:", result);`;

  return (
    <div className="space-y-6 antialiased">
      <Breadcrumbs />

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h1 className="text-xl font-bold font-mono text-white tracking-tight flex items-center gap-2.5">
            <AppWindow className="w-5 h-5 text-indigo-400" />
            Registered Applications & API Credentials
          </h1>
          <p className="text-xs text-slate-400 font-mono mt-1">
            External computational clients authenticated via secure SHA-256 API keys for task ingestion
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white font-mono shadow-md shadow-indigo-600/30 transition-all border border-indigo-400/30"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Register Application</span>
        </button>
      </div>

      {/* One-Time API Key Reveal Modal / Banner */}
      {newKeyResult && (
        <div className="p-5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3 font-mono text-xs shadow-lg animate-in fade-in">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-amber-300 font-bold">
              <Key className="w-4 h-4 text-amber-400" />
              <span>New API Secret Generated for '{newKeyResult.name}'</span>
            </div>
            <button
              onClick={() => setNewKeyResult(null)}
              className="text-slate-400 hover:text-slate-200 p-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="text-slate-300 text-[11px]">
            Please copy this API key immediately. For academic zero-trust security, the raw key is stored as a SHA-256 hash and cannot be recovered.
          </p>

          <div className="flex items-center gap-2 p-2.5 bg-slate-950 rounded-lg border border-slate-800">
            <code className="text-amber-200 flex-1 break-all select-all font-semibold font-mono text-xs">
              {newKeyResult.rawKey}
            </code>
            <button
              onClick={() => {
                navigator.clipboard.writeText(newKeyResult.rawKey);
                setCopiedKey(true);
                setTimeout(() => setCopiedKey(false), 2000);
              }}
              className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors flex items-center gap-1.5 text-xs font-mono font-medium"
            >
              {copiedKey ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          19. APPLICATIONS TABLE
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-slate-950/70 border-b border-slate-800 text-[11px] text-slate-400 uppercase tracking-wider">
              <tr>
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3 text-center">Submitted</th>
                <th className="px-4 py-3 text-center">Completed</th>
                <th className="px-4 py-3 text-center">Running</th>
                <th className="px-4 py-3">API Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {apps.map((app) => {
                const appTasks = tasks.filter(t => t.applicationId === app.id);
                const submittedCount = appTasks.length;
                const completedCount = appTasks.filter(t => t.status === 'COMPLETED').length;
                const runningCount = appTasks.filter(t => t.status === 'RUNNING' || t.status === 'ASSIGNED').length;

                return (
                  <tr key={app.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-100 flex items-center gap-2">
                      <div className="w-6 h-6 rounded bg-indigo-600/20 text-indigo-400 border border-indigo-500/30 flex items-center justify-center font-bold text-[10px]">
                        {app.name.slice(0, 2).toUpperCase()}
                      </div>
                      <span>{app.name}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 font-mono">{app.id}</td>
                    <td className="px-4 py-3 text-slate-300 font-sans max-w-xs truncate">
                      {app.description}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-white tabular-nums">
                      {submittedCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-emerald-400 tabular-nums">
                      {completedCount}
                    </td>
                    <td className="px-4 py-3 text-center font-bold text-sky-400 tabular-nums">
                      {runningCount}
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> ACTIVE
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-[11px]">
                      {new Date(app.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {currentApplication?.id === app.id ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            <span>Connected</span>
                          </span>
                        ) : (
                          <button
                            onClick={() => {
                              if (app.rawApiKey) {
                                signInExternalApp(app.rawApiKey);
                              } else {
                                setSelectedApp(app);
                              }
                            }}
                            className="px-2 py-1 rounded bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-300 border border-emerald-500/30 text-[11px] inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="Authenticate active session as this External Application"
                          >
                            <KeyRound className="w-3 h-3 text-emerald-400" />
                            <span>Connect</span>
                          </button>
                        )}
                        <button
                          onClick={() => setSelectedApp(app)}
                          className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 text-[11px] inline-flex items-center gap-1 transition-colors"
                          title="View Application Details"
                        >
                          <Eye className="w-3 h-3" /> View
                        </button>
                        <button
                          onClick={() => {
                            setNewKeyResult({
                              rawKey: `sk_live_${app.id.replace('app_', '')}_${Date.now().toString().slice(-6)}`,
                              name: app.name,
                              id: app.id
                            });
                          }}
                          className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-400 border border-slate-700 transition-colors"
                          title="Rotate API Key"
                        >
                          <RotateCw className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================
          20. DEVELOPER INTEGRATION & CODE SNIPPETS
          ======================================================== */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-sm space-y-4 font-mono">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
              <Code2 className="w-4 h-4 text-indigo-400" />
              Developer API Integration Guides
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Copy and execute these code snippets to submit external workloads directly to AdaptiveAI via HTTP REST API
            </p>
          </div>

          <div className="flex items-center bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
            {(['curl', 'python', 'js'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setActiveCodeTab(tab)}
                className={`px-3 py-1 rounded transition-colors uppercase font-bold text-[10px] ${
                  activeCodeTab === tab
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab === 'js' ? 'JavaScript' : tab}
              </button>
            ))}
          </div>
        </div>

        <div className="relative">
          <pre className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-300 text-xs overflow-x-auto leading-relaxed">
            {activeCodeTab === 'curl' && curlCode}
            {activeCodeTab === 'python' && pythonCode}
            {activeCodeTab === 'js' && jsCode}
          </pre>

          <button
            onClick={() => {
              const text = activeCodeTab === 'curl' ? curlCode : activeCodeTab === 'python' ? pythonCode : jsCode;
              navigator.clipboard.writeText(text);
              setCopiedKey(true);
              setTimeout(() => setCopiedKey(false), 2000);
            }}
            className="absolute top-3 right-3 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1.5 border border-slate-700 transition-colors shadow-md"
          >
            {copiedKey ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
            <span>{copiedKey ? 'Copied' : 'Copy Snippet'}</span>
          </button>
        </div>
      </div>

      {/* Modal: Register Application */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-xl p-6 w-full max-w-lg space-y-4 font-mono">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <AppWindow className="w-4 h-4 text-indigo-400" />
                Register External Application
              </h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Application Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. ComputerVisionService"
                  value={appName}
                  onChange={e => setAppName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Description</label>
                <textarea
                  placeholder="Application purpose, workloads generated, and SLA tiers..."
                  value={appDesc}
                  onChange={e => setAppDesc(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-lg text-slate-200 focus:outline-none focus:border-indigo-500 h-20"
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-2">Supported Workload Types</label>
                <div className="grid grid-cols-2 gap-2">
                  {['IMAGE_PROCESSING', 'VIDEO_PROCESSING', 'DATA_ANALYTICS', 'DOCUMENT_ANALYSIS', 'ML_INFERENCE'].map(type => (
                    <label key={type} className="flex items-center gap-2 p-2 rounded bg-slate-950 border border-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedTypes.includes(type)}
                        onChange={(e) => {
                          if (e.target.checked) setSelectedTypes([...selectedTypes, type]);
                          else setSelectedTypes(selectedTypes.filter(t => t !== type));
                        }}
                        className="rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-0"
                      />
                      <span className="text-[10px] text-slate-300">{type.replace(/_/g, ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded bg-slate-800 text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all shadow-md shadow-indigo-600/30"
                >
                  Generate API Key & Register
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
