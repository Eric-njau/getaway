import React, { useState, useMemo } from 'react';
import {
  CheckSquare,
  Calendar as CalendarIcon,
  FolderKanban,
  Search,
  Plus,
  Filter,
  AlertTriangle,
  Clock,
  MapPin,
  Gavel,
  UserCheck,
  Scale,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Eye,
  CheckCircle2,
  XCircle,
  MoreVertical,
  Building,
  Users,
  FileText,
  ArrowUpRight,
  Sparkles,
  ExternalLink,
  ChevronDown,
  Check,
  Layers,
  ListTodo,
  AlertCircle
} from 'lucide-react';
import { Tenant, Matter, User, CaseTask, CalendarEvent } from '../types';
import { MOCK_CASE_TASKS, MOCK_CALENDAR_EVENTS } from '../data/mockCaseManagement';
import { TaskHubItem, INITIAL_TASKS_DATA, TaskHubStatus } from '../data/mockTaskHubData';
import { ConflictSearchEngine } from './ConflictSearchEngine';
import { CaseHubTableView } from './CaseHubTableView';
import { TaskHubTableView } from './TaskHubTableView';

// Date parser to safely parse MM.DD.YYYY, YYYY-MM-DD, or MM/DD/YYYY to YYYY-MM-DD
export function parseTaskDueDateToISO(dueDateStr?: string): string | null {
  if (!dueDateStr) return null;
  const trimmed = dueDateStr.trim();
  if (trimmed.includes('.')) {
    const parts = trimmed.split('.');
    if (parts.length === 3) {
      return `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
    }
  }
  if (trimmed.includes('/')) {
    const parts = trimmed.split('/');
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else {
        return `${parts[2]}-${parts[0].padStart(2, '0')}-${parts[1].padStart(2, '0')}`;
      }
    }
  }
  if (trimmed.includes('-')) {
    const parts = trimmed.split('-');
    if (parts.length === 3 && parts[0].length === 4) {
      return trimmed;
    }
  }
  return null;
}

export type CaseManagementTab = 'cases' | 'tasks' | 'calendar' | 'matters' | 'conflicts';

interface CaseManagementSuiteProps {
  tenant: Tenant;
  currentUser: User;
  matters: Matter[];
  selectedMatter: Matter | null;
  onSelectMatter: (matter: Matter) => void;
  onOpenNewMatterModal: () => void;
  onClearConflict: (matterId: string, partnerNotes?: string) => void;
  activeSubTab?: CaseManagementTab;
  onSubTabChange?: (tab: CaseManagementTab) => void;
}

export const CaseManagementSuite: React.FC<CaseManagementSuiteProps> = ({
  tenant,
  currentUser,
  matters,
  selectedMatter,
  onSelectMatter,
  onOpenNewMatterModal,
  onClearConflict,
  activeSubTab = 'cases',
  onSubTabChange,
}) => {
  const [currentTab, setCurrentTab] = useState<CaseManagementTab>(activeSubTab);

  // Sync internal state when prop changes
  React.useEffect(() => {
    if (activeSubTab) {
      setCurrentTab(activeSubTab);
    }
  }, [activeSubTab]);

  const handleTabClick = (tab: CaseManagementTab) => {
    setCurrentTab(tab);
    if (onSubTabChange) {
      onSubTabChange(tab);
    }
  };

  // State for Tasks
  const [tasks, setTasks] = useState<CaseTask[]>(MOCK_CASE_TASKS);
  const [taskFilterStatus, setTaskFilterStatus] = useState<string>('ALL');
  const [taskFilterPriority, setTaskFilterPriority] = useState<string>('ALL');
  const [taskSearchQuery, setTaskSearchQuery] = useState('');
  const [showNewTaskModal, setShowNewTaskModal] = useState(false);

  // New Task Form State
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskMatterId, setNewTaskMatterId] = useState(matters[0]?.id || '');
  const [newTaskDueDate, setNewTaskDueDate] = useState('2026-09-25');
  const [newTaskPriority, setNewTaskPriority] = useState<'Urgent' | 'High' | 'Medium' | 'Low'>('High');
  const [newTaskCategory, setNewTaskCategory] = useState<'Court Filing' | 'Discovery' | 'Client Meeting' | 'Document Prep' | 'Hearing Prep' | 'Billing'>('Court Filing');
  const [newTaskAssignee, setNewTaskAssignee] = useState(currentUser.name);
  const [newTaskDescription, setNewTaskDescription] = useState('');

  // State for Tasks Hub (integrated with Calendar)
  const [taskHubItems, setTaskHubItems] = useState<TaskHubItem[]>(INITIAL_TASKS_DATA);
  const [calendarSourceFilter, setCalendarSourceFilter] = useState<'all' | 'hearings' | 'tasks'>('all');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncedTime, setLastSyncedTime] = useState<string>('Live auto-sync active');
  const [syncToastMessage, setSyncToastMessage] = useState<string | null>(null);

  // State for Calendar
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(MOCK_CALENDAR_EVENTS);
  const [calendarViewMode, setCalendarViewMode] = useState<'month' | 'agenda'>('month');
  const [calendarSelectedDate, setCalendarSelectedDate] = useState<string>('2026-09-22');
  const [calendarCurrentMonth, setCalendarCurrentMonth] = useState(8); // September (0-indexed: 8)
  const [calendarCurrentYear, setCalendarCurrentYear] = useState(2026);
  const [selectedEventForModal, setSelectedEventForModal] = useState<CalendarEvent | null>(null);
  const [showNewEventModal, setShowNewEventModal] = useState(false);

  // New Event Form State
  const [newEventScheduleType, setNewEventScheduleType] = useState<'hearing' | 'task'>('hearing');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventMatterId, setNewEventMatterId] = useState(matters[0]?.id || '');
  const [newEventDate, setNewEventDate] = useState('2026-09-22');
  const [newEventTime, setNewEventTime] = useState('09:30');
  const [newEventLocation, setNewEventLocation] = useState('Milimani Law Courts, Nairobi');
  const [newEventJudge, setNewEventJudge] = useState('Hon. Justice M. Ngugi');
  const [newEventCourtroom, setNewEventCourtroom] = useState('Courtroom 4B');
  const [newEventType, setNewEventType] = useState<'Hearing' | 'Mention' | 'Trial' | 'Mediation' | 'Filing Deadline' | 'Client Conference' | 'Deposition'>('Hearing');
  const [newEventTaskCategory, setNewEventTaskCategory] = useState('Pleadings');
  const [newEventPriority, setNewEventPriority] = useState<'Normal' | 'Urgent'>('Normal');
  const [newEventAssignee, setNewEventAssignee] = useState(currentUser.name);
  const [newEventNotes, setNewEventNotes] = useState('');

  // Create task from standard task modal
  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const linkedMatter = matters.find((m) => m.id === newTaskMatterId);
    const parts = newTaskDueDate.split('-');
    const formattedDueDate = parts.length === 3 ? `${parts[1]}.${parts[2]}.${parts[0]}` : newTaskDueDate;

    const newTask: TaskHubItem = {
      id: `task-${Date.now()}`,
      name: newTaskTitle.trim(),
      category: newTaskCategory,
      tags: newTaskPriority === 'Urgent' ? ['Urgent'] : [],
      dueDate: formattedDueDate,
      status: 'Not Started',
      isOverdue: false,
      assignedType: 'everyone',
      progress: 0,
      matterName: linkedMatter?.title || 'General Litigation Matter',
      matterDocket: linkedMatter?.matterNumber || 'GEN/TASK/2026',
      description: newTaskDescription,
      timeSpentMinutes: 0,
    };

    setTaskHubItems((prev) => [newTask, ...prev]);
    setShowNewTaskModal(false);
    setNewTaskTitle('');
    setNewTaskDescription('');
    setSyncToastMessage(`Created task "${newTask.name}" and synced with Calendar!`);
    setTimeout(() => setSyncToastMessage(null), 3500);
  };

  // State for Cases
  const [caseSearchQuery, setCaseSearchQuery] = useState('');
  const [casePracticeAreaFilter, setCasePracticeAreaFilter] = useState('ALL');
  const [selectedCaseDetail, setSelectedCaseDetail] = useState<Matter | null>(selectedMatter || matters[0] || null);

  // State for Matters view
  const [matterSearchQuery, setMatterSearchQuery] = useState('');
  const [matterAreaFilter, setMatterAreaFilter] = useState('ALL');

  // Trigger manual re-sync animation & notification
  const handleTriggerSyncNow = () => {
    setIsSyncing(true);
    setTimeout(() => {
      setIsSyncing(false);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setLastSyncedTime(`Synced at ${timeStr}`);
      setSyncToastMessage(`⚡ Synchronized ${taskHubItems.length} active litigation tasks with the Court Calendar.`);
      setTimeout(() => setSyncToastMessage(null), 3500);
    }, 600);
  };

  // Quick toggle task completion directly from calendar
  const handleToggleTaskStatusFromCalendar = (taskId: string) => {
    let newStatusStr = '';
    setTaskHubItems((prev) =>
      prev.map((t) => {
        if (t.id === taskId) {
          const nextStatus: TaskHubStatus = t.status === 'Complete' ? 'In Progress' : 'Complete';
          newStatusStr = nextStatus;
          return {
            ...t,
            status: nextStatus,
            progress: nextStatus === 'Complete' ? 100 : 50,
            isOverdue: nextStatus === 'Complete' ? false : t.isOverdue,
          };
        }
        return t;
      })
    );

    // If modal is currently inspecting this task, keep it in sync
    if (selectedEventForModal && selectedEventForModal.taskId === taskId) {
      setSelectedEventForModal((prev) =>
        prev
          ? {
              ...prev,
              taskStatus: (prev.taskStatus === 'Complete' ? 'In Progress' : 'Complete') as TaskHubStatus,
              taskProgress: prev.taskStatus === 'Complete' ? 50 : 100,
            }
          : null
      );
    }

    setSyncToastMessage(`Task updated to "${newStatusStr}"! Both Calendar & Tasks Hub synchronized.`);
    setTimeout(() => setSyncToastMessage(null), 3000);
  };

  // Add Calendar Event or Task Deadline
  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;

    const linkedMatter = matters.find((m) => m.id === newEventMatterId);

    if (newEventScheduleType === 'task') {
      const parts = newEventDate.split('-');
      const formattedDueDate = parts.length === 3 ? `${parts[1]}.${parts[2]}.${parts[0]}` : newEventDate;
      const newTask: TaskHubItem = {
        id: `task-${Date.now()}`,
        name: newEventTitle.trim(),
        category: newEventTaskCategory || 'Pleadings',
        tags: newEventPriority === 'Urgent' ? ['Urgent'] : [],
        dueDate: formattedDueDate,
        status: 'Not Started',
        isOverdue: false,
        assignedType: 'everyone',
        progress: 0,
        matterName: linkedMatter?.title || 'General Litigation Matter',
        matterDocket: linkedMatter?.matterNumber || 'GEN/TASK/2026',
        description: newEventNotes,
        timeSpentMinutes: 0
      };

      setTaskHubItems((prev) => [newTask, ...prev]);
      setShowNewEventModal(false);
      setNewEventTitle('');
      setNewEventNotes('');
      setSyncToastMessage(`Created task "${newTask.name}" and synchronized to ${newEventDate}!`);
      setTimeout(() => setSyncToastMessage(null), 3500);
      return;
    }

    const newEv: CalendarEvent = {
      id: `cal_${Date.now()}`,
      tenantId: tenant.id,
      matterId: newEventMatterId,
      matterNumber: linkedMatter?.matterNumber,
      matterTitle: linkedMatter?.title,
      title: newEventTitle,
      date: newEventDate,
      time: newEventTime,
      duration: '1h 00m',
      location: newEventLocation,
      judge: newEventJudge,
      courtroom: newEventCourtroom,
      type: newEventType,
      attendees: [currentUser.name, 'Client Representative'],
      notes: newEventNotes,
      isUrgent: newEventType === 'Hearing' || newEventType === 'Trial' || newEventType === 'Filing Deadline',
    };

    setCalendarEvents([...calendarEvents, newEv]);
    setNewEventTitle('');
    setNewEventNotes('');
    setShowNewEventModal(false);
    setSyncToastMessage(`Scheduled court appearance "${newEv.title}" on ${newEv.date}`);
    setTimeout(() => setSyncToastMessage(null), 3500);
  };

  // Convert taskHubItems into calendar-compatible events
  const syncedTaskCalendarEvents: CalendarEvent[] = useMemo(() => {
    return taskHubItems.map((task) => {
      const isoDate = parseTaskDueDateToISO(task.dueDate) || '2026-09-22';
      return {
        id: `task_cal_${task.id}`,
        tenantId: tenant.id,
        matterTitle: task.matterName || 'General Litigation Matter',
        matterNumber: task.matterDocket || 'GEN-TASK',
        title: task.name,
        date: isoDate,
        time: '09:00',
        duration: task.timeSpentMinutes ? `${task.timeSpentMinutes}m recorded` : 'Deadline',
        location: task.category && task.category !== '-' ? `Task: ${task.category}` : 'Litigation Registry / Office',
        type: 'Task Deadline' as const,
        attendees: task.assignedAvatars && task.assignedAvatars.length > 0
          ? task.assignedAvatars
          : [task.assignedType === 'lawyers' ? 'Assigned Counsel' : 'All Firm Staff'],
        notes: task.description || `Status: ${task.status} • Category: ${task.category}`,
        isUrgent: task.isOverdue || task.tags.includes('Urgent'),
        isTask: true,
        taskId: task.id,
        taskStatus: task.status,
        taskCategory: task.category,
        taskPriority: task.tags.includes('Urgent') ? 'Urgent' : 'Normal',
        taskOverdue: task.isOverdue,
        taskProgress: task.progress,
      };
    });
  }, [taskHubItems, tenant.id]);

  // Merged calendar events with filtering applied
  const mergedCalendarEvents: CalendarEvent[] = useMemo(() => {
    if (calendarSourceFilter === 'hearings') {
      return calendarEvents;
    }
    if (calendarSourceFilter === 'tasks') {
      return syncedTaskCalendarEvents;
    }
    return [...calendarEvents, ...syncedTaskCalendarEvents];
  }, [calendarEvents, syncedTaskCalendarEvents, calendarSourceFilter]);

  // Filtered Tasks
  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      const matchSearch =
        t.title.toLowerCase().includes(taskSearchQuery.toLowerCase()) ||
        t.matterTitle.toLowerCase().includes(taskSearchQuery.toLowerCase()) ||
        t.assignedTo.toLowerCase().includes(taskSearchQuery.toLowerCase());
      const matchStatus = taskFilterStatus === 'ALL' || t.status === taskFilterStatus;
      const matchPriority = taskFilterPriority === 'ALL' || t.priority === taskFilterPriority;
      return matchSearch && matchStatus && matchPriority;
    });
  }, [tasks, taskSearchQuery, taskFilterStatus, taskFilterPriority]);

  // Filtered Cases
  const filteredCases = useMemo(() => {
    return matters.filter((m) => {
      const q = caseSearchQuery.toLowerCase();
      const matchesSearch =
        m.matterNumber.toLowerCase().includes(q) ||
        m.title.toLowerCase().includes(q) ||
        m.clientName.toLowerCase().includes(q) ||
        (m.customFields?.court_docket_no && String(m.customFields.court_docket_no).toLowerCase().includes(q));
      const matchesArea = casePracticeAreaFilter === 'ALL' || m.practiceArea === casePracticeAreaFilter;
      return matchesSearch && matchesArea;
    });
  }, [matters, caseSearchQuery, casePracticeAreaFilter]);

  // Distinct Practice Areas
  const practiceAreas = useMemo(() => {
    return ['ALL', ...Array.from(new Set(matters.map((m) => m.practiceArea)))];
  }, [matters]);

  // Calendar calculations
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const daysInCurrentMonth = new Date(calendarCurrentYear, calendarCurrentMonth + 1, 0).getDate();
  const firstDayWeekday = new Date(calendarCurrentYear, calendarCurrentMonth, 1).getDay(); // 0 is Sunday

  const prevMonth = () => {
    if (calendarCurrentMonth === 0) {
      setCalendarCurrentMonth(11);
      setCalendarCurrentYear(calendarCurrentYear - 1);
    } else {
      setCalendarCurrentMonth(calendarCurrentMonth - 1);
    }
  };

  const nextMonth = () => {
    if (calendarCurrentMonth === 11) {
      setCalendarCurrentMonth(0);
      setCalendarCurrentYear(calendarCurrentYear + 1);
    } else {
      setCalendarCurrentMonth(calendarCurrentMonth + 1);
    }
  };

  // Events for selected date (combines both Court Appearances and Synced Task Deadlines)
  const eventsForSelectedDate = useMemo(() => {
    return mergedCalendarEvents.filter((ev) => ev.date === calendarSelectedDate);
  }, [mergedCalendarEvents, calendarSelectedDate]);

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* ========================================================================= */}
      {/* 1. CASES SUB-VIEW (1:1 Exact Match to Law Firm Hub Pro ERP Screenshot 396/397) */}
      {/* ========================================================================= */}
      {currentTab === 'cases' && (
        <CaseHubTableView
          tenant={tenant}
          currentUser={currentUser}
          onOpenNewCaseModal={onOpenNewMatterModal}
          onSelectCaseForDossier={(caseItem) => {
            const matched = matters.find(
              (m) =>
                m.title.toLowerCase() === caseItem.name.toLowerCase() ||
                m.clientName.toLowerCase() === caseItem.client.toLowerCase()
            );
            if (matched) {
              onSelectMatter(matched);
            }
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* 2. TASKS SUB-VIEW (Screenshot 398 and 399) */}
      {/* ========================================================================= */}
      {currentTab === 'tasks' && (
        <TaskHubTableView
          tenant={tenant}
          currentUser={currentUser}
          tasks={taskHubItems}
          onTasksChange={setTaskHubItems}
          onOpenNewTaskModal={() => {
            setNewEventScheduleType('task');
            setShowNewEventModal(true);
          }}
        />
      )}

      {/* ========================================================================= */}
      {/* 3. CALENDAR SUB-VIEW (Synchronized with Tasks Hub) */}
      {/* ========================================================================= */}
      {currentTab === 'calendar' && (
        <div className="space-y-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          {/* Sync Toast Notification */}
          {syncToastMessage && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between shadow-xs animate-in fade-in duration-200">
              <div className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-600" />
                <span className="font-semibold">{syncToastMessage}</span>
              </div>
              <button
                onClick={() => setSyncToastMessage(null)}
                className="text-emerald-600 hover:text-emerald-900"
              >
                ✕
              </button>
            </div>
          )}

          {/* Sync Status Banner & Schedule Controls */}
          <div className="bg-white border border-slate-200 p-4 rounded-xl flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-xs">
            {/* Left: Navigation and Date Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-1 bg-slate-50 border border-slate-200 rounded-xl p-1">
                <button
                  onClick={prevMonth}
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-3 text-xs font-bold text-slate-900 min-w-[140px] text-center font-mono">
                  {monthNames[calendarCurrentMonth]} {calendarCurrentYear}
                </div>
                <button
                  onClick={nextMonth}
                  className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg transition-colors"
                  title="Next Month"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                onClick={() => {
                  setCalendarCurrentMonth(8); // Sept
                  setCalendarCurrentYear(2026);
                  setCalendarSelectedDate('2026-09-22');
                }}
                className="px-2.5 py-1.5 text-xs text-blue-600 hover:bg-blue-50 rounded-lg border border-blue-200 transition-colors font-semibold bg-white"
              >
                Today
              </button>
            </div>

            {/* Right: Source Filter & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter by Type */}
              <div className="bg-slate-50 border border-slate-200 p-1 rounded-xl flex items-center space-x-1 text-xs">
                <button
                  onClick={() => setCalendarSourceFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'all'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  All ({calendarEvents.length + syncedTaskCalendarEvents.length})
                </button>
                <button
                  onClick={() => setCalendarSourceFilter('hearings')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'hearings'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  Hearings ({calendarEvents.length})
                </button>
                <button
                  onClick={() => setCalendarSourceFilter('tasks')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'tasks'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  Tasks ({syncedTaskCalendarEvents.length})
                </button>
              </div>

              {/* View Mode Switcher */}
              <div className="bg-slate-50 border border-slate-200 p-1 rounded-xl flex items-center space-x-1 text-xs">
                <button
                  onClick={() => setCalendarViewMode('month')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarViewMode === 'month'
                      ? 'bg-white text-blue-600 border border-slate-200 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setCalendarViewMode('agenda')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarViewMode === 'agenda'
                      ? 'bg-white text-blue-600 border border-slate-200 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white'
                  }`}
                >
                  Agenda
                </button>
              </div>

              {/* Add Buttons */}
              <button
                onClick={() => {
                  setNewEventScheduleType('task');
                  setNewEventDate(calendarSelectedDate);
                  setShowNewEventModal(true);
                }}
                className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Task Deadline</span>
              </button>

              <button
                onClick={() => {
                  setNewEventScheduleType('hearing');
                  setNewEventDate(calendarSelectedDate);
                  setShowNewEventModal(true);
                }}
                className="flex items-center space-x-1 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Court Hearing</span>
              </button>
            </div>
          </div>

          {calendarViewMode === 'month' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Monthly Grid */}
              <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
                {/* Days of week */}
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-500 mb-2 uppercase tracking-wider">
                  <div>Sun</div>
                  <div>Mon</div>
                  <div>Tue</div>
                  <div>Wed</div>
                  <div>Thu</div>
                  <div>Fri</div>
                  <div>Sat</div>
                </div>

                {/* Calendar Days Matrix */}
                <div className="grid grid-cols-7 gap-1">
                  {/* Empty cells for preceding days */}
                  {Array.from({ length: firstDayWeekday }).map((_, i) => (
                    <div
                      key={`empty-${i}`}
                      className="h-24 bg-slate-50/60 border border-slate-100 rounded-xl p-1 text-slate-300 text-xs"
                    />
                  ))}

                  {/* Day cells */}
                  {Array.from({ length: daysInCurrentMonth }).map((_, i) => {
                    const dayNum = i + 1;
                    const dateStr = `${calendarCurrentYear}-${String(calendarCurrentMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
                    const dayEvents = mergedCalendarEvents.filter((ev) => ev.date === dateStr);
                    const isSelected = calendarSelectedDate === dateStr;
                    const hasHearing = dayEvents.some((ev) => !ev.isTask);
                    const hasTask = dayEvents.some((ev) => ev.isTask);

                    return (
                      <div
                        key={dateStr}
                        onClick={() => setCalendarSelectedDate(dateStr)}
                        className={`h-24 p-1.5 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                          isSelected
                            ? 'bg-blue-50/80 border-2 border-blue-600 shadow-xs ring-2 ring-blue-500/20'
                            : 'bg-white border-slate-200 hover:border-slate-400 hover:bg-slate-50/40'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-mono font-bold ${
                              isSelected
                                ? 'text-blue-700'
                                : dayEvents.length > 0
                                ? 'text-slate-900'
                                : 'text-slate-500'
                            }`}
                          >
                            {dayNum}
                          </span>
                          <div className="flex items-center space-x-1">
                            {hasHearing && (
                              <span className="w-1.5 h-1.5 rounded-full bg-blue-500" title="Court Hearing" />
                            )}
                            {hasTask && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" title="Synced Task Deadline" />
                            )}
                          </div>
                        </div>

                        {/* Events Chips in Day */}
                        <div className="space-y-1 overflow-hidden">
                          {dayEvents.slice(0, 2).map((ev) => {
                            if (ev.isTask) {
                              const isDone = ev.taskStatus === 'Complete';
                              const isOverdue = ev.taskOverdue;
                              return (
                                <div
                                  key={ev.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedEventForModal(ev);
                                  }}
                                  className={`text-[9px] px-1 py-0.5 rounded truncate font-medium flex items-center space-x-1 ${
                                    isDone
                                      ? 'bg-slate-100 text-slate-500 line-through border border-slate-200'
                                      : isOverdue
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold'
                                      : 'bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold'
                                  }`}
                                  title={`Task: ${ev.title} (${ev.taskStatus})`}
                                >
                                  <span className="text-[8px] font-bold">
                                    {isDone ? '✓' : isOverdue ? '!' : '•'}
                                  </span>
                                  <span className="truncate">{ev.title}</span>
                                </div>
                              );
                            }

                            return (
                              <div
                                key={ev.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedEventForModal(ev);
                                }}
                                className={`text-[9px] px-1 py-0.5 rounded truncate font-medium ${
                                  ev.type === 'Hearing'
                                    ? 'bg-rose-50 text-rose-700 border border-rose-200 font-semibold'
                                    : ev.type === 'Trial'
                                    ? 'bg-amber-50 text-amber-800 border border-amber-200 font-semibold'
                                    : ev.type === 'Mediation'
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200 font-semibold'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200 font-semibold'
                                }`}
                                title={`${ev.time} ${ev.type}: ${ev.title}`}
                              >
                                {ev.time} {ev.title}
                              </div>
                            );
                          })}
                          {dayEvents.length > 2 && (
                            <div className="text-[8px] text-slate-500 text-center font-mono">
                              +{dayEvents.length - 2} more
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Right Col: Selected Date Schedule (Court Hearings + Synced Tasks) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
                <div className="border-b border-slate-200 pb-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-blue-600 uppercase font-bold tracking-wider">
                      Selected Day Schedule
                    </div>
                    <div className="text-base font-bold text-slate-900 mt-0.5">
                      {calendarSelectedDate}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-mono font-bold">
                      {eventsForSelectedDate.length} item{eventsForSelectedDate.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {eventsForSelectedDate.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-xl border border-slate-200">
                    <CalendarDays className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                    <p className="text-xs text-slate-500 font-medium">
                      No court appearances or task deadlines scheduled on this date.
                    </p>
                    <div className="mt-4 flex items-center justify-center space-x-2">
                      <button
                        onClick={() => {
                          setNewEventScheduleType('task');
                          setNewEventDate(calendarSelectedDate);
                          setShowNewEventModal(true);
                        }}
                        className="px-2.5 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-lg text-xs font-semibold border border-emerald-200 transition-colors"
                      >
                        + Add Task
                      </button>
                      <button
                        onClick={() => {
                          setNewEventScheduleType('hearing');
                          setNewEventDate(calendarSelectedDate);
                          setShowNewEventModal(true);
                        }}
                        className="px-2.5 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg text-xs font-semibold border border-blue-200 transition-colors"
                      >
                        + Schedule Court
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[580px] overflow-y-auto pr-1">
                    {/* Court Appearances on this Day */}
                    {eventsForSelectedDate.filter((ev) => !ev.isTask).length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[10px] uppercase font-bold text-slate-500 tracking-wider flex items-center space-x-1.5">
                          <Gavel className="w-3 h-3 text-blue-600" />
                          <span>Court Proceedings ({eventsForSelectedDate.filter((ev) => !ev.isTask).length})</span>
                        </div>
                        {eventsForSelectedDate
                          .filter((ev) => !ev.isTask)
                          .map((ev) => (
                            <div
                              key={ev.id}
                              onClick={() => setSelectedEventForModal(ev)}
                              className="p-3.5 bg-white border border-slate-200 hover:border-blue-400 rounded-xl cursor-pointer transition-colors shadow-2xs space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                                    ev.type === 'Hearing'
                                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                      : ev.type === 'Trial'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                                  }`}
                                >
                                  {ev.type}
                                </span>
                                <span className="text-xs font-mono text-blue-600 font-bold">
                                  {ev.time} ({ev.duration})
                                </span>
                              </div>

                              <div className="font-bold text-slate-900 text-xs leading-snug">
                                {ev.title}
                              </div>

                              {ev.matterTitle && (
                                <div className="text-[11px] text-slate-500 truncate">
                                  Matter: <span className="text-slate-800 font-medium">{ev.matterTitle}</span>
                                </div>
                              )}

                              <div className="text-[11px] text-slate-500 flex items-center space-x-1.5">
                                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                                <span className="truncate">{ev.location} • {ev.courtroom}</span>
                              </div>

                              {ev.judge && (
                                <div className="text-[11px] text-slate-500 flex items-center space-x-1.5">
                                  <Gavel className="w-3.5 h-3.5 text-amber-600" />
                                  <span>{ev.judge}</span>
                                </div>
                              )}
                            </div>
                          ))}
                      </div>
                    )}

                    {/* Synced Tasks & Milestones on this Day */}
                    {eventsForSelectedDate.filter((ev) => ev.isTask).length > 0 && (
                      <div className="space-y-2 pt-2">
                        <div className="text-[10px] uppercase font-bold text-emerald-700 tracking-wider flex items-center space-x-1.5">
                          <CheckSquare className="w-3 h-3 text-emerald-600" />
                          <span>Synced Tasks & Deadlines ({eventsForSelectedDate.filter((ev) => ev.isTask).length})</span>
                        </div>
                        {eventsForSelectedDate
                          .filter((ev) => ev.isTask)
                          .map((ev) => {
                            const isDone = ev.taskStatus === 'Complete';
                            return (
                              <div
                                key={ev.id}
                                onClick={() => setSelectedEventForModal(ev)}
                                className={`p-3.5 bg-white border rounded-xl cursor-pointer transition-all shadow-2xs space-y-2.5 ${
                                  isDone
                                    ? 'border-emerald-200 bg-emerald-50/20'
                                    : ev.taskOverdue
                                    ? 'border-rose-200 bg-rose-50/20'
                                    : 'border-slate-200 hover:border-emerald-400'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-1.5">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-emerald-50 text-emerald-700 border border-emerald-200">
                                      Task
                                    </span>
                                    {ev.taskCategory && ev.taskCategory !== '-' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                                        {ev.taskCategory}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                      isDone
                                        ? 'bg-emerald-50 text-emerald-700'
                                        : ev.taskStatus === 'In Progress'
                                        ? 'bg-amber-50 text-amber-700'
                                        : ev.taskOverdue
                                        ? 'bg-rose-50 text-rose-700'
                                        : 'bg-slate-100 text-slate-700'
                                    }`}
                                  >
                                    {ev.taskStatus}
                                  </span>
                                </div>

                                <div className={`font-bold text-xs leading-snug ${isDone ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                  {ev.title}
                                </div>

                                {ev.matterTitle && (
                                  <div className="text-[11px] text-slate-500 truncate">
                                    Case: <span className="text-slate-800 font-medium">{ev.matterTitle}</span> ({ev.matterNumber})
                                  </div>
                                )}

                                {/* Direct Task Actions inside Calendar Card */}
                                <div className="pt-1 flex items-center justify-between border-t border-slate-100">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (ev.taskId) {
                                        handleToggleTaskStatusFromCalendar(ev.taskId);
                                      }
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center space-x-1 transition-colors ${
                                      isDone
                                        ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                                    }`}
                                  >
                                    <Check className="w-3 h-3" />
                                    <span>{isDone ? 'Reopen Task' : 'Mark Complete'}</span>
                                  </button>

                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleTabClick('tasks');
                                    }}
                                    className="text-[10px] text-blue-600 hover:underline flex items-center space-x-1 font-medium"
                                  >
                                    <span>Open in Tasks Hub</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Agenda / Court Docket & Tasks Combined List */
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Upcoming Court Hearings & Task Deadlines</h3>
                  <p className="text-xs text-slate-500">
                    Chronological roll of judicial fixtures and synchronized task commitments.
                  </p>
                </div>
                <span className="text-xs text-blue-600 font-mono font-bold">
                  {mergedCalendarEvents.length} total entries
                </span>
              </div>

              <div className="space-y-3">
                {mergedCalendarEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventForModal(ev)}
                    className="p-4 bg-white border border-slate-200 hover:border-blue-400 rounded-xl cursor-pointer transition-all shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start space-x-4">
                      <div className={`p-3 rounded-xl border text-center min-w-[75px] ${
                        ev.isTask
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-blue-50 text-blue-800 border-blue-200'
                      }`}>
                        <div className="text-[10px] uppercase font-bold text-slate-500">
                          {new Date(ev.date).toLocaleDateString('en-US', { month: 'short' })}
                        </div>
                        <div className="text-xl font-bold font-mono text-slate-900">
                          {new Date(ev.date).getDate()}
                        </div>
                        <div className="text-[10px] font-mono text-slate-600">
                          {ev.isTask ? 'TASK' : ev.time}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                              ev.isTask
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : ev.type === 'Hearing'
                                ? 'bg-rose-50 text-rose-700 border border-rose-200'
                                : ev.type === 'Trial'
                                ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                : 'bg-blue-50 text-blue-700 border border-blue-200'
                            }`}
                          >
                            {ev.isTask ? 'TASK DEADLINE' : ev.type}
                          </span>
                          {ev.taskCategory && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                              {ev.taskCategory}
                            </span>
                          )}
                          <span className="text-slate-900 font-bold text-xs">{ev.title}</span>
                        </div>

                        <div className="text-xs text-slate-700">
                          Case: <span className="font-semibold text-slate-900">{ev.matterTitle}</span> ({ev.matterNumber})
                        </div>

                        <div className="text-xs text-slate-500 flex items-center space-x-3">
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400" />
                            <span>{ev.location}</span>
                          </span>
                          {ev.judge && (
                            <span className="flex items-center space-x-1">
                              <Gavel className="w-3.5 h-3.5 text-amber-600" />
                              <span>{ev.judge}</span>
                            </span>
                          )}
                          {ev.isTask && (
                            <span className="font-mono text-emerald-700">
                              Status: {ev.taskStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 self-end md:self-center">
                      {ev.isTask && ev.taskId && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleTaskStatusFromCalendar(ev.taskId!);
                          }}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white text-xs font-semibold rounded-lg border border-emerald-200 transition-colors"
                        >
                          {ev.taskStatus === 'Complete' ? 'Reopen' : 'Mark Complete'}
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedEventForModal(ev)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-blue-600 hover:text-white text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 transition-colors"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. MATTERS SUB-VIEW */}
      {/* ========================================================================= */}
      {currentTab === 'matters' && (
        <div className="space-y-6">
          {/* Header & Controls for Matters */}
          <div className="bg-[#181924] border border-[#262838] p-5 rounded-2xl shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white shadow-md">
                <FolderKanban className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Client Matters & Retainer Ledgers</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Tenant Isolation: <span className="text-cyan-400 font-mono">{tenant.slug}</span> • Authenticated as <span className="text-white font-medium">{currentUser.name}</span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search matter, client, LR no..."
                  value={matterSearchQuery}
                  onChange={(e) => setMatterSearchQuery(e.target.value)}
                  className="pl-9 pr-3.5 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 w-56"
                />
              </div>

              <select
                value={matterAreaFilter}
                onChange={(e) => setMatterAreaFilter(e.target.value)}
                className="bg-[#14151F] border border-[#262838] text-white text-xs rounded-xl px-3 py-2 focus:outline-none focus:border-cyan-500"
              >
                {practiceAreas.map((area) => (
                  <option key={area} value={area}>
                    {area}
                  </option>
                ))}
              </select>

              <button
                onClick={onOpenNewMatterModal}
                className="flex items-center space-x-1.5 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>+ New Matter Intake</span>
              </button>
            </div>
          </div>

          {/* Matters Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {matters
              .filter((m) => {
                const q = matterSearchQuery.toLowerCase();
                const matchSearch =
                  m.matterNumber.toLowerCase().includes(q) ||
                  m.title.toLowerCase().includes(q) ||
                  m.clientName.toLowerCase().includes(q);
                const matchArea = matterAreaFilter === 'ALL' || m.practiceArea === matterAreaFilter;
                return matchSearch && matchArea;
              })
              .map((matter) => {
                const isSelected = selectedMatter?.id === matter.id;

                return (
                  <div
                    key={matter.id}
                    onClick={() => onSelectMatter(matter)}
                    className={`bg-[#181924] border rounded-2xl p-5 cursor-pointer transition-all duration-200 flex flex-col justify-between ${
                      isSelected
                        ? 'border-cyan-500 ring-1 ring-cyan-500/50 shadow-xl shadow-cyan-950/20'
                        : 'border-[#262838] hover:border-slate-600 hover:bg-[#1c1d2b]'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-mono text-xs text-cyan-400 font-bold">
                          {matter.matterNumber}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            matter.conflictStatus === 'Cleared'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {matter.conflictStatus}
                        </span>
                      </div>

                      <h4 className="font-bold text-white text-sm tracking-tight mb-1">
                        {matter.title}
                      </h4>
                      <p className="text-xs text-slate-400 mb-3">
                        Client: <span className="text-slate-200 font-medium">{matter.clientName}</span>
                      </p>

                      <div className="text-[11px] text-slate-400 mb-3">
                        <span className="px-2 py-0.5 rounded bg-[#14151F] text-slate-300 border border-[#262838]">
                          {matter.practiceArea}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[#262838] mt-2 flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] text-slate-400">Trust Escrow</div>
                        <div className="font-mono font-bold text-emerald-400">
                          ${matter.trustBalance.toLocaleString()}
                        </div>
                      </div>

                      <div>
                        <div className="text-[10px] text-slate-400">Unbilled WIP</div>
                        <div className="font-mono font-bold text-amber-400">
                          ${matter.unbilledWIP.toLocaleString()}
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectMatter(matter);
                        }}
                        className="p-1.5 bg-[#202230] text-cyan-400 hover:bg-cyan-500 hover:text-white rounded-lg transition-colors"
                      >
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 5. CONFLICT SUB-VIEW */}
      {/* ========================================================================= */}
      {currentTab === 'conflicts' && (
        <ConflictSearchEngine
          tenant={tenant}
          matters={matters}
          currentUser={currentUser}
          onClearConflict={onClearConflict}
        />
      )}

      {/* Modal: New Case Task */}
      {showNewTaskModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-[#181924] border border-[#262838] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#262838] flex items-center justify-between bg-[#14151F]">
              <div className="flex items-center space-x-2.5">
                <CheckSquare className="w-5 h-5 text-cyan-400" />
                <h3 className="font-bold text-white text-sm">Add New Litigation Task</h3>
              </div>
              <button
                onClick={() => setShowNewTaskModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Task Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. File Affidavit of Service at Milimani High Court"
                  value={newTaskTitle}
                  onChange={(e) => setNewTaskTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Associated Matter / Case</label>
                  <select
                    value={newTaskMatterId}
                    onChange={(e) => setNewTaskMatterId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  >
                    {matters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.matterNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Category</label>
                  <select
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  >
                    <option value="Court Filing">Court Filing</option>
                    <option value="Discovery">Discovery</option>
                    <option value="Hearing Prep">Hearing Prep</option>
                    <option value="Document Prep">Document Prep</option>
                    <option value="Client Meeting">Client Meeting</option>
                    <option value="Billing">Billing</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Due Date</label>
                  <input
                    type="date"
                    value={newTaskDueDate}
                    onChange={(e) => setNewTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Priority</label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  >
                    <option value="Urgent">Urgent</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">Assignee</label>
                  <input
                    type="text"
                    value={newTaskAssignee}
                    onChange={(e) => setNewTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Description & Instructions</label>
                <textarea
                  rows={3}
                  placeholder="Specific instructions, case law citations, or deadlines..."
                  value={newTaskDescription}
                  onChange={(e) => setNewTaskDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-[#262838] flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowNewTaskModal(false)}
                  className="px-4 py-2 bg-[#202230] text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl text-xs font-semibold shadow"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Schedule Court Appearance OR Task Deadline */}
      {showNewEventModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center space-x-2.5">
                {newEventScheduleType === 'task' ? (
                  <CheckSquare className="w-5 h-5 text-emerald-600" />
                ) : (
                  <CalendarIcon className="w-5 h-5 text-blue-600" />
                )}
                <h3 className="font-bold text-slate-900 text-sm">
                  {newEventScheduleType === 'task' ? 'Add Task & Milestone Deadline' : 'Schedule Court Appearance / Session'}
                </h3>
              </div>
              <button
                onClick={() => setShowNewEventModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Type Switcher Tab in Modal */}
            <div className="px-6 pt-4 pb-2 bg-white flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setNewEventScheduleType('hearing')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1.5 transition-all ${
                  newEventScheduleType === 'hearing'
                    ? 'bg-blue-50 text-blue-700 border-blue-200 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <Gavel className="w-3.5 h-3.5" />
                <span>Court Proceeding</span>
              </button>
              <button
                type="button"
                onClick={() => setNewEventScheduleType('task')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1.5 transition-all ${
                  newEventScheduleType === 'task'
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-xs'
                    : 'bg-slate-50 text-slate-600 border-slate-200 hover:text-slate-900'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Task / Deadline (Syncs)</span>
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  {newEventScheduleType === 'task' ? 'Task Title *' : 'Proceeding Title *'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={
                    newEventScheduleType === 'task'
                      ? 'e.g. Serve amended plaint on Defendant 2'
                      : 'e.g. Interlocutory Injunction Application Hearing'
                  }
                  value={newEventTitle}
                  onChange={(e) => setNewEventTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Associated Case</label>
                  <select
                    value={newEventMatterId}
                    onChange={(e) => setNewEventMatterId(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                  >
                    {matters.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} ({m.matterNumber})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Category' : 'Proceeding Type'}
                  </label>
                  {newEventScheduleType === 'task' ? (
                    <select
                      value={newEventTaskCategory}
                      onChange={(e) => setNewEventTaskCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    >
                      <option value="Mentions">Mentions</option>
                      <option value="Pleadings">Pleadings</option>
                      <option value="Discovery">Discovery</option>
                      <option value="Registry">Registry</option>
                      <option value="Court Filing">Court Filing</option>
                      <option value="Inspection">Inspection</option>
                      <option value="Billing">Billing</option>
                      <option value="General">General</option>
                    </select>
                  ) : (
                    <select
                      value={newEventType}
                      onChange={(e) => setNewEventType(e.target.value as any)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    >
                      <option value="Hearing">Hearing</option>
                      <option value="Mention">Mention</option>
                      <option value="Trial">Trial</option>
                      <option value="Mediation">Mediation</option>
                      <option value="Filing Deadline">Filing Deadline</option>
                      <option value="Client Conference">Client Conference</option>
                      <option value="Deposition">Deposition</option>
                    </select>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Due Date' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Priority' : 'Time'}
                  </label>
                  {newEventScheduleType === 'task' ? (
                    <select
                      value={newEventPriority}
                      onChange={(e) => setNewEventPriority(e.target.value as 'Normal' | 'Urgent')}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  ) : (
                    <input
                      type="time"
                      value={newEventTime}
                      onChange={(e) => setNewEventTime(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    />
                  )}
                </div>
              </div>

              {newEventScheduleType === 'hearing' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Court / Location</label>
                    <input
                      type="text"
                      value={newEventLocation}
                      onChange={(e) => setNewEventLocation(e.target.value)}
                      placeholder="Milimani High Court"
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-700 font-medium mb-1">Presiding Judge / Bench</label>
                    <input
                      type="text"
                      value={newEventJudge}
                      onChange={(e) => setNewEventJudge(e.target.value)}
                      placeholder="Hon. Justice..."
                      className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-slate-700 font-medium mb-1">Assignee</label>
                  <input
                    type="text"
                    value={newEventAssignee}
                    onChange={(e) => setNewEventAssignee(e.target.value)}
                    placeholder="Advocate / Associate name"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-700 font-medium mb-1">
                  {newEventScheduleType === 'task' ? 'Task Notes / Instructions' : 'Notes & Prep Directives'}
                </label>
                <textarea
                  rows={2}
                  value={newEventNotes}
                  onChange={(e) => setNewEventNotes(e.target.value)}
                  placeholder={
                    newEventScheduleType === 'task'
                      ? 'Key filing instructions, service proof requirements...'
                      : 'Authorities to cite, bundle copies required...'
                  }
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:border-blue-500 text-xs shadow-2xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowNewEventModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-white rounded-xl text-xs font-semibold shadow-xs transition-all ${
                    newEventScheduleType === 'task'
                      ? 'bg-emerald-600 hover:bg-emerald-700'
                      : 'bg-blue-600 hover:bg-blue-700'
                  }`}
                >
                  {newEventScheduleType === 'task' ? 'Add Task & Sync to Calendar' : 'Add to Calendar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Event or Task Detail */}
      {selectedEventForModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                    selectedEventForModal.isTask
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : selectedEventForModal.type === 'Hearing'
                      ? 'bg-rose-50 text-rose-700 border border-rose-200'
                      : selectedEventForModal.type === 'Trial'
                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                      : 'bg-blue-50 text-blue-700 border border-blue-200'
                  }`}
                >
                  {selectedEventForModal.isTask ? 'TASK DEADLINE' : selectedEventForModal.type}
                </span>
                {selectedEventForModal.taskCategory && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-slate-100 text-slate-600 font-mono">
                    {selectedEventForModal.taskCategory}
                  </span>
                )}
                {!selectedEventForModal.isTask && (
                  <span className="text-xs font-mono text-blue-600 font-bold">
                    {selectedEventForModal.time}
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedEventForModal(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 mb-1">
                {selectedEventForModal.title}
              </h3>
              <p className="text-xs text-slate-500">
                Case: <span className="text-slate-800 font-medium">{selectedEventForModal.matterTitle}</span> ({selectedEventForModal.matterNumber})
              </p>
            </div>

            {selectedEventForModal.isTask ? (
              /* Task-Specific Detail View */
              <div className="space-y-3">
                <div className="space-y-2 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center justify-between text-slate-700">
                    <span className="flex items-center space-x-2">
                      <CalendarIcon className="w-4 h-4 text-emerald-600" />
                      <span>Due Date: {selectedEventForModal.date}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        selectedEventForModal.taskStatus === 'Complete'
                          ? 'bg-emerald-50 text-emerald-700'
                          : selectedEventForModal.taskOverdue
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {selectedEventForModal.taskStatus}
                    </span>
                  </div>

                  {selectedEventForModal.location && (
                    <div className="flex items-center space-x-2 text-slate-600">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>{selectedEventForModal.location}</span>
                    </div>
                  )}

                  {selectedEventForModal.taskPriority && (
                    <div className="flex items-center space-x-2 text-slate-600">
                      <span className="text-slate-400 font-mono">Priority:</span>
                      <span
                        className={`font-semibold ${
                          selectedEventForModal.taskPriority === 'Urgent' ? 'text-rose-600' : 'text-slate-700'
                        }`}
                      >
                        {selectedEventForModal.taskPriority}
                      </span>
                    </div>
                  )}
                </div>

                {selectedEventForModal.notes && (
                  <div className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">
                      Directives & Notes
                    </div>
                    <p className="text-slate-700 leading-relaxed">{selectedEventForModal.notes}</p>
                  </div>
                )}

                <div className="pt-2 flex items-center justify-between">
                  {selectedEventForModal.taskId && (
                    <button
                      onClick={() => {
                        handleToggleTaskStatusFromCalendar(selectedEventForModal.taskId!);
                        setSelectedEventForModal(null);
                      }}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition-colors ${
                        selectedEventForModal.taskStatus === 'Complete'
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>
                        {selectedEventForModal.taskStatus === 'Complete' ? 'Re-open Task' : 'Mark as Complete'}
                      </span>
                    </button>
                  )}

                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => {
                        setSelectedEventForModal(null);
                        handleTabClick('tasks');
                      }}
                      className="px-3 py-2 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-xl text-xs font-semibold flex items-center space-x-1 border border-blue-200 transition-colors"
                    >
                      <span>Open in Tasks Hub</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setSelectedEventForModal(null)}
                      className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-xs font-semibold transition-colors"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Court Hearing Detail View */
              <div className="space-y-3">
                <div className="space-y-2 text-xs bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                  <div className="flex items-center space-x-2 text-slate-700">
                    <CalendarIcon className="w-4 h-4 text-blue-600" />
                    <span>Date: {selectedEventForModal.date} ({selectedEventForModal.duration || '1h'})</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-700">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>Venue: {selectedEventForModal.location} ({selectedEventForModal.courtroom})</span>
                  </div>
                  {selectedEventForModal.judge && (
                    <div className="flex items-center space-x-2 text-slate-700">
                      <Gavel className="w-4 h-4 text-amber-600" />
                      <span>Presiding: {selectedEventForModal.judge}</span>
                    </div>
                  )}
                </div>

                {selectedEventForModal.notes && (
                  <div className="text-xs bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <div className="text-[10px] uppercase font-bold text-slate-500 mb-1">Directives & Instructions</div>
                    <p className="text-slate-700 leading-relaxed">{selectedEventForModal.notes}</p>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setSelectedEventForModal(null)}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold shadow-xs transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
