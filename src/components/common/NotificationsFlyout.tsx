import React, { useRef, useEffect } from 'react';
import { useScheduler } from '../../context/SchedulerContext';
import {
  Bell,
  CheckCheck,
  X,
  AlertTriangle,
  Info,
  CheckCircle,
  AlertCircle,
  ExternalLink
} from 'lucide-react';

interface NotificationsFlyoutProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsFlyout: React.FC<NotificationsFlyoutProps> = ({ isOpen, onClose }) => {
  const { notifications, dismissNotification, clearAllNotifications, setActiveTab, setSelectedTaskId, setSelectedVmId } = useScheduler();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const getIcon = (type: string) => {
    switch (type) {
      case 'SUCCESS':
        return <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />;
      case 'WARNING':
        return <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />;
      case 'ERROR':
        return <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />;
      default:
        return <Info className="w-4 h-4 text-sky-400 shrink-0" />;
    }
  };

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-12 w-80 sm:w-96 bg-slate-900 border border-slate-700/80 rounded-xl shadow-2xl shadow-slate-950/90 z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-150 antialiased"
    >
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-800 bg-slate-900/90 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-indigo-400" />
          <span className="text-xs font-semibold text-slate-100 uppercase tracking-wider font-mono">
            Cluster Notifications
          </span>
          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 font-medium">
            {notifications.length}
          </span>
        </div>
        {notifications.length > 0 && (
          <button
            onClick={clearAllNotifications}
            className="text-[11px] text-slate-400 hover:text-slate-200 flex items-center gap-1 font-mono transition-colors"
          >
            <CheckCheck className="w-3.5 h-3.5 text-slate-500" />
            Clear all
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/60 p-1">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-500 font-mono">
            No active notifications. System nominal.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className="p-3 hover:bg-slate-800/50 transition-colors rounded-lg flex items-start justify-between gap-3 group"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <div className="mt-0.5">{getIcon(n.type)}</div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-200 leading-snug truncate">
                    {n.title}
                  </div>
                  <div className="text-[11px] text-slate-400 leading-tight mt-0.5">
                    {n.message}
                  </div>
                  <div className="flex items-center gap-3 mt-1 text-[10px] text-slate-500 font-mono">
                    <span>{new Date(n.timestamp).toLocaleTimeString()}</span>
                    {n.linkTab && (
                      <button
                        onClick={() => {
                          setActiveTab(n.linkTab as any);
                          if (n.targetId) {
                            if (n.linkTab === 'task_queue') setSelectedTaskId(n.targetId);
                            if (n.linkTab === 'virtual_machines') setSelectedVmId(n.targetId);
                          }
                          onClose();
                        }}
                        className="text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5"
                      >
                        Inspect <ExternalLink className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
              <button
                onClick={() => dismissNotification(n.id)}
                className="text-slate-600 hover:text-slate-400 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                title="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-2 bg-slate-950/70 border-t border-slate-800 text-[11px] text-slate-500 flex items-center justify-between font-mono">
        <span>Realtime SSE alerts active</span>
        <button
          onClick={() => {
            setActiveTab('events');
            onClose();
          }}
          className="text-indigo-400 hover:underline"
        >
          View all events →
        </button>
      </div>
    </div>
  );
};
