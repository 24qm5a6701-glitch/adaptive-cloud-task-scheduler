import { db } from '../database/db';
import { HealthReportConfig, GeneratedReportItem, ReportFormat } from '../../types';
import { VirtualMachine, Task, SystemLog } from '../database/types';
import crypto from 'crypto';

class ReportService {
  private config: HealthReportConfig;
  private archive: GeneratedReportItem[] = [];
  private schedulerInterval: NodeJS.Timeout | null = null;

  constructor() {
    const now = new Date();
    const nextRun = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    nextRun.setUTCHours(8, 0, 0, 0);

    this.config = {
      enabled: true,
      frequency: 'DAILY',
      preferredTime: '08:00',
      preferredDay: 'MONDAY',
      emailDelivery: {
        enabled: true,
        recipients: ['24qm5a6701@gmail.com'],
        subjectPrefix: '[AdaptiveAI Cloud] Automated System Health & SLA Audit',
        sendCriticalAlertsImmediately: true,
      },
      periodicDownload: {
        enabled: true,
        format: 'HTML',
        retentionDays: 30,
        autoArchive: true,
      },
      sections: {
        clusterHealth: true,
        vmUtilization: true,
        taskSlaMetrics: true,
        multiObjectivePerformance: true,
        energyAndCarbon: true,
        costAudit: true,
        systemLogsAndWarnings: true,
      },
      lastRunAt: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      nextRunAt: nextRun.toISOString(),
    };

    // Seed recent reports in the archive
    this.seedInitialArchive();
    this.startSchedulerDaemon();
  }

  private seedInitialArchive() {
    const now = Date.now();
    const sample1 = this.generateReportContent('HTML', 'SCHEDULE');
    const sample2 = this.generateReportContent('JSON', 'SCHEDULE');

    this.archive = [
      {
        id: 'rep-init-01',
        title: 'Daily Cluster Health & SLA Audit (08:00 UTC)',
        format: 'HTML',
        sizeBytes: Buffer.byteLength(sample1.content, 'utf8'),
        generatedAt: new Date(now - 86400000).toISOString(),
        triggeredBy: 'SCHEDULE',
        deliveryStatus: 'SENT',
        recipients: ['24qm5a6701@gmail.com'],
        summarySnippet: 'All 15 VM nodes operational. Cluster health 100%. SLA compliance 98.4%.',
        downloadUrl: '/api/v1/reports/download/rep-init-01',
        content: sample1.content,
      },
      {
        id: 'rep-init-02',
        title: 'Weekly Multi-Objective Telemetry Snapshot',
        format: 'JSON',
        sizeBytes: Buffer.byteLength(sample2.content, 'utf8'),
        generatedAt: new Date(now - 172800000).toISOString(),
        triggeredBy: 'SCHEDULE',
        deliveryStatus: 'DOWNLOADED',
        recipients: ['24qm5a6701@gmail.com'],
        summarySnippet: 'JSON state export: 15 VMs, 20 tasks, dynamic weights and CloudSim energy models.',
        downloadUrl: '/api/v1/reports/download/rep-init-02',
        content: sample2.content,
      },
    ];
  }

  public getConfig(): HealthReportConfig {
    return { ...this.config };
  }

  public updateConfig(newConfig: Partial<HealthReportConfig>): HealthReportConfig {
    this.config = {
      ...this.config,
      ...newConfig,
      emailDelivery: {
        ...this.config.emailDelivery,
        ...(newConfig.emailDelivery || {}),
      },
      periodicDownload: {
        ...this.config.periodicDownload,
        ...(newConfig.periodicDownload || {}),
      },
      sections: {
        ...this.config.sections,
        ...(newConfig.sections || {}),
      },
    };

    // Recalculate next run time if schedule changed
    this.config.nextRunAt = this.calculateNextRunTime();
    db.addLog('INFO', 'SCHEDULER', `Automated health report schedule updated. Next scheduled report: ${this.config.nextRunAt}`);
    return this.getConfig();
  }

