import React, { useState, useMemo, useEffect } from 'react';
import {
  Printer,
  Check,
  FileSpreadsheet,
  FileText,
  FileDown,
  Trash2,
  Filter,
  Plus,
  Search,
  ChevronDown,
  HelpCircle,
  User,
  Eye,
  Pencil,
  X,
  MessageSquare,
  UploadCloud,
  CheckCircle2,
  Clock,
  RotateCcw,
  LogIn,
  LogOut,
  Calendar,
  Briefcase,
  Play,
  Square,
  Sparkles
} from 'lucide-react';
import { TaskHubItem, TaskHubStatus, INITIAL_TASKS_DATA } from '../data/mockTaskHubData';
import { Tenant, User as UserType } from '../types';

interface TaskHubTableViewProps {
  tenant: Tenant;
  currentUser: UserType;
  onOpenNewTaskModal?: () => void;
  tasks?: TaskHubItem[];
  onTasksChange?: (tasks: TaskHubItem[]) => void;
}

export const TaskHubTableView: React.FC<TaskHubTableViewProps> = ({
  tenant,
  currentUser,
  onOpenNewTaskModal,
  tasks: propsTasks,
  onTasksChange
}) => {
  // Tasks list state (synced with parent suite or internal fallback)
  const [internalTasks, setInternalTasks] = useState<TaskHubItem[]>(INITIAL_TASKS_DATA);
  const tasks = propsTasks || internalTasks;

  const setTasks = (action: React.SetStateAction<TaskHubItem[]>) => {
    if (typeof action === 'function') {
      const next = action(tasks);
      if (onTasksChange) onTasksChange(next);
      setInternalTasks(next);
    } else {
      if (onTasksChange) onTasksChange(action);
      setInternalTasks(action);
    }
  };

  // View mode: 'table' | 'kanban'
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');

  // Sub-tabs: 'all' | 'new' | 'import'
  const [activeSubTab, setActiveSubTab] = useState<'all' | 'new' | 'import'>('all');

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatusFilter, setSelectedStatusFilter] = useState<string>('All');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('All');
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);

  // Pagination
  const [pageSize, setPageSize] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Checkbox Selection
  const [selectedTaskIds, setSelectedTaskIds] = useState<string[]>([]);

  // Modals & Panels
  const [activeDossierTask, setActiveDossierTask] = useState<TaskHubItem | null>(null);
  const [editingTask, setEditingTask] = useState<TaskHubItem | null>(null);
  const [showNewTaskModal, setShowNewTaskModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [showPrintModal, setShowPrintModal] = useState<boolean>(false);
  const [showChatWidget, setShowChatWidget] = useState<boolean>(false);
  const [statusDropdownOpenId, setStatusDropdownOpenId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Clock In / Attendance State
  const [isClockedIn, setIsClockedIn] = useState<boolean>(false);
  const [clockInTime, setClockInTime] = useState<string | null>(null);
  const [clockTimerSeconds, setClockTimerSeconds] = useState<number>(0);

  // Active Task Timer State (for the green clock button)
  const [activeTimingTaskId, setActiveTimingTaskId] = useState<string | null>(null);
  const [activeTimerSeconds, setActiveTimerSeconds] = useState<number>(0);
  const [showTimerModal, setShowTimerModal] = useState<boolean>(false);
  const [timingTask, setTimingTask] = useState<TaskHubItem | null>(null);

  // Live Current Time
  const [currentTimeStr, setCurrentTimeStr] = useState('Saturday 19th September - 2026, Time 16:15:42');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      
      const dayName = days[now.getDay()];
      const dayNum = now.getDate();
      const nth = (d: number) => {
        if (d > 3 && d < 21) return 'th';
        switch (d % 10) {
          case 1:  return 'st';
          case 2:  return 'nd';
          case 3:  return 'rd';
          default: return 'th';
        }
      };
      const monthName = months[now.getMonth()];
      const year = now.getFullYear();
      const hours = String(now.getHours()).padStart(2, '0');
      const mins = String(now.getMinutes()).padStart(2, '0');
      const secs = String(now.getSeconds()).padStart(2, '0');

      setCurrentTimeStr(`${dayName} ${dayNum}${nth(dayNum)} ${monthName} - ${year}, Time ${hours}:${mins}:${secs}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Clock in counter interval
  useEffect(() => {
    let timer: any = null;
    if (isClockedIn) {
      timer = setInterval(() => {
        setClockTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isClockedIn]);

  // Task timer interval
  useEffect(() => {
    let timer: any = null;
    if (activeTimingTaskId) {
      timer = setInterval(() => {
        setActiveTimerSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [activeTimingTaskId]);

  // Format seconds to HH:MM:SS
  const formatTimer = (totalSecs: number) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Toast trigger
  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Toggle Clock In
  const handleToggleClockIn = () => {
    if (!isClockedIn) {
      setIsClockedIn(true);
      const now = new Date().toLocaleTimeString();
      setClockInTime(now);
      setClockTimerSeconds(0);
      triggerToast(`Clocked in at ${now} - Session time recording active`);
    } else {
      setIsClockedIn(false);
      triggerToast(`Clocked out. Session duration: ${formatTimer(clockTimerSeconds)}`);
    }
  };

  // Start / Stop task timer
  const handleToggleTaskTimer = (task: TaskHubItem) => {
    if (activeTimingTaskId === task.id) {
      // Stop timer
      const elapsedMins = Math.round(activeTimerSeconds / 60);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, timeSpentMinutes: (t.timeSpentMinutes || 0) + elapsedMins }
            : t
        )
      );
      setActiveTimingTaskId(null);
      setActiveTimerSeconds(0);
      triggerToast(`Stopped timer for "${task.name}". Recorded ${elapsedMins} minute(s).`);
    } else {
      // Start timer
      setActiveTimingTaskId(task.id);
      setActiveTimerSeconds(0);
      setTimingTask(task);
      setShowTimerModal(true);
      triggerToast(`Started billable timer for "${task.name}"`);
    }
  };

  // New Task Form State
  const [newTaskName, setNewTaskName] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState('-');
  const [newTaskDueDate, setNewTaskDueDate] = useState('09.28.2026');
  const [newTaskStatus, setNewTaskStatus] = useState<TaskHubStatus>('Not Started');
  const [newTaskAssignedType, setNewTaskAssignedType] = useState<'everyone' | 'lawyers'>('everyone');
  const [newTaskMatter, setNewTaskMatter] = useState('');

  // Status Counts
  const counts = useMemo(() => {
    const total = tasks.length;
    const notStarted = tasks.filter((t) => t.status === 'Not Started').length;
    const inProgress = tasks.filter((t) => t.status === 'In Progress').length;
    const deferred = tasks.filter((t) => t.status === 'Deferred').length;
    const waiting = tasks.filter((t) => t.status === 'Waiting For Someone').length;
    const complete = tasks.filter((t) => t.status === 'Complete').length;
    const completedPct = total > 0 ? Math.round((complete / total) * 100) : 0;
    return { total, notStarted, inProgress, deferred, waiting, complete, completedPct };
  }, [tasks]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        t.name.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        (t.matterName && t.matterName.toLowerCase().includes(q));

      const matchesStatus =
        selectedStatusFilter === 'All' || t.status === selectedStatusFilter;

      const matchesCategory =
        selectedCategoryFilter === 'All' || t.category === selectedCategoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [tasks, searchQuery, selectedStatusFilter, selectedCategoryFilter]);

  // Pagination calculation
  const totalPages = Math.ceil(filteredTasks.length / pageSize) || 1;
  const paginatedTasks = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredTasks.slice(start, start + pageSize);
  }, [filteredTasks, currentPage, pageSize]);

  // Selection
  const toggleSelectAll = () => {
    if (selectedTaskIds.length === paginatedTasks.length && paginatedTasks.length > 0) {
      setSelectedTaskIds([]);
    } else {
      setSelectedTaskIds(paginatedTasks.map((t) => t.id));
    }
  };

  const toggleSelectTask = (id: string) => {
    setSelectedTaskIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Bulk Delete
  const handleBulkDelete = () => {
    if (selectedTaskIds.length === 0) {
      triggerToast('Please select at least one task to delete');
      return;
    }
    const count = selectedTaskIds.length;
    setTasks((prev) => prev.filter((t) => !selectedTaskIds.includes(t.id)));
    setSelectedTaskIds([]);
    triggerToast(`Successfully deleted ${count} task(s)`);
  };

  // Single Delete
  const handleDeleteTask = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete task: "${name}"?`)) {
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setSelectedTaskIds((prev) => prev.filter((i) => i !== id));
      triggerToast(`Task "${name}" deleted`);
    }
  };

  // Status change
  const handleStatusChange = (id: string, newStatus: TaskHubStatus) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              status: newStatus,
              progress: newStatus === 'Complete' ? 100 : newStatus === 'In Progress' ? 50 : t.progress
            }
          : t
      )
    );
    setStatusDropdownOpenId(null);
    triggerToast(`Status updated to ${newStatus}`);
  };

  // Create Task
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskName.trim()) {
      triggerToast('Task name is required');
      return;
    }

    const item: TaskHubItem = {
      id: `task-${Date.now()}`,
      name: newTaskName.trim(),
      category: newTaskCategory,
      tags: [],
      dueDate: newTaskDueDate,
      status: newTaskStatus,
      isOverdue: false,
      assignedType: newTaskAssignedType,
      assignedAvatars: newTaskAssignedType === 'lawyers' ? [currentUser.name] : undefined,
      progress: newTaskStatus === 'Complete' ? 100 : 0,
      matterName: newTaskMatter || 'General Firm Matter',
      timeSpentMinutes: 0
    };

    setTasks((prev) => [item, ...prev]);
    setShowNewTaskModal(false);
    setActiveSubTab('all');
    setNewTaskName('');
    triggerToast(`Task "${item.name}" created successfully`);
  };

  // Save Edit Task
  const handleSaveEditTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;

    setTasks((prev) =>
      prev.map((t) => (t.id === editingTask.id ? editingTask : t))
    );
    setEditingTask(null);
    triggerToast(`Task "${editingTask.name}" updated successfully`);
  };

  // Export CSV
  const handleExportCSV = () => {
    const headers = ['Task Name', 'Category', 'Due Date', 'Status', 'Overdue', 'Assigned'];
    const rows = filteredTasks.map((t) => [
      `"${t.name.replace(/"/g, '""')}"`,
      `"${t.category}"`,
      `"${t.dueDate}"`,
      `"${t.status}"`,
      t.isOverdue ? 'Yes' : 'No',
      t.assignedType
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `tasks_export_${tenant.slug || 'lawfirm'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast(`Exported ${filteredTasks.length} tasks to CSV`);
  };

  // Status Badge Colors (Screenshot 398/399)
  const getStatusBadgeStyle = (status: TaskHubStatus) => {
    switch (status) {
      case 'Not Started':
        return 'bg-[#0284C7] hover:bg-[#0369A1] text-white'; // Sky Blue
      case 'Waiting For Someone':
        return 'bg-[#EA580C] hover:bg-[#C2410C] text-white'; // Orange
      case 'Deferred':
        return 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'; // Red
      case 'In Progress':
        return 'bg-[#F59E0B] hover:bg-[#D97706] text-white'; // Amber/Yellow
      case 'Complete':
        return 'bg-[#10B981] hover:bg-[#059669] text-white'; // Green
      default:
        return 'bg-[#0284C7] text-white';
    }
  };

  return (
    <div className="space-y-4 font-sans text-slate-800">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-lg shadow-xl text-xs flex items-center space-x-2 border border-slate-700 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 1. TOP HEADER BAND (Screenshot 398) */}
      {/* ========================================================================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <h1 className="text-2xl font-normal text-slate-700 tracking-tight">Tasks</h1>

        <div className="flex items-center space-x-3">
          {/* Live Date and Time */}
          <span className="text-xs text-slate-500 font-medium hidden md:inline-block">
            {currentTimeStr}
          </span>

          {/* Green Clock In Button */}
          <button
            onClick={handleToggleClockIn}
            className={`px-3.5 py-1.5 rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs ${
              isClockedIn
                ? 'bg-amber-600 hover:bg-amber-700 text-white animate-pulse'
                : 'bg-[#198754] hover:bg-[#157347] text-white'
            }`}
          >
            {isClockedIn ? (
              <>
                <LogOut className="w-3.5 h-3.5" />
                <span>Clock Out ({formatTimer(clockTimerSeconds)})</span>
              </>
            ) : (
              <>
                <LogIn className="w-3.5 h-3.5" />
                <span>Clock In</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 2. TOP METRICS CARD & BAR CHART (Screenshot 398) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 items-center gap-4 text-center divide-x-0 lg:divide-x divide-slate-100">
          {/* 0 Target Achievement */}
          <div className="px-2">
            <div className="text-2xl font-normal text-slate-800">0</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Target Achievement</div>
          </div>

          {/* 8 Last Weeks Created */}
          <div className="px-2">
            <div className="text-2xl font-normal text-slate-800">8</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Last Weeks Created</div>
          </div>

          {/* 0 Completed Achievement */}
          <div className="px-2">
            <div className="text-2xl font-normal text-slate-800">0</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Completed Achievement</div>
          </div>

          {/* Mini Bar Chart: Days 12 13 14 15 16 17 18 19 */}
          <div className="col-span-2 sm:col-span-3 lg:col-span-1 px-3 flex flex-col items-center justify-center">
            <div className="flex items-end space-x-1.5 h-10">
              {[
                { day: '12', h: 'h-8' },
                { day: '13', h: 'h-8' },
                { day: '14', h: 'h-8' },
                { day: '15', h: 'h-8' },
                { day: '16', h: 'h-8' },
                { day: '17', h: 'h-8' },
                { day: '18', h: 'h-8' },
                { day: '19', h: 'h-1' } // current day with initial bar
              ].map((b, idx) => (
                <div key={idx} className="flex flex-col items-center">
                  <div className={`w-1.5 ${b.h} bg-[#00A7D0] rounded-t-xs`} />
                  <span className="text-[9px] text-slate-400 font-mono mt-0.5">{b.day}</span>
                </div>
              ))}
            </div>
          </div>

          {/* 0 Pending Achievement */}
          <div className="px-2">
            <div className="text-2xl font-normal text-slate-800">0</div>
            <div className="text-[11px] text-slate-500 mt-0.5">Pending Achievement</div>
          </div>

          {/* Circular Progress Ring: 0% Done */}
          <div className="px-2 flex items-center justify-center">
            <div className="relative w-14 h-14 flex items-center justify-center">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 36 36">
                <path
                  className="text-slate-100"
                  strokeWidth="3"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
                <path
                  className="text-emerald-500 transition-all duration-500"
                  strokeDasharray={`${counts.completedPct}, 100`}
                  strokeWidth="3"
                  strokeLinecap="round"
                  stroke="currentColor"
                  fill="none"
                  d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center text-center">
                <span className="text-[10px] font-bold text-slate-700">{counts.completedPct}%</span>
                <span className="text-[9px] text-slate-400 ml-0.5">Done</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. STATUS SUMMARY CARDS STRIP (Screenshot 398) */}
      {/* ========================================================================= */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Not Started: 14 / 19 */}
        <button
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Not Started' ? 'All' : 'Not Started')}
          className={`bg-white rounded-md border p-3 text-left transition-all hover:shadow-xs relative overflow-hidden ${
            selectedStatusFilter === 'Not Started' ? 'border-[#0284C7] ring-1 ring-[#0284C7]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Not Started</span>
            <span className="text-xs font-mono font-bold text-slate-600">
              {counts.notStarted} / {counts.total}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#0284C7]" />
        </button>

        {/* In Progress: 1 / 19 */}
        <button
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'In Progress' ? 'All' : 'In Progress')}
          className={`bg-white rounded-md border p-3 text-left transition-all hover:shadow-xs relative overflow-hidden ${
            selectedStatusFilter === 'In Progress' ? 'border-[#F97316] ring-1 ring-[#F97316]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">In Progress</span>
            <span className="text-xs font-mono font-bold text-slate-600">
              {counts.inProgress} / {counts.total}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#F97316]" />
        </button>

        {/* Deferred: 1 / 19 */}
        <button
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Deferred' ? 'All' : 'Deferred')}
          className={`bg-white rounded-md border p-3 text-left transition-all hover:shadow-xs relative overflow-hidden ${
            selectedStatusFilter === 'Deferred' ? 'border-[#00A7D0] ring-1 ring-[#00A7D0]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Deferred</span>
            <span className="text-xs font-mono font-bold text-slate-600">
              {counts.deferred} / {counts.total}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#00A7D0]" />
        </button>

        {/* Waiting For Someone: 1 / 19 */}
        <button
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Waiting For Someone' ? 'All' : 'Waiting For Someone')}
          className={`bg-white rounded-md border p-3 text-left transition-all hover:shadow-xs relative overflow-hidden ${
            selectedStatusFilter === 'Waiting For Someone' ? 'border-[#EF4444] ring-1 ring-[#EF4444]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Waiting For Someone</span>
            <span className="text-xs font-mono font-bold text-slate-600">
              {counts.waiting} / {counts.total}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#EF4444]" />
        </button>

        {/* Complete: 2 / 19 */}
        <button
          onClick={() => setSelectedStatusFilter(selectedStatusFilter === 'Complete' ? 'All' : 'Complete')}
          className={`bg-white rounded-md border p-3 text-left transition-all hover:shadow-xs relative overflow-hidden ${
            selectedStatusFilter === 'Complete' ? 'border-[#10B981] ring-1 ring-[#10B981]' : 'border-slate-200'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">Complete</span>
            <span className="text-xs font-mono font-bold text-slate-600">
              {counts.complete} / {counts.total}
            </span>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#10B981]" />
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 4. SWITCH TO KANBAN BUTTON (Screenshot 398) */}
      {/* ========================================================================= */}
      <div>
        <button
          onClick={() => setViewMode(viewMode === 'table' ? 'kanban' : 'table')}
          className="px-3 py-1.5 bg-[#DC3545] hover:bg-[#C82333] text-white rounded text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-2xs"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{viewMode === 'table' ? 'Switch to KANBAN' : 'Switch to Table View'}</span>
        </button>
      </div>

      {/* ========================================================================= */}
      {/* 5. MAIN CONTAINER CARD: Sub-Tabs, Toolbar, Table (Screenshot 398/399) */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
        {/* Sub-Header Band */}
        <div className="bg-[#EBF5F7] px-4 py-2.5 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center space-x-6 text-xs">
            <button
              onClick={() => setActiveSubTab('all')}
              className={`font-semibold transition-colors pb-0.5 ${
                activeSubTab === 'all'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Task
            </button>

            <button
              onClick={() => {
                setActiveSubTab('new');
                setShowNewTaskModal(true);
              }}
              className={`font-medium transition-colors pb-0.5 ${
                activeSubTab === 'new'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              New Task
            </button>

            <button
              onClick={() => {
                setActiveSubTab('import');
                setShowImportModal(true);
              }}
              className={`font-medium transition-colors pb-0.5 ${
                activeSubTab === 'import'
                  ? 'text-cyan-700 font-bold border-b-2 border-cyan-600'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Import Tasks
            </button>
          </div>

          {/* Filter Funnel Icon Button [ Y ] */}
          <div className="relative">
            <button
              onClick={() => setShowFilterDrawer(!showFilterDrawer)}
              title="Filter tasks"
              className={`w-7 h-7 bg-white border rounded flex items-center justify-center text-slate-600 hover:text-slate-900 transition-colors shadow-2xs ${
                showFilterDrawer || selectedStatusFilter !== 'All' || selectedCategoryFilter !== 'All'
                  ? 'border-cyan-500 text-cyan-700 bg-cyan-50'
                  : 'border-slate-300'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
            </button>

            {/* Filter Popover */}
            {showFilterDrawer && (
              <div className="absolute right-0 top-8 z-30 w-72 bg-white rounded-lg border border-slate-200 shadow-xl p-3.5 text-xs space-y-3">
                <div className="flex items-center justify-between border-b pb-2">
                  <span className="font-bold text-slate-800">Filter Tasks</span>
                  <button onClick={() => setShowFilterDrawer(false)} className="text-slate-400 hover:text-slate-600">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 font-medium mb-1">Status</label>
                  <select
                    value={selectedStatusFilter}
                    onChange={(e) => {
                      setSelectedStatusFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="All">All Statuses</option>
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Deferred">Deferred</option>
                    <option value="Waiting For Someone">Waiting For Someone</option>
                    <option value="Complete">Complete</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] text-slate-500 font-medium mb-1">Category</label>
                  <select
                    value={selectedCategoryFilter}
                    onChange={(e) => {
                      setSelectedCategoryFilter(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="w-full bg-slate-50 border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800"
                  >
                    <option value="All">All Categories</option>
                    <option value="Mentions">Mentions</option>
                    <option value="Pleadings">Pleadings</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Registry">Registry</option>
                    <option value="Finance">Finance</option>
                  </select>
                </div>

                <div className="pt-2 border-t flex items-center justify-between">
                  <button
                    onClick={() => {
                      setSelectedStatusFilter('All');
                      setSelectedCategoryFilter('All');
                      setCurrentPage(1);
                    }}
                    className="text-cyan-600 hover:text-cyan-700 font-medium text-[11px]"
                  >
                    Reset
                  </button>
                  <button
                    onClick={() => setShowFilterDrawer(false)}
                    className="px-2.5 py-1 bg-cyan-600 text-white rounded text-xs font-semibold"
                  >
                    Apply
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white">
          <div className="flex flex-wrap items-center gap-2">
            {/* Page Size Select */}
            <div className="relative inline-block">
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="appearance-none bg-white border border-slate-300 rounded px-3 py-1 pr-6 text-xs font-medium text-slate-700 hover:border-slate-400 focus:outline-none focus:border-cyan-500 cursor-pointer shadow-2xs"
              >
                <option value={10}>10</option>
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            </div>

            {/* Red Print Button */}
            <button
              onClick={() => setShowPrintModal(true)}
              title="Print Tasks"
              className="w-7 h-7 bg-[#DC3545] hover:bg-[#C82333] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>

            {/* Green Selected Pill */}
            <button
              onClick={toggleSelectAll}
              className="h-7 px-2.5 bg-[#28A745] hover:bg-[#218838] text-white rounded text-xs font-medium flex items-center space-x-1 transition-colors shadow-2xs"
            >
              <Check className="w-3.5 h-3.5" />
              <span>{selectedTaskIds.length > 0 ? `${selectedTaskIds.length} selected` : 'selected'}</span>
            </button>

            {/* Purple Excel Button */}
            <button
              onClick={handleExportCSV}
              title="Export Excel"
              className="w-7 h-7 bg-[#6F42C1] hover:bg-[#59339D] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
            </button>

            {/* Blue CSV Button */}
            <button
              onClick={handleExportCSV}
              title="Export CSV"
              className="w-7 h-7 bg-[#0D6EFD] hover:bg-[#0B5ED7] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileText className="w-3.5 h-3.5" />
            </button>

            {/* Cyan PDF Button */}
            <button
              onClick={() => setShowPrintModal(true)}
              title="Export PDF / Print"
              className="w-7 h-7 bg-[#17A2B8] hover:bg-[#138496] text-white rounded flex items-center justify-center transition-colors shadow-2xs"
            >
              <FileDown className="w-3.5 h-3.5" />
            </button>

            {/* Bulk Delete Button */}
            <button
              onClick={handleBulkDelete}
              disabled={selectedTaskIds.length === 0}
              className={`h-7 px-3 border rounded text-xs font-medium transition-colors shadow-2xs ${
                selectedTaskIds.length > 0
                  ? 'border-rose-300 text-rose-600 bg-rose-50 hover:bg-rose-100 cursor-pointer'
                  : 'border-slate-300 text-slate-700 bg-white hover:bg-slate-50 cursor-default opacity-80'
              }`}
            >
              Bulk Delete
            </button>
          </div>

          {/* Search all columns */}
          <div className="flex items-center space-x-2 text-xs">
            <span className="text-slate-700 font-medium whitespace-nowrap">Search all columns:</span>
            <div className="relative">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="w-44 sm:w-56 px-2.5 py-1 bg-white border border-slate-300 rounded text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-500 shadow-2xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW 1: TABLE VIEW (Screenshot 398/399) */}
        {/* ========================================================================= */}
        {viewMode === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[#FAFBFD] text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-8 text-center">
                    <input
                      type="checkbox"
                      checked={
                        paginatedTasks.length > 0 &&
                        selectedTaskIds.length === paginatedTasks.length
                      }
                      onChange={toggleSelectAll}
                      className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[280px]">Task Name</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700">Category</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700">Tags</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700">Due Date</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 min-w-[150px]">Status</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700">Assigned To</th>
                  <th className="py-2.5 px-3 font-semibold text-slate-700 text-center w-28">Action</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {paginatedTasks.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <Search className="w-6 h-6 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm font-medium">No tasks found matching your criteria</p>
                      <p className="text-xs text-slate-400 mt-1">Try clearing search or filters</p>
                    </td>
                  </tr>
                ) : (
                  paginatedTasks.map((taskItem) => {
                    const isChecked = selectedTaskIds.includes(taskItem.id);
                    const isTiming = activeTimingTaskId === taskItem.id;

                    return (
                      <tr
                        key={taskItem.id}
                        className={`hover:bg-slate-50/80 transition-colors ${
                          isChecked ? 'bg-cyan-50/40' : ''
                        }`}
                      >
                        {/* Checkbox */}
                        <td className="py-3 px-3 text-center align-top">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSelectTask(taskItem.id)}
                            className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500 cursor-pointer mt-0.5"
                          />
                        </td>

                        {/* Task Name + Overdue Badge + Progress bar underneath */}
                        <td className="py-3 px-3 align-top">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <button
                                onClick={() => setActiveDossierTask(taskItem)}
                                className="text-[#0284C7] hover:underline font-medium text-left leading-snug break-words"
                              >
                                {taskItem.name}
                              </button>

                              {/* Red Overdue Badge (Matching Screenshot 398/399) */}
                              {taskItem.isOverdue && (
                                <span className="px-1.5 py-0.5 bg-[#DC3545] text-white rounded text-[10px] font-bold tracking-tight whitespace-nowrap">
                                  Overdue
                                </span>
                              )}
                            </div>

                            {/* Subtle progress bar line underneath */}
                            <div className="w-full max-w-[260px] h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
                              <div
                                className="h-full bg-slate-300 rounded-full"
                                style={{ width: `${taskItem.progress || 0}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="py-3 px-3 text-slate-600 align-top whitespace-nowrap">
                          {taskItem.category}
                        </td>

                        {/* Tags */}
                        <td className="py-3 px-3 text-slate-400 align-top">
                          {taskItem.tags && taskItem.tags.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {taskItem.tags.map((tg, idx) => (
                                <span
                                  key={idx}
                                  className="px-1.5 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px]"
                                >
                                  {tg}
                                </span>
                              ))}
                            </div>
                          ) : (
                            '-'
                          )}
                        </td>

                        {/* Due Date */}
                        <td className="py-3 px-3 text-slate-600 font-mono text-[11px] align-top whitespace-nowrap">
                          {taskItem.dueDate}
                        </td>

                        {/* Status Dropdown Pill with Caret */}
                        <td className="py-3 px-3 align-top relative">
                          <div className="relative inline-block">
                            <button
                              onClick={() =>
                                setStatusDropdownOpenId(
                                  statusDropdownOpenId === taskItem.id ? null : taskItem.id
                                )
                              }
                              className={`rounded-sm px-2 py-1 text-[11px] font-semibold flex items-center space-x-1.5 shadow-2xs transition-opacity hover:opacity-95 ${getStatusBadgeStyle(
                                taskItem.status
                              )}`}
                            >
                              <span>{taskItem.status}</span>
                              <span className="border-l border-white/30 pl-1">
                                <ChevronDown className="w-2.5 h-2.5" />
                              </span>
                            </button>

                            {/* Status Select Popover */}
                            {statusDropdownOpenId === taskItem.id && (
                              <div className="absolute left-0 top-7 z-40 w-48 bg-white rounded border border-slate-200 shadow-xl py-1 text-xs">
                                {(
                                  [
                                    'Not Started',
                                    'In Progress',
                                    'Deferred',
                                    'Waiting For Someone',
                                    'Complete'
                                  ] as TaskHubStatus[]
                                ).map((st) => (
                                  <button
                                    key={st}
                                    onClick={() => handleStatusChange(taskItem.id, st)}
                                    className={`w-full text-left px-3 py-1.5 hover:bg-slate-50 transition-colors flex items-center justify-between text-xs ${
                                      taskItem.status === st
                                        ? 'font-bold text-cyan-600 bg-cyan-50/40'
                                        : 'text-slate-700'
                                    }`}
                                  >
                                    <span>{st}</span>
                                    {taskItem.status === st && (
                                      <Check className="w-3 h-3 text-cyan-600" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        </td>

                        {/* Assigned To: either Everyone ? with + below, or Avatar circle with green status dot + blue + */}
                        <td className="py-3 px-3 align-top">
                          <div className="space-y-1">
                            {taskItem.assignedType === 'everyone' ? (
                              <div className="flex items-center space-x-1 text-slate-700">
                                <span className="text-xs">Everyone</span>
                                <HelpCircle className="w-3 h-3 text-slate-400" />
                              </div>
                            ) : (
                              <div className="flex items-center space-x-1">
                                {(taskItem.assignedAvatars && taskItem.assignedAvatars.length > 0
                                  ? taskItem.assignedAvatars
                                  : ['Lead Counsel']
                                ).map((_, avIdx) => (
                                  <div
                                    key={avIdx}
                                    className="relative w-6 h-6 rounded-full bg-slate-300 text-slate-600 flex items-center justify-center text-[10px] font-bold"
                                  >
                                    <User className="w-3.5 h-3.5 text-slate-600" />
                                    {/* Green online dot */}
                                    <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#28A745] ring-1 ring-white" />
                                  </div>
                                ))}
                              </div>
                            )}

                            {/* Blue Plus sign below */}
                            <button
                              onClick={() => setEditingTask(taskItem)}
                              title="Assign Staff / Counsel"
                              className="text-[#0D6EFD] hover:text-[#0B5ED7] font-bold text-xs flex items-center pt-0.5 leading-none"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        {/* Action Column: 4 Mini Square Buttons in Horizontal Row (Screenshot 398/399) */}
                        <td className="py-3 px-3 align-top text-center">
                          <div className="inline-flex items-center space-x-1">
                            {/* Cyan Button: View Details */}
                            <button
                              onClick={() => setActiveDossierTask(taskItem)}
                              title="View Task Details"
                              className="w-5 h-5 bg-[#00A7D0] hover:bg-[#0092B7] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Eye className="w-3 h-3" />
                            </button>

                            {/* Blue Button: Edit Task */}
                            <button
                              onClick={() => setEditingTask(taskItem)}
                              title="Edit Task"
                              className="w-5 h-5 bg-[#0D6EFD] hover:bg-[#0B5ED7] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Pencil className="w-2.5 h-2.5" />
                            </button>

                            {/* Red Button: Delete Task */}
                            <button
                              onClick={() => handleDeleteTask(taskItem.id, taskItem.name)}
                              title="Delete Task"
                              className="w-5 h-5 bg-[#DC3545] hover:bg-[#BB2D3B] text-white rounded-xs flex items-center justify-center transition-colors shadow-2xs"
                            >
                              <Trash2 className="w-2.5 h-2.5" />
                            </button>

                            {/* Green Button: Clock/Timer for billing time tracking */}
                            <button
                              onClick={() => handleToggleTaskTimer(taskItem)}
                              title={isTiming ? 'Stop Timer' : 'Record / Start Billable Timer'}
                              className={`w-5 h-5 rounded-xs flex items-center justify-center transition-colors shadow-2xs ${
                                isTiming
                                  ? 'bg-amber-500 text-white animate-pulse'
                                  : 'bg-[#28A745] hover:bg-[#218838] text-white'
                              }`}
                            >
                              <Clock className="w-2.5 h-2.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          /* ========================================================================= */
          /* VIEW 2: KANBAN BOARD VIEW */
          /* ========================================================================= */
          <div className="p-4 grid grid-cols-1 md:grid-cols-5 gap-4 overflow-x-auto min-h-[450px]">
            {(
              [
                { title: 'Not Started', color: 'border-[#0284C7] text-[#0284C7]', bg: 'bg-sky-50/50' },
                { title: 'In Progress', color: 'border-[#F97316] text-[#F97316]', bg: 'bg-orange-50/50' },
                { title: 'Deferred', color: 'border-[#00A7D0] text-[#00A7D0]', bg: 'bg-cyan-50/50' },
                { title: 'Waiting For Someone', color: 'border-[#EF4444] text-[#EF4444]', bg: 'bg-rose-50/50' },
                { title: 'Complete', color: 'border-[#10B981] text-[#10B981]', bg: 'bg-emerald-50/50' }
              ] as { title: TaskHubStatus; color: string; bg: string }[]
            ).map((col) => {
              const colTasks = tasks.filter((t) => t.status === col.title);

              return (
                <div key={col.title} className="bg-slate-50/80 rounded-lg border border-slate-200 p-3 flex flex-col">
                  <div className={`flex items-center justify-between pb-2 border-b-2 ${col.color} mb-3`}>
                    <span className="font-bold text-xs">{col.title}</span>
                    <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-white text-slate-600 font-semibold shadow-2xs">
                      {colTasks.length}
                    </span>
                  </div>

                  <div className="space-y-2 flex-1">
                    {colTasks.map((t) => (
                      <div
                        key={t.id}
                        className="bg-white p-2.5 rounded border border-slate-200 shadow-2xs hover:shadow-xs transition-shadow cursor-pointer"
                        onClick={() => setActiveDossierTask(t)}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-slate-800 text-xs line-clamp-2">
                            {t.name}
                          </span>
                          {t.isOverdue && (
                            <span className="px-1 py-0.2 bg-[#DC3545] text-white rounded text-[9px] font-bold">
                              Overdue
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1 flex items-center justify-between">
                          <span>Due: {t.dueDate}</span>
                          <span className="font-medium text-slate-500">{t.assignedType}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer & Pagination (Screenshot 398/399) */}
        <div className="p-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-600 bg-white">
          <div>
            Showing{' '}
            <span className="font-semibold text-slate-800">
              {filteredTasks.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-semibold text-slate-800">
              {Math.min(currentPage * pageSize, filteredTasks.length)}
            </span>{' '}
            of{' '}
            <span className="font-semibold text-slate-800">{filteredTasks.length}</span> Entries
          </div>

          <div className="flex items-center space-x-1">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className={`px-2.5 py-1 border rounded text-xs transition-colors ${
                currentPage === 1
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Previous
            </button>

            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                onClick={() => setCurrentPage(pageNum)}
                className={`w-7 h-7 rounded text-xs font-semibold flex items-center justify-center transition-colors ${
                  currentPage === pageNum
                    ? 'bg-[#0D6EFD] text-white shadow-2xs'
                    : 'border border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages || totalPages === 0}
              className={`px-2.5 py-1 border rounded text-xs transition-colors ${
                currentPage === totalPages || totalPages === 0
                  ? 'border-slate-200 text-slate-300 cursor-not-allowed bg-slate-50'
                  : 'border-slate-300 text-slate-700 hover:bg-slate-100'
              }`}
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 6. SYSTEM FOOTER (Screenshot 398/399) */}
      {/* ========================================================================= */}
      <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 border-t border-slate-200/80">
        <div>
          <span>© </span>
          <span className="text-[#0284C7] font-semibold hover:underline cursor-pointer">
            Law Firm Hub Pro ERP
          </span>
          <span>. All rights reserved.</span>
        </div>
        <div className="font-mono text-slate-400 mt-1 sm:mt-0">
          Version 6.0.4
        </div>
      </div>

      {/* Floating Chat Bubble Widget (Screenshot 398/399 bottom right) */}
      <div className="fixed bottom-5 right-5 z-40">
        <button
          onClick={() => setShowChatWidget(!showChatWidget)}
          title="Law Firm Hub Assistant"
          className="w-11 h-11 rounded-lg bg-[#00A7D0] hover:bg-[#008DAF] text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
        >
          <MessageSquare className="w-5 h-5" />
        </button>

        {showChatWidget && (
          <div className="absolute right-0 bottom-14 w-80 bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden text-xs animate-scale-in">
            <div className="bg-[#00A7D0] text-white p-3 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Briefcase className="w-4 h-4" />
                <span className="font-bold">Task & Deadline Assistant</span>
              </div>
              <button onClick={() => setShowChatWidget(false)} className="text-white/80 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3.5 space-y-3 bg-slate-50 min-h-[160px]">
              <div className="bg-white p-2.5 rounded-lg border border-slate-200 text-slate-700 shadow-2xs leading-relaxed">
                You currently have <strong>{tasks.filter((t) => t.isOverdue).length} overdue tasks</strong> requiring urgent compliance.
              </div>
              <div className="text-[11px] text-slate-500 font-medium">Quick Filter:</div>
              <div className="flex flex-col space-y-1.5">
                <button
                  onClick={() => {
                    setSelectedStatusFilter('Not Started');
                    setShowChatWidget(false);
                  }}
                  className="text-left px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-cyan-50 hover:text-cyan-700 transition-colors"
                >
                  Show 14 Not Started Tasks
                </button>
                <button
                  onClick={() => {
                    setSelectedStatusFilter('Waiting For Someone');
                    setShowChatWidget(false);
                  }}
                  className="text-left px-2.5 py-1.5 bg-white border border-slate-200 rounded text-slate-700 hover:bg-cyan-50 hover:text-cyan-700 transition-colors"
                >
                  Filter Client Onboarding Tasks
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* 7. MODALS */}
      {/* ========================================================================= */}

      {/* A. NEW TASK MODAL */}
      {showNewTaskModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Register New Task</h3>
              <button
                onClick={() => {
                  setShowNewTaskModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-4 space-y-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Task Name / Milestone *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. File Affidavit of Service"
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs focus:border-cyan-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Category</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="-">-</option>
                    <option value="Mentions">Mentions</option>
                    <option value="Pleadings">Pleadings</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Registry">Registry</option>
                    <option value="Finance">Finance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Due Date</label>
                  <input
                    type="text"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={newTaskStatus}
                    onChange={(e) => setNewTaskStatus(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Deferred">Deferred</option>
                    <option value="Waiting For Someone">Waiting For Someone</option>
                    <option value="Complete">Complete</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Assigned To</label>
                  <select
                    value={newTaskAssignedType}
                    onChange={(e) => setNewTaskAssignedType(e.target.value as any)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="lawyers">Designated Counsel</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 font-medium mb-1">Linked Court Docket / Matter</label>
                <input
                  type="text"
                  placeholder="e.g. Ann v Njoroge (ELC/210/2025)"
                  value={newTaskMatter}
                  onChange={(e) => setNewTaskMatter(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                />
              </div>

              <div className="pt-3 border-t flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowNewTaskModal(false);
                    setActiveSubTab('all');
                  }}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* B. IMPORT TASKS MODAL */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <UploadCloud className="w-4 h-4 text-cyan-700" />
                <h3 className="font-bold text-slate-900 text-sm">Import Tasks CSV</h3>
              </div>
              <button
                onClick={() => {
                  setShowImportModal(false);
                  setActiveSubTab('all');
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-center">
              <div className="border-2 border-dashed border-slate-300 rounded-lg p-6 bg-slate-50 hover:bg-slate-100/70 transition-colors cursor-pointer">
                <FileSpreadsheet className="w-10 h-10 text-cyan-600 mx-auto mb-2" />
                <p className="font-medium text-slate-700">Drag & Drop your Task CSV file</p>
                <p className="text-[11px] text-slate-400 mt-1">Columns: Task Name, Category, Due Date, Status</p>
                <button
                  onClick={() => {
                    triggerToast('Sample CSV template loaded: 4 tasks staged');
                    setShowImportModal(false);
                    setActiveSubTab('all');
                  }}
                  className="mt-3 px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-semibold"
                >
                  Select File from Computer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* C. EDIT TASK MODAL */}
      {editingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Edit Task: {editingTask.name}</h3>
              <button onClick={() => setEditingTask(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveEditTask} className="p-4 space-y-3">
              <div>
                <label className="block text-slate-700 font-medium mb-1">Task Name</label>
                <input
                  type="text"
                  value={editingTask.name}
                  onChange={(e) => setEditingTask({ ...editingTask, name: e.target.value })}
                  className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Category</label>
                  <input
                    type="text"
                    value={editingTask.category}
                    onChange={(e) => setEditingTask({ ...editingTask, category: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Due Date</label>
                  <input
                    type="text"
                    value={editingTask.dueDate}
                    onChange={(e) => setEditingTask({ ...editingTask, dueDate: e.target.value })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Status</label>
                  <select
                    value={editingTask.status}
                    onChange={(e) => setEditingTask({ ...editingTask, status: e.target.value as any })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="Not Started">Not Started</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Deferred">Deferred</option>
                    <option value="Waiting For Someone">Waiting For Someone</option>
                    <option value="Complete">Complete</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">Overdue Flag</label>
                  <select
                    value={editingTask.isOverdue ? 'yes' : 'no'}
                    onChange={(e) => setEditingTask({ ...editingTask, isOverdue: e.target.value === 'yes' })}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded text-slate-800 text-xs"
                  >
                    <option value="yes">Yes (Show Red Overdue badge)</option>
                    <option value="no">No</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t flex items-center justify-end space-x-2">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* D. TASK DETAILS DOSSIER */}
      {activeDossierTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden text-xs">
            <div className="bg-[#EBF5F7] px-4 py-3 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Briefcase className="w-4 h-4 text-cyan-700" />
                <h3 className="font-bold text-slate-900 text-sm">{activeDossierTask.name}</h3>
              </div>
              <button onClick={() => setActiveDossierTask(null)} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded border border-slate-200">
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Category</span>
                  <div className="font-medium text-slate-800">{activeDossierTask.category}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Due Date</span>
                  <div className="font-mono text-slate-800 font-medium">{activeDossierTask.dueDate}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Current Status</span>
                  <div className="font-semibold text-cyan-700">{activeDossierTask.status}</div>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Recorded Time</span>
                  <div className="font-mono text-slate-800">{activeDossierTask.timeSpentMinutes || 0} mins</div>
                </div>
              </div>

              {activeDossierTask.description && (
                <div className="p-3 bg-slate-50 rounded border border-slate-200">
                  <span className="text-[10px] text-slate-400 font-semibold uppercase">Instructions</span>
                  <p className="text-slate-700 mt-1 leading-relaxed">{activeDossierTask.description}</p>
                </div>
              )}

              <div className="flex items-center justify-end space-x-2 pt-2">
                <button
                  onClick={() => {
                    handleToggleTaskTimer(activeDossierTask);
                    setActiveDossierTask(null);
                  }}
                  className="px-3 py-1.5 bg-[#28A745] hover:bg-[#218838] text-white rounded font-medium flex items-center space-x-1"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Start Task Timer</span>
                </button>
                <button
                  onClick={() => setActiveDossierTask(null)}
                  className="px-3 py-1.5 border border-slate-300 text-slate-700 rounded hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* E. TIMER ACTIVE MODAL */}
      {showTimerModal && timingTask && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full p-5 text-center text-xs space-y-3 animate-scale-in">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto animate-pulse">
              <Clock className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-slate-900 text-sm">Billable Time Tracking Active</h3>
            <p className="text-slate-500">{timingTask.name}</p>
            <div className="text-3xl font-mono font-bold text-slate-800 py-2">
              {formatTimer(activeTimerSeconds)}
            </div>
            <div className="flex items-center justify-center space-x-2 pt-2">
              <button
                onClick={() => setShowTimerModal(false)}
                className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
              >
                Keep Running in Background
              </button>
              <button
                onClick={() => {
                  handleToggleTaskTimer(timingTask);
                  setShowTimerModal(false);
                }}
                className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded font-bold"
              >
                Stop & Record
              </button>
            </div>
          </div>
        </div>
      )}

      {/* F. PRINT PREVIEW MODAL */}
      {showPrintModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-3xl w-full p-6 text-xs space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base">{tenant.firmName} - Tasks & Docket Fixtures</h3>
                <div className="text-slate-500 text-xs">Official Task Schedule • Generated {new Date().toLocaleDateString()}</div>
              </div>
              <button onClick={() => setShowPrintModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="border border-slate-200 rounded overflow-hidden">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-100 font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-2">#</th>
                    <th className="p-2">Task Name</th>
                    <th className="p-2">Category</th>
                    <th className="p-2">Due Date</th>
                    <th className="p-2">Status</th>
                    <th className="p-2">Assigned</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTasks.map((t, i) => (
                    <tr key={t.id}>
                      <td className="p-2 font-mono text-slate-400">{i + 1}</td>
                      <td className="p-2 font-medium text-slate-900">{t.name}</td>
                      <td className="p-2 text-slate-600">{t.category}</td>
                      <td className="p-2 font-mono text-slate-600">{t.dueDate}</td>
                      <td className="p-2 font-semibold text-slate-800">{t.status}</td>
                      <td className="p-2 text-slate-600">{t.assignedType}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex items-center justify-between pt-2">
              <div className="text-[11px] text-slate-400">Total {filteredTasks.length} tasks</div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowPrintModal(false)}
                  className="px-3 py-1.5 border border-slate-300 rounded text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    window.print();
                    setShowPrintModal(false);
                  }}
                  className="px-4 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded font-bold flex items-center space-x-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Send to Printer</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
