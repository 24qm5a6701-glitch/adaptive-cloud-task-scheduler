import React, { useState, useEffect } from 'react';
import { ApiClient } from '../../api';
import { HealthReportConfig, GeneratedReportItem, ReportFormat, ReportFrequency } from '../../types';
import {
  FileSpreadsheet,
  Mail,
  Download,
  Clock,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Send,
  Eye,
  Trash2,
  Plus,
  RefreshCw,
  Sparkles,
  ShieldCheck,
  FileCode,
  FileText,
  Save,
  Check,
  Zap,
  Info,
  Layers,
  Cpu,
  X
} from 'lucide-react';

export const HealthReportsPage: React.FC = () => {
  const [config, setConfig] = useState<HealthReportConfig | null>(null);
  const [archive, setArchive] = useState<GeneratedReportItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Form states
  const [enabled, setEnabled] = useState<boolean>(true);
  const [frequency, setFrequency] = useState<ReportFrequency>('DAILY');
  const [cronExpression, setCronExpression] = useState<string>('0 8 * * *');
  const [preferredTime, setPreferredTime] = useState<string>('08:00');
  const [preferredDay, setPreferredDay] = useState<'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY'>('MONDAY');
  
  // Email states
  const [emailEnabled, setEmailEnabled] = useState<boolean>(true);
  const [recipients, setRecipients] = useState<string[]>(['24qm5a6701@gmail.com']);
  const [newRecipientInput, setNewRecipientInput] = useState<string>('');
  const [subjectPrefix, setSubjectPrefix] = useState<string>('[AdaptiveAI Cloud] Automated Health & SLA Audit');
  const [sendCriticalAlerts, setSendCriticalAlerts] = useState<boolean>(true);

  // Download & Format states
  const [downloadEnabled, setDownloadEnabled] = useState<boolean>(true);
  const [selectedFormat, setSelectedFormat] = useState<ReportFormat>('HTML');
  const [retentionDays, setRetentionDays] = useState<number>(30);

  // Section checkboxes
  const [sections, setSections] = useState({
    clusterHealth: true,
    vmUtilization: true,
    taskSlaMetrics: true,
    multiObjectivePerformance: true,
    energyAndCarbon: true,
    costAudit: true,
    systemLogsAndWarnings: true,
  });

  // Action states
  const [generatingNow, setGeneratingNow] = useState<boolean>(false);
  const [sendingEmail, setSendingEmail] = useState<boolean>(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [previewReport, setPreviewReport] = useState<GeneratedReportItem | null>(null);

  const fetchConfigAndArchive = async () => {
    try {
      setLoading(true);
      const [cfg, arch] = await Promise.all([
        ApiClient.getReportConfig(),
        ApiClient.getReportArchive(),
      ]);
      setConfig(cfg);
      setArchive(arch);

      // Populate local form states
      setEnabled(cfg.enabled);
      setFrequency(cfg.frequency);
      if (cfg.cronExpression) setCronExpression(cfg.cronExpression);
      setPreferredTime(cfg.preferredTime || '08:00');
      setPreferredDay(cfg.preferredDay || 'MONDAY');
      
      setEmailEnabled(cfg.emailDelivery.enabled);
      setRecipients(cfg.emailDelivery.recipients || ['24qm5a6701@gmail.com']);
      setSubjectPrefix(cfg.emailDelivery.subjectPrefix);
      setSendCriticalAlerts(cfg.emailDelivery.sendCriticalAlertsImmediately);

      setDownloadEnabled(cfg.periodicDownload.enabled);
      setSelectedFormat(cfg.periodicDownload.format);
      setRetentionDays(cfg.periodicDownload.retentionDays);

      if (cfg.sections) {
        setSections(cfg.sections);
      }
    } catch (err) {
      console.error('Failed to load report configuration:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConfigAndArchive();
  }, []);

  const handleSaveConfig = async () => {
    setSaving(true);
    setSaveSuccess(false);
    try {
      const updatedConfig: Partial<HealthReportConfig> = {
        enabled,
        frequency,
        cronExpression,
        preferredTime,
        preferredDay,
        emailDelivery: {
          enabled: emailEnabled,
          recipients,
          subjectPrefix,
          sendCriticalAlertsImmediately: sendCriticalAlerts,
        },
        periodicDownload: {
          enabled: downloadEnabled,
          format: selectedFormat,
          retentionDays,
          autoArchive: true,
        },
        sections,
      };

      const res = await ApiClient.saveReportConfig(updatedConfig);
      setConfig(res.config);
      setSaveSuccess(true);
      setActionMessage('Schedule configuration saved. Automated tasks are registered.');
      setTimeout(() => {
        setSaveSuccess(false);
        setActionMessage(null);
      }, 4000);
    } catch (err) {
      console.error('Error saving config:', err);
      setActionMessage('Failed to save configuration.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRecipient = () => {
    const trimmed = newRecipientInput.trim();
    if (trimmed && trimmed.includes('@') && !recipients.includes(trimmed)) {
      setRecipients([...recipients, trimmed]);
      setNewRecipientInput('');
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setRecipients(recipients.filter(r => r !== email));
  };

  const handleInstantGenerate = async (format: ReportFormat) => {
    setGeneratingNow(true);
    try {
      const res = await ApiClient.generateReport(format);
      setActionMessage(`Report generated in ${format} format.`);
      // Trigger download
      window.open(res.report.downloadUrl, '_blank');
      // Refresh archive
      const updatedArchive = await ApiClient.getReportArchive();
      setArchive(updatedArchive);
    } catch (err) {
      console.error('Failed to generate report:', err);
      setActionMessage('Failed to generate report.');
    } finally {
      setGeneratingNow(false);
    }
  };

  const handleSendTestEmail = async () => {
    if (recipients.length === 0) {
      setActionMessage('Please specify at least one recipient email address.');
      return;
    }
    setSendingEmail(true);
    try {
      const res = await ApiClient.sendTestEmailReport(recipients, selectedFormat);
      setActionMessage(res.message);
      const updatedArchive = await ApiClient.getReportArchive();
      setArchive(updatedArchive);
    } catch (err) {
      console.error('Failed to dispatch test email:', err);
      setActionMessage('Failed to send test email.');
    } finally {
      setSendingEmail(false);
    }
  };

  if (loading && !config) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-400 font-mono text-xs">
        <RefreshCw className="w-5 h-5 animate-spin mr-2 text-indigo-400" />
        <span>Loading report configuration and audit archive...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8 font-mono text-slate-200">
      {/* 1. Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-bold tracking-tight text-white flex items-center gap-2 font-sans">
              <FileSpreadsheet className="w-6 h-6 text-sky-400" />
              <span>Automated System Health Reports</span>
            </h1>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${enabled ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' : 'bg-slate-800 text-slate-400 border-slate-700'}`}>
              {enabled ? 'SCHEDULER ACTIVE' : 'SCHEDULER PAUSED'}
            </span>
          </div>
          <p className="text-xs text-slate-400 font-sans mt-1">
            Configure automated system health audits, VM telemetry matrices, SLA performance, and energy reports for recurring email dispatch or periodic downloads.
          </p>
        </div>

        {/* Global Save & Actions */}
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => handleInstantGenerate(selectedFormat)}
            disabled={generatingNow}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title="Download an immediate report file"
          >
            <Download className="w-3.5 h-3.5 text-sky-400" />
            <span>{generatingNow ? 'Generating...' : 'Download Now'}</span>
          </button>

          <button
            onClick={handleSendTestEmail}
            disabled={sendingEmail}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-colors"
            title="Compile and dispatch test email report to configured recipients"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{sendingEmail ? 'Dispatching...' : 'Send Test Email'}</span>
          </button>

          <button
            onClick={handleSaveConfig}
            disabled={saving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md shadow-emerald-600/25 transition-all"
          >
            {saveSuccess ? (
              <>
                <Check className="w-3.5 h-3.5 text-white" />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Saving...' : 'Save Schedule'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {actionMessage && (
        <div className="p-3 px-4 rounded-xl bg-indigo-950/80 border border-indigo-500/40 text-xs text-indigo-200 flex items-center justify-between animate-in fade-in">
          <div className="flex items-center gap-2">
            <Info className="w-4 h-4 text-indigo-400 flex-shrink-0" />
            <span>{actionMessage}</span>
          </div>
          <button onClick={() => setActionMessage(null)} className="text-slate-400 hover:text-white">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Schedule Info Ribbon */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center text-sky-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Next Automated Execution</div>
            <div className="text-xs font-bold text-white mt-0.5">
              {config?.nextRunAt ? new Date(config.nextRunAt).toLocaleString() : 'Not scheduled'}
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Active Email Recipients</div>
            <div className="text-xs font-bold text-white mt-0.5">
              {recipients.length} Recipient{recipients.length === 1 ? '' : 's'} Configured
            </div>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-semibold">Audited Subsystems</div>
            <div className="text-xs font-bold text-white mt-0.5">
              {Object.values(sections).filter(Boolean).length} of 7 Domains Active
            </div>
          </div>
        </div>
      </div>

      {/* Main Configuration Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Scheduling Cadence */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-400" />
              <h2 className="text-sm font-bold text-white">1. Schedule Frequency & Cadence</h2>
            </div>
            {/* Enable switch */}
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={enabled}
                onChange={e => setEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              <span className="ml-2 text-xs font-semibold text-slate-300">
                {enabled ? 'Active' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="text-slate-300 font-semibold block mb-2">Automated Frequency</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(['HOURLY', 'DAILY', 'WEEKLY', 'CUSTOM_CRON'] as ReportFrequency[]).map(freq => (
                  <button
                    key={freq}
                    type="button"
                    onClick={() => setFrequency(freq)}
                    className={`py-2 px-3 rounded-lg border text-center font-bold transition-all ${
                      frequency === freq
                        ? 'bg-sky-500/10 border-sky-500 text-sky-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {freq === 'CUSTOM_CRON' ? 'Cron' : freq.charAt(0) + freq.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Cadence Specific Settings */}
            {frequency === 'DAILY' && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <label className="text-slate-400">Execution Time (UTC)</label>
                <input
                  type="time"
                  value={preferredTime}
                  onChange={e => setPreferredTime(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
                <p className="text-[10px] text-slate-500">
                  Daily reports compile full 24-hour cluster metrics, task throughput, and energy totals.
                </p>
              </div>
            )}

            {frequency === 'WEEKLY' && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-slate-400 block mb-1">Execution Day</label>
                    <select
                      value={preferredDay}
                      onChange={e => setPreferredDay(e.target.value as any)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="MONDAY">Monday</option>
                      <option value="TUESDAY">Tuesday</option>
                      <option value="WEDNESDAY">Wednesday</option>
                      <option value="THURSDAY">Thursday</option>
                      <option value="FRIDAY">Friday</option>
                      <option value="SATURDAY">Saturday</option>
                      <option value="SUNDAY">Sunday</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-400 block mb-1">Time (UTC)</label>
                    <input
                      type="time"
                      value={preferredTime}
                      onChange={e => setPreferredTime(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {frequency === 'CUSTOM_CRON' && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex justify-between">
                  <label className="text-slate-400">Cron Expression (5-part)</label>
                  <span className="text-[10px] text-sky-400">Standard UNIX cron</span>
                </div>
                <input
                  type="text"
                  value={cronExpression}
                  onChange={e => setCronExpression(e.target.value)}
                  placeholder="0 8 * * *"
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-white font-mono focus:outline-none focus:border-indigo-500"
                />
                <p className="text-[10px] text-slate-500">
                  Example: <code>*/30 * * * *</code> (every 30 mins), <code>0 8 * * 1-5</code> (weekdays at 8 AM).
                </p>
              </div>
            )}

            {frequency === 'HOURLY' && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-slate-400 text-[11px]">
                Runs automatically at the top of every hour (<code>:00</code>) to audit high-frequency workload bursts.
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Email Notification Settings */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-purple-400" />
              <h2 className="text-sm font-bold text-white">2. Email Delivery Channel</h2>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={emailEnabled}
                onChange={e => setEmailEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-purple-500"></div>
              <span className="ml-2 text-xs font-semibold text-slate-300">
                {emailEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="space-y-4 text-xs">
            {/* Recipient list */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1.5">Recipient Email Addresses</label>
              
              <div className="flex flex-wrap gap-1.5 mb-2">
                {recipients.map(email => (
                  <span
                    key={email}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-purple-500/10 border border-purple-500/30 text-purple-300 text-[11px]"
                  >
                    <span>{email}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveRecipient(email)}
                      className="hover:text-rose-400 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex gap-2">
                <input
                  type="email"
                  value={newRecipientInput}
                  onChange={e => setNewRecipientInput(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddRecipient();
                    }
                  }}
                  placeholder="Add recipient (e.g. devops@company.com)..."
                  className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-white placeholder-slate-600 focus:outline-none focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={handleAddRecipient}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {/* Email Subject Line */}
            <div>
              <label className="text-slate-300 font-semibold block mb-1">Subject Header Template</label>
              <input
                type="text"
                value={subjectPrefix}
                onChange={e => setSubjectPrefix(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-white font-mono text-xs focus:outline-none focus:border-purple-500"
              />
            </div>

            {/* Emergency Alerting */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div className="space-y-0.5 pr-2">
                <div className="text-slate-300 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Immediate Anomaly Alerting</span>
                </div>
                <div className="text-[10px] text-slate-500">
                  Send immediate alert email if &gt; 3 VMs overload or SLA compliance drops below 95%.
                </div>
              </div>
              <input
                type="checkbox"
                checked={sendCriticalAlerts}
                onChange={e => setSendCriticalAlerts(e.target.checked)}
                className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Periodic Download & Export Format */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-400" />
              <h2 className="text-sm font-bold text-white">3. Download Format & Retention</h2>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={downloadEnabled}
                onChange={e => setDownloadEnabled(e.target.checked)}
                className="sr-only peer"
              />
              <div className="w-9 h-5 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-500"></div>
              <span className="ml-2 text-xs font-semibold text-slate-300">
                {downloadEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </label>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="text-slate-300 font-semibold block mb-2">Default Export Format</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {[
                  { id: 'HTML', label: 'HTML / PDF', icon: FileSpreadsheet, desc: 'Executive printable' },
                  { id: 'JSON', label: 'JSON Telemetry', icon: FileCode, desc: 'Raw API export' },
                  { id: 'CSV', label: 'CSV Metrics', icon: FileSpreadsheet, desc: 'Excel / BI sheets' },
                  { id: 'MARKDOWN', label: 'Markdown', icon: FileText, desc: 'Slack / Docs' },
                ].map(fmt => {
                  const Icon = fmt.icon;
                  const isSelected = selectedFormat === fmt.id;
                  return (
                    <button
                      key={fmt.id}
                      type="button"
                      onClick={() => setSelectedFormat(fmt.id as ReportFormat)}
                      className={`p-2.5 rounded-lg border text-left flex flex-col justify-between transition-all ${
                        isSelected
                          ? 'bg-emerald-500/10 border-emerald-500 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1 text-emerald-400" />
                      <span className="font-bold text-xs">{fmt.label}</span>
                      <span className="text-[9px] text-slate-500">{fmt.desc}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Retention Period */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
              <div>
                <div className="text-slate-300 font-semibold">Report Retention Window</div>
                <div className="text-[10px] text-slate-500">Automated deletion threshold for historical archives.</div>
              </div>
              <select
                value={retentionDays}
                onChange={e => setRetentionDays(Number(e.target.value))}
                className="bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-white text-xs focus:outline-none"
              >
                <option value={7}>7 Days</option>
                <option value={30}>30 Days</option>
                <option value={90}>90 Days</option>
                <option value={365}>1 Year</option>
              </select>
            </div>
          </div>
        </div>

        {/* Card 4: Report Content Inclusions */}
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-amber-400" />
              <h2 className="text-sm font-bold text-white">4. Subsystems & Metric Inclusions</h2>
            </div>
            <span className="text-[10px] text-slate-400">Select domains to audit</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              { key: 'clusterHealth', label: 'Cluster Status & Daemon Health' },
              { key: 'vmUtilization', label: 'Heterogeneous VM Load Matrix' },
              { key: 'taskSlaMetrics', label: 'Task SLA, Makespan & Queues' },
              { key: 'multiObjectivePerformance', label: 'Dynamic Multi-Objective Weights' },
              { key: 'energyAndCarbon', label: 'CloudSim Energy & Carbon Joules' },
              { key: 'costAudit', label: 'Hourly Monetary Burn Rates' },
              { key: 'systemLogsAndWarnings', label: 'Critical Log Audit & Warnings' },
            ].map(item => (
              <label
                key={item.key}
                className="flex items-center gap-2.5 p-2 rounded-lg bg-slate-950 border border-slate-800/80 cursor-pointer hover:border-slate-700 transition-colors"
              >
                <input
                  type="checkbox"
                  checked={(sections as any)[item.key]}
                  onChange={e => setSections({ ...sections, [item.key]: e.target.checked })}
                  className="w-3.5 h-3.5 accent-indigo-500 rounded"
                />
                <span className="text-slate-300 text-[11px] font-sans">{item.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* 5. Historical Generated Reports Archive Table */}
      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Download className="w-4 h-4 text-sky-400" />
              <span>Generated Health Reports Archive</span>
            </h2>
            <p className="text-xs text-slate-400 font-sans mt-0.5">
              Browse and download recent scheduled audit reports, email dispatch artifacts, and on-demand telemetry logs.
            </p>
          </div>

          <button
            onClick={fetchConfigAndArchive}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs border border-slate-700"
          >
            <RefreshCw className="w-3 h-3 text-sky-400" />
            <span>Refresh Archive</span>
          </button>
        </div>

        {archive.length === 0 ? (
          <div className="p-8 text-center text-slate-500 font-sans text-xs">
            No historical reports generated yet. Click "Download Now" or "Send Test Email" to generate the first audit report.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400 text-[10px] uppercase">
                  <th className="py-2.5 px-3">Report Title & Summary</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3">Trigger</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3">Generated At</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {archive.map(rep => (
                  <tr key={rep.id} className="hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-bold text-white truncate max-w-md">{rep.title}</div>
                      <div className="text-[10px] text-slate-400 truncate max-w-md font-sans">
                        {rep.summarySnippet}
                      </div>
                      {rep.recipients && rep.recipients.length > 0 && (
                        <div className="text-[9px] text-indigo-400 mt-0.5">
                          Sent to: {rep.recipients.join(', ')}
                        </div>
                      )}
                    </td>

                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 border border-slate-700 text-slate-200">
                        {rep.format}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {rep.triggeredBy}
                      </span>
                    </td>

                    <td className="py-3 px-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        rep.deliveryStatus === 'SENT'
                          ? 'bg-purple-500/10 text-purple-300 border border-purple-500/20'
                          : rep.deliveryStatus === 'DOWNLOADED'
                          ? 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/20'
                          : 'bg-slate-800 text-slate-400'
                      }`}>
                        {rep.deliveryStatus}
                      </span>
                    </td>

                    <td className="py-3 px-3 text-slate-400 text-[10px]">
                      {new Date(rep.generatedAt).toLocaleString()}
                    </td>

                    <td className="py-3 px-3 text-right">
                      <a
                        href={rep.downloadUrl}
                        download
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600/20 hover:bg-sky-600/30 text-sky-300 border border-sky-500/30 text-xs font-semibold transition-colors"
                      >
                        <Download className="w-3 h-3" />
                        <span>Download</span>
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