  public calculateNextRunTime(): string {
    const now = new Date();
    const next = new Date(now);

    if (this.config.frequency === 'HOURLY') {
      next.setHours(next.getHours() + 1, 0, 0, 0);
    } else if (this.config.frequency === 'WEEKLY') {
      const dayMap: Record<string, number> = {
        SUNDAY: 0, MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5, SATURDAY: 6
      };
      const targetDay = dayMap[this.config.preferredDay] ?? 1;
      const currentDay = next.getDay();
      let diff = targetDay - currentDay;
      if (diff <= 0) diff += 7;
      next.setDate(next.getDate() + diff);
      const [hours, minutes] = (this.config.preferredTime || '08:00').split(':').map(Number);
      next.setHours(hours || 8, minutes || 0, 0, 0);
    } else {
      // DAILY
      const [hours, minutes] = (this.config.preferredTime || '08:00').split(':').map(Number);
      next.setHours(hours || 8, minutes || 0, 0, 0);
      if (next.getTime() <= now.getTime()) {
        next.setDate(next.getDate() + 1);
      }
    }

    return next.toISOString();
  }

  public getArchive(): GeneratedReportItem[] {
    return this.archive.map(item => ({
      ...item,
      // Omit huge raw content in list query for performance
      content: undefined,
    }));
  }

  public getReportById(id: string): GeneratedReportItem | undefined {
    return this.archive.find(r => r.id === id);
  }

