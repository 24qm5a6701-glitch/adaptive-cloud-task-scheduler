import React, { useState } from 'react';
import { useScheduler } from '../context/SchedulerContext';
import { useAuth } from '../context/AuthContext';
import { NotificationsFlyout } from './common/NotificationsFlyout';
import {
  Search,
  Cpu,
  Radio,
  RotateCw,
  PlusCircle,
  Bell,
  Play,
  Pause,
  LogOut,
  LogIn,
  UserCheck,
  Sun,
  Moon,
  Shield,
  KeyRound,
  ChevronDown,
  AppWindow,
  Layers
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const {
    schedulerStatus,
    sseConnected,
    triggerSchedulerCycle,
    toggleSchedulerPause,
    setIsCommandPaletteOpen,
    setIsSubmitModalOpen,
    notifications,
    setActiveTab,
    theme,
    toggleTheme,
  } = useScheduler();

  const { currentUser, userProfile, currentApplication, authMode, openLoginModal, signOut } = useAuth();
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isCycleRunning, setIsCycleRunning] = useState(false);

  const handleRunCycle = async () => {
    setIsCycleRunning(true);
    try {
      await triggerSchedulerCycle();
    } finally {
      setTimeout(() => setIsCycleRunning(false), 800);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className={`h-14 border-b ${theme === 'dark' ? 'border-slate-800 bg-slate-900/90 text-slate-100' : 'border-slate-200 bg-white/95 text-slate-900 shadow-xs'} backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30 select-none antialiased`}>
      {/* Brand & Datacenter Name */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => setActiveTab('dashboard')}
          className="flex items-center gap-2.5 text-left group"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 via-indigo-600 to-sky-500 flex items-center justify-center shadow-md shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Cpu className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className={`text-sm font-bold font-mono tracking-tight ${theme === 'dark' ? 'text-white' : 'text-slate-900'}`}>
                AdaptiveAI Cloud Scheduler
              </span>
              <span className="hidden md:inline-block text-[10px] font-mono px-1.5 py-0.2 rounded bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 font-semibold">
                DC-CONTROL-PLANE
              </span>
            </div>
          </div>
        </button>
      </div>

      {/* Global Command Palette / Search Trigger */}
      <div className="flex-1 max-w-sm mx-4 hidden md:block">
        <button
          type="button"
          onClick={() => setIsCommandPaletteOpen(true)}
          className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-xs font-mono transition-colors shadow-inner ${
            theme === 'dark'
              ? 'bg-slate-950/70 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 text-slate-400'
              : 'bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 text-slate-500'
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <Search className="w-3.5 h-3.5 text-slate-400" />
            <span className="truncate">Search tasks, VMs, decisions...</span>
          </div>
          <kbd className={`px-1.5 py-0.5 text-[10px] font-mono font-medium rounded ${
            theme === 'dark'
              ? 'text-slate-400 bg-slate-800/80 border border-slate-700'
              : 'text-slate-500 bg-white border border-slate-200 shadow-xs'
          }`}>
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Status Badges & Action Controls */}
      <div className="flex items-center gap-2.5">
        {/* Mobile Search Button */}
        <button
          onClick={() => setIsCommandPaletteOpen(true)}
          className={`md:hidden p-2 rounded-lg ${
            theme === 'dark' ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
          }`}
          title="Search"
        >
          <Search className="w-4 h-4" />
        </button>

        {/* Live SSE Status Pill */}
        <div
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border ${
            sseConnected
              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
          }`}
          title={sseConnected ? 'Real-time SSE event stream connected' : 'Connecting to cluster event stream'}
        >
          <span className={`w-2 h-2 rounded-full ${sseConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
          <span className="font-semibold hidden lg:inline">
            {sseConnected ? 'LIVE' : 'RECONNECTING'}
          </span>
        </div>

        {/* Scheduler Loop State Pill */}
        <button
          onClick={toggleSchedulerPause}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono border transition-colors ${
            schedulerStatus?.running
              ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20'
              : 'bg-amber-500/10 text-amber-600 dark:text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
          }`}
          title={schedulerStatus?.running ? 'Scheduler active. Click to pause.' : 'Scheduler paused. Click to resume.'}
        >
          {schedulerStatus?.running ? (
            <>
              <Pause className="w-3 h-3 text-indigo-500" />
              <span className="hidden sm:inline font-medium">Active</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 text-amber-500" />
              <span className="hidden sm:inline font-medium">Paused</span>
            </>
          )}
        </button>

        {/* Run Scheduler Immediate Cycle */}
        <button
          onClick={handleRunCycle}
          disabled={isCycleRunning}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-medium transition-colors disabled:opacity-50 ${
            theme === 'dark'
              ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 shadow-xs'
          }`}
          title="Run single immediate scheduling cycle"
        >
          <RotateCw className={`w-3 h-3 text-indigo-500 ${isCycleRunning ? 'animate-spin' : ''}`} />
          <span className="hidden lg:inline">Run Cycle</span>
        </button>

        {/* Quick Submit Task Button */}
        <button
          onClick={() => setIsSubmitModalOpen(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-mono font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-sm shadow-indigo-600/30 transition-all border border-indigo-500 cursor-pointer"
          style={{ color: '#ffffff' }}
          title="Submit new computational workload"
        >
          <PlusCircle className="w-3.5 h-3.5 text-white" />
          <span className="text-white">Submit Task</span>
        </button>

        {/* Notification Bell with Flyout */}
        <div className="relative">
          <button
            onClick={() => setIsNotifOpen(!isNotifOpen)}
            className={`p-1.5 rounded-lg transition-colors relative ${
              theme === 'dark'
                ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 shadow-xs'
            }`}
            title="Cluster notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            )}
          </button>
          <NotificationsFlyout isOpen={isNotifOpen} onClose={() => setIsNotifOpen(false)} />
        </div>

        {/* Theme Toggle (Light / Dark) */}
        <button
          onClick={toggleTheme}
          className={`p-1.5 rounded-lg transition-colors ${
            theme === 'dark'
              ? 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 border border-slate-200 shadow-xs'
          }`}
          title={theme === 'dark' ? 'Switch to Light theme (White background)' : 'Switch to Dark theme'}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* User Auth Profile & Dashboard Login */}
        <div className={`pl-2 border-l relative ${theme === 'dark' ? 'border-slate-800' : 'border-slate-200'}`}>
          {userProfile || currentUser ? (
            /* Logged in Dashboard User */
            <div className="flex items-center gap-2">
              <div className="relative">
              <button
                onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                className={`flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-lg transition-colors border ${
                  theme === 'dark'
                    ? 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-slate-200'
                    : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-900 shadow-2xs'
                }`}
                title="User account menu"
              >
                <div className="w-6 h-6 rounded-lg bg-[#4f46e5] text-white flex items-center justify-center text-xs font-bold font-mono">
                  {(userProfile?.displayName || userProfile?.username || 'U')[0].toUpperCase()}
                </div>
                <div className="text-left font-sans">
                  <div className="text-xs font-bold leading-tight truncate max-w-[120px]">
                    {userProfile?.displayName || userProfile?.username || 'User'}
                  </div>
                  <div className="text-[10px] text-indigo-500 dark:text-indigo-400 font-mono leading-none">
                    {userProfile?.role || 'DASHBOARD'}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 opacity-60 ml-0.5" />
              </button>

              {/* User Dropdown Menu */}
              {isUserMenuOpen && (
                <div
                  className={`absolute right-0 top-full mt-2 w-56 rounded-xl border shadow-xl p-2 z-50 text-xs font-sans ${
                    theme === 'dark' ? 'bg-slate-900 border-slate-800 text-slate-200' : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <div className="p-2 border-b border-slate-200 dark:border-slate-800 space-y-0.5">
                    <div className="font-bold flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{userProfile?.displayName || userProfile?.username}</span>
                    </div>
                    <div className="text-[11px] text-slate-500 font-mono truncate">
                      {userProfile?.email || `${userProfile?.username || 'user'}@adaptiveai.cloud`}
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setActiveTab('dashboard');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Cpu className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Dashboard Overview</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setActiveTab('external_app_dashboard');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <Layers className="w-3.5 h-3.5 text-indigo-500" />
                      <span>External App Dashboard</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        setActiveTab('applications');
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      <AppWindow className="w-3.5 h-3.5 text-sky-500" />
                      <span>External Applications</span>
                    </button>
                    <button
                      onClick={() => {
                        setIsUserMenuOpen(false);
                        signOut();
                      }}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2 text-rose-600 dark:text-rose-400 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Sign Out Icon Button */}
            <button
              onClick={() => signOut()}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                theme === 'dark'
                  ? 'bg-slate-800/80 hover:bg-rose-950/40 border-slate-700 text-slate-400 hover:text-rose-400'
                  : 'bg-white hover:bg-rose-50 border-slate-200 text-slate-500 hover:text-rose-600 shadow-2xs'
              }`}
              title="Sign Out of Dashboard"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
          ) : (
            /* Logged Out: Teleport-style Sign In & Register */
            <div className="flex items-center gap-2">
              <button
                onClick={() => openLoginModal('signin')}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold font-sans tracking-wide uppercase bg-[#4f46e5] hover:bg-[#4338ca] text-white shadow-sm shadow-indigo-500/20 active:scale-95 transition-all cursor-pointer"
                title="Sign in to Dashboard"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>SIGN IN</span>
              </button>

              <button
                onClick={() => openLoginModal('register')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold font-sans transition-colors cursor-pointer ${
                  theme === 'dark'
                    ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title="Register account"
              >
                <span>Register</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