  public generateReportContent(format: ReportFormat, triggeredBy: 'SCHEDULE' | 'MANUAL_TEST' | 'EMAIL_DISPATCH' = 'MANUAL_TEST'): { content: string; title: string; summary: string } {
    const vms: VirtualMachine[] = db.getVirtualMachines();
    const tasks: Task[] = db.getTasks();
    const logs: SystemLog[] = db.getLogs(20);
    const config = db.getConfig();
    const timestamp = new Date().toISOString();

    const totalVms = vms.length;
    const availableVms = vms.filter((v: VirtualMachine) => v.status === 'AVAILABLE').length;
    const busyVms = vms.filter((v: VirtualMachine) => v.status === 'BUSY' || v.status === 'RESERVED').length;
    const overloadedVms = vms.filter((v: VirtualMachine) => v.status === 'OVERLOADED').length;
    const avgCpu = Math.round(vms.reduce((sum: number, v: VirtualMachine) => sum + v.cpuUtilization, 0) / Math.max(1, totalVms));
    const avgRam = Math.round(vms.reduce((sum: number, v: VirtualMachine) => sum + v.ramUtilization, 0) / Math.max(1, totalVms));
    const totalWatts = vms.reduce((sum: number, v: VirtualMachine) => sum + (v.status === 'AVAILABLE' ? v.idleEnergyRateWatts : v.energyRateWatts), 0);
    const totalHourlyCost = vms.reduce((sum: number, v: VirtualMachine) => sum + (v.costPerSecond * 3600), 0);

    const completedTasks = tasks.filter((t: Task) => t.status === 'COMPLETED').length;
    const queuedTasks = tasks.filter((t: Task) => t.status === 'QUEUED').length;
    const runningTasks = tasks.filter((t: Task) => t.status === 'RUNNING').length;
    const failedTasks = tasks.filter((t: Task) => t.status === 'FAILED').length;
    const slaCompliance = completedTasks > 0 ? ((completedTasks / (completedTasks + failedTasks)) * 100).toFixed(1) : '100.0';

    const title = `AdaptiveAI Cloud System Health & SLA Report - ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    const summary = `Cluster Status: HEALTHY (${availableVms}/${totalVms} VMs Available) | Avg CPU: ${avgCpu}% | Avg RAM: ${avgRam}% | Completed Tasks: ${completedTasks} | SLA: ${slaCompliance}%`;

    if (format === 'JSON') {
      const data = {
        metadata: {
          reportId: `REP-${crypto.randomUUID().slice(0, 8)}`,
          title,
          generatedAt: timestamp,
          triggeredBy,
          version: '1.0.0',
          engine: 'AdaptiveAI Multi-Objective Cloud Scheduler & CloudSim Plus',
        },
        clusterHealth: {
          status: overloadedVms > 3 ? 'WARNING' : 'HEALTHY',
          totalVms,
          availableVms,
          busyVms,
          overloadedVms,
          avgCpuUtilization: avgCpu,
          avgRamUtilization: avgRam,
          totalPowerDrawWatts: totalWatts,
          estimatedHourlyCostUsd: Number(totalHourlyCost.toFixed(4)),
        },
        taskWorkloadMetrics: {
          totalTasks: tasks.length,
          completedTasks,
          queuedTasks,
          runningTasks,
          failedTasks,
          slaCompliancePercent: parseFloat(slaCompliance),
        },
        schedulerConfiguration: {
          weightingMode: config.weightingMode,
          queuePolicy: config.queuePolicy,
          weights: config.baseWeights,
        },
        vms: vms.map((v: VirtualMachine) => ({
          id: v.id,
          name: v.name,
          datacenter: v.dataCenterId,
          type: v.vmType,
          status: v.status,
          cpuUtilization: v.cpuUtilization,
          ramUtilization: v.ramUtilization,
          mips: v.mips,
          powerWatts: v.energyRateWatts,
        })),
        recentSystemLogs: logs.slice(0, 10).map(l => ({
          level: l.level,
          category: l.category,
          message: l.message,
          timestamp: l.createdAt,
        })),
      };
      return { content: JSON.stringify(data, null, 2), title, summary };
    }

    if (format === 'CSV') {
      const rows = [
        ['Timestamp', 'Domain', 'Metric', 'Value', 'Unit'],
        [timestamp, 'CLUSTER', 'Overall Status', overloadedVms > 3 ? 'WARNING' : 'HEALTHY', 'Status'],
        [timestamp, 'INFRASTRUCTURE', 'Total VMs', totalVms.toString(), 'Count'],
        [timestamp, 'INFRASTRUCTURE', 'Available VMs', availableVms.toString(), 'Count'],
        [timestamp, 'INFRASTRUCTURE', 'Busy VMs', busyVms.toString(), 'Count'],
        [timestamp, 'INFRASTRUCTURE', 'Overloaded VMs', overloadedVms.toString(), 'Count'],
        [timestamp, 'UTILIZATION', 'Average CPU Load', avgCpu.toString(), 'Percent'],
        [timestamp, 'UTILIZATION', 'Average RAM Load', avgRam.toString(), 'Percent'],
        [timestamp, 'ENERGY', 'Cluster Power Draw', totalWatts.toString(), 'Watts'],
        [timestamp, 'COST', 'Hourly Burn Rate', totalHourlyCost.toFixed(4), 'USD/hr'],
        [timestamp, 'TASKS', 'Completed Tasks', completedTasks.toString(), 'Count'],
        [timestamp, 'TASKS', 'Queued Tasks', queuedTasks.toString(), 'Count'],
        [timestamp, 'TASKS', 'Running Tasks', runningTasks.toString(), 'Count'],
        [timestamp, 'SLA', 'SLA Compliance Rate', slaCompliance, 'Percent'],
      ];
      vms.forEach((v: VirtualMachine) => {
        rows.push([timestamp, 'VM_NODE', `${v.id} (${v.name}) CPU`, v.cpuUtilization.toString(), 'Percent']);
        rows.push([timestamp, 'VM_NODE', `${v.id} (${v.name}) RAM`, v.ramUtilization.toString(), 'Percent']);
        rows.push([timestamp, 'VM_NODE', `${v.id} (${v.name}) Status`, v.status, 'Status']);
      });
      const csvContent = rows.map(r => r.map(c => `"${c.replace(/"/g, '""')}"`).join(',')).join('\n');
      return { content: csvContent, title, summary };
    }

    if (format === 'MARKDOWN') {
      const md = `# ${title}
**Generated At:** \`${timestamp}\`  
**Trigger:** \`${triggeredBy}\`  
**System Status:** **${overloadedVms > 3 ? '⚠️ WARNING' : '✅ HEALTHY'}**

---

## 1. Executive Summary & KPIs
| Metric | Current Value | Target / Baseline | Status |
| :--- | :--- | :--- | :--- |
| **Active VM Nodes** | ${availableVms} / ${totalVms} Available | ≥ 80% Availability | ${availableVms >= totalVms * 0.8 ? '✅ Normal' : '⚠️ Constrained'} |
| **Average CPU Utilization** | ${avgCpu}% | 40% - 75% | Normal |
| **Average RAM Utilization** | ${avgRam}% | < 85% | Normal |
| **Cluster Power Draw** | ${totalWatts} Watts | Linear Dynamic Model | Operational |
| **Hourly Burn Rate** | $${totalHourlyCost.toFixed(4)} / hr | Budgeted | On Target |
| **Completed Workload Tasks** | ${completedTasks} Tasks | Max Throughput | Active |
| **SLA Compliance Rate** | **${slaCompliance}%** | ≥ 98.0% | ${parseFloat(slaCompliance) >= 98.0 ? '✅ Compliant' : '⚠️ Sub-optimal'} |

---

## 2. Heterogeneous Virtual Machine Matrix
| VM ID | Node Name | Datacenter | Type | CPU % | RAM % | Status | Power (W) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
${vms.map((v: VirtualMachine) => `| **${v.id}** | ${v.name} | ${v.dataCenterId} | \`${v.vmType}\` | ${v.cpuUtilization}% | ${v.ramUtilization}% | \`${v.status}\` | ${v.energyRateWatts}W |`).join('\n')}

---

## 3. Scheduler Policy & Weighting
- **Current Queue Policy:** \`${config.queuePolicy}\`
- **Weighting Mode:** \`${config.weightingMode}\`
- **Dynamic Multi-Objective Weights:** Time: \`${config.baseWeights?.time}\`, Energy: \`${config.baseWeights?.energy}\`, Cost: \`${config.baseWeights?.cost}\`, Load Balance: \`${config.baseWeights?.loadBalance}\`, Deadline Urgency: \`${config.baseWeights?.deadline}\`

---

## 4. Recent System Audit Events
${logs.slice(0, 8).map(l => `- **[${l.level}]** \`[${l.category}]\` ${l.message} *(${new Date(l.createdAt).toLocaleTimeString()})*`).join('\n')}

*Automated report compiled by AdaptiveAI Cloud Task Scheduling Platform & CloudSim Plus Engine.*
`;
      return { content: md, title, summary };
    }

    // Default HTML (Printable & Email-ready)
    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0b0f19; color: #e2e8f0; margin: 0; padding: 24px; line-height: 1.5; }
    .container { max-width: 860px; margin: 0 auto; background-color: #111827; border: 1px solid #1f2937; border-radius: 12px; overflow: hidden; box-shadow: 0 10px 25px rgba(0,0,0,0.5); }
    .header { background: linear-gradient(135deg, #1e1b4b 0%, #0f172a 100%); padding: 28px; border-bottom: 1px solid #374151; }
    .header h1 { margin: 0 0 8px 0; font-size: 22px; color: #ffffff; letter-spacing: -0.5px; }
    .header p { margin: 0; font-size: 13px; color: #94a3b8; }
    .badge-healthy { display: inline-block; background-color: rgba(16, 185, 129, 0.2); color: #34d399; border: 1px solid rgba(16, 185, 129, 0.4); padding: 3px 10px; border-radius: 9999px; font-size: 11px; font-weight: bold; }
    .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; padding: 24px; background-color: #0f172a; border-bottom: 1px solid #1f2937; }
    .kpi-card { background-color: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 14px; text-align: center; }
    .kpi-title { font-size: 11px; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px; font-weight: 600; }
    .kpi-val { font-size: 20px; font-weight: bold; color: #ffffff; }
    .section { padding: 24px; border-bottom: 1px solid #1f2937; }
    .section-title { font-size: 15px; font-weight: bold; color: #f8fafc; margin-top: 0; margin-bottom: 14px; border-left: 3px solid #6366f1; padding-left: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; text-align: left; }
    th { background-color: #1e293b; color: #cbd5e1; padding: 10px 12px; border-bottom: 1px solid #334155; font-weight: 600; }
    td { padding: 9px 12px; border-bottom: 1px solid #1f2937; color: #e2e8f0; }
    tr:nth-child(even) { background-color: rgba(15, 23, 42, 0.5); }
    .status-pill { padding: 2px 8px; border-radius: 4px; font-size: 10px; font-weight: bold; }
    .status-avail { background-color: rgba(16, 185, 129, 0.15); color: #34d399; }
    .status-busy { background-color: rgba(56, 189, 248, 0.15); color: #38bdf8; }
    .footer { padding: 20px 24px; background-color: #090d16; text-align: center; font-size: 11px; color: #64748b; }
    @media print { body { background: #fff; color: #000; padding: 0; } .container { border: none; box-shadow: none; max-width: 100%; } }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
        <span class="badge-healthy">SYSTEM STATUS: ${overloadedVms > 3 ? 'ATTENTION REQUIRED' : '100% OPERATIONAL'}</span>
        <span style="font-size: 11px; color: #94a3b8; font-family: monospace;">${timestamp}</span>
      </div>
      <h1>${title}</h1>
      <p>Automated Multi-Objective Scheduling & CloudSim Plus Infrastructure Health Audit</p>
    </div>

    <div class="grid">
      <div class="kpi-card">
        <div class="kpi-title">Operational VMs</div>
        <div class="kpi-val" style="color: #38bdf8;">${availableVms} / ${totalVms}</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-title">Average CPU Load</div>
        <div class="kpi-val" style="color: #a855f7;">${avgCpu}%</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-title">Cluster Power Draw</div>
        <div class="kpi-val" style="color: #34d399;">${totalWatts} W</div>
      </div>
      <div class="kpi-card">
        <div class="kpi-title">SLA Compliance</div>
        <div class="kpi-val" style="color: #fbbf24;">${slaCompliance}%</div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">Heterogeneous Physical Server & VM Matrix</h2>
      <table>
        <thead>
          <tr>
            <th>VM Identifier</th>
            <th>Name</th>
            <th>Datacenter</th>
            <th>Cores / RAM</th>
            <th>Compute MIPS</th>
            <th>CPU %</th>
            <th>RAM %</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${vms.map((v: VirtualMachine) => `
            <tr>
              <td><strong>${v.id}</strong></td>
              <td>${v.name}</td>
              <td>${v.dataCenterId}</td>
              <td>${v.cpuCores}c / ${v.ramGb}GB</td>
              <td>${v.mips}</td>
              <td>${v.cpuUtilization}%</td>
              <td>${v.ramUtilization}%</td>
              <td><span class="status-pill ${v.status === 'AVAILABLE' ? 'status-avail' : 'status-busy'}">${v.status}</span></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2 class="section-title">Workload Queue & SLA Metrics</h2>
      <div style="display: flex; gap: 20px; margin-bottom: 12px; font-size: 13px;">
        <div>Completed Tasks: <strong style="color: #34d399;">${completedTasks}</strong></div>
        <div>Queued Tasks: <strong style="color: #fbbf24;">${queuedTasks}</strong></div>
        <div>Running Tasks: <strong style="color: #38bdf8;">${runningTasks}</strong></div>
        <div>Estimated Cluster Cost: <strong style="color: #f1f5f9;">$${totalHourlyCost.toFixed(4)}/hr</strong></div>
      </div>
    </div>

    <div class="section">
      <h2 class="section-title">Recent System Audit Log Events</h2>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Severity</th>
            <th>Category</th>
            <th>Log Message</th>
          </tr>
        </thead>
        <tbody>
          ${logs.slice(0, 6).map(l => `
            <tr>
              <td style="font-family: monospace; font-size: 11px;">${new Date(l.createdAt).toLocaleTimeString()}</td>
              <td><span style="font-weight: bold; color: ${l.level === 'ERROR' ? '#f43f5e' : l.level === 'WARN' ? '#fbbf24' : '#38bdf8'};">${l.level}</span></td>
              <td style="font-family: monospace;">${l.category}</td>
              <td>${l.message}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="footer">
      Generated automatically by AdaptiveAI Cloud Scheduler Platform. Confidential & Proprietary Infrastructure Audit.
    </div>
  </div>
</body>
</html>`;

    return { content: html, title, summary };
  }

  public generateAndSaveReport(format: ReportFormat, triggeredBy: 'SCHEDULE' | 'MANUAL_TEST' | 'EMAIL_DISPATCH' = 'MANUAL_TEST', recipients?: string[]): GeneratedReportItem {
    const { content, title, summary } = this.generateReportContent(format, triggeredBy);
    const reportId = `rep-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const sizeBytes = Buffer.byteLength(content, 'utf8');

    const item: GeneratedReportItem = {
      id: reportId,
      title,
      format,
      sizeBytes,
      generatedAt: new Date().toISOString(),
      triggeredBy,
      deliveryStatus: triggeredBy === 'EMAIL_DISPATCH' ? 'SENT' : 'DOWNLOADED',
      recipients: recipients || (this.config.emailDelivery.enabled ? this.config.emailDelivery.recipients : []),
      summarySnippet: summary,
      downloadUrl: `/api/v1/reports/download/${reportId}`,
      content,
    };

    // Add to archive (retain max 30 items)
    this.archive.unshift(item);
    if (this.archive.length > 30) {
      this.archive.pop();
    }

    db.addLog('INFO', 'SCHEDULER', `Generated automated system health report [${reportId}] (${format}) - ${summary}`);
    return item;
  }

  public simulateEmailDispatch(recipients: string[], format: ReportFormat = 'HTML'): { success: boolean; message: string; report: GeneratedReportItem } {
    const report = this.generateAndSaveReport(format, 'EMAIL_DISPATCH', recipients);
    
    // Log dispatch event to system logs
    const recipientStr = recipients.join(', ');
    db.addLog('INFO', 'API', `Automated health report [${report.id}] dispatched via email to: ${recipientStr}`);

    return {
      success: true,
      message: `System health report successfully compiled and sent to ${recipientStr} via automated notification dispatcher.`,
      report,
    };
  }

  private startSchedulerDaemon() {
    if (this.schedulerInterval) clearInterval(this.schedulerInterval);

    // Tick every 60 seconds
    this.schedulerInterval = setInterval(() => {
      if (!this.config.enabled) return;

      const now = new Date();
      if (!this.config.nextRunAt) {
        this.config.nextRunAt = this.calculateNextRunTime();
        return;
      }

      const nextRunTime = new Date(this.config.nextRunAt).getTime();
      if (now.getTime() >= nextRunTime) {
        // Trigger automated report execution
        const format = this.config.periodicDownload.format || 'HTML';
        this.generateAndSaveReport(format, 'SCHEDULE', this.config.emailDelivery.recipients);
        
        this.config.lastRunAt = now.toISOString();
        this.config.nextRunAt = this.calculateNextRunTime();
        db.addLog('INFO', 'SCHEDULER', `Automated scheduled health report generated and archived. Next run scheduled at: ${this.config.nextRunAt}`);
      }
    }, 60000);
  }

  public stopSchedulerDaemon() {
    if (this.schedulerInterval) {
      clearInterval(this.schedulerInterval);
      this.schedulerInterval = null;
    }
  }
}

export const reportService = new ReportService();
