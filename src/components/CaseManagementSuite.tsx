import React, { useState, useMemo } from 'react';
import {
  Briefcase,
  CheckSquare,
  Calendar as CalendarIcon,
  FolderKanban,
  ShieldCheck,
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
  RefreshCw,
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
      {/* Top Header & 5-Tab Navigation Bar */}
      <div className="bg-[#181924] border border-[#262838] p-5 rounded-2xl shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-600 to-blue-700 flex items-center justify-center text-white shadow-lg shadow-cyan-500/10 flex-shrink-0">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="text-white font-bold text-lg tracking-tight font-sans">
                  Case Management
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
                  COURT SUITE
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Unified litigation operations, docket control, task milestones, court schedules & ethical clearance for <span className="text-white font-medium">{tenant.firmName}</span>.
              </p>
            </div>
          </div>

          {/* Action Button */}
          <div className="flex items-center space-x-2.5">
            {currentTab === 'tasks' && (
              <button
                onClick={() => setShowNewTaskModal(true)}
                className="flex items-center space-x-1.5 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>+ New Task</span>
              </button>
            )}

            {currentTab === 'calendar' && (
              <button
                onClick={() => setShowNewEventModal(true)}
                className="flex items-center space-x-1.5 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>+ Schedule Court Event</span>
              </button>
            )}

            {(currentTab === 'cases' || currentTab === 'matters') && (
              <button
                onClick={onOpenNewMatterModal}
                className="flex items-center space-x-1.5 px-3.5 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow-md transition-all active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>+ New Case Intake</span>
              </button>
            )}
          </div>
        </div>

        {/* The 5 Main Sub-Tabs as Requested: Cases, Tasks, Calendar, Matters, Conflict */}
        <div className="mt-5 pt-4 border-t border-[#262838] flex flex-wrap items-center gap-2">
          {/* 1. Cases */}
          <button
            onClick={() => handleTabClick('cases')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'cases'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <Gavel className="w-4 h-4" />
            <span>Cases</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              currentTab === 'cases' ? 'bg-cyan-700 text-white' : 'bg-[#262838] text-slate-400'
            }`}>
              {matters.length}
            </span>
          </button>

          {/* 2. Tasks */}
          <button
            onClick={() => handleTabClick('tasks')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'tasks'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <CheckSquare className="w-4 h-4" />
            <span>Tasks</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              currentTab === 'tasks' ? 'bg-cyan-700 text-white' : 'bg-[#262838] text-slate-400'
            }`}>
              {tasks.filter((t) => t.status !== 'Completed').length}
            </span>
          </button>

          {/* 3. Calendar */}
          <button
            onClick={() => handleTabClick('calendar')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'calendar'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <CalendarIcon className="w-4 h-4" />
            <span>Calendar</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              currentTab === 'calendar' ? 'bg-cyan-700 text-white' : 'bg-[#262838] text-slate-400'
            }`}>
              {calendarEvents.length}
            </span>
          </button>

          {/* 4. Matters */}
          <button
            onClick={() => handleTabClick('matters')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'matters'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <FolderKanban className="w-4 h-4" />
            <span>Matters</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              currentTab === 'matters' ? 'bg-cyan-700 text-white' : 'bg-[#262838] text-slate-400'
            }`}>
              {matters.length}
            </span>
          </button>

          {/* 5. Conflict */}
          <button
            onClick={() => handleTabClick('conflicts')}
            className={`flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              currentTab === 'conflicts'
                ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20'
                : 'text-slate-300 hover:text-white hover:bg-[#202230]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Conflict</span>
            <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-bold ${
              currentTab === 'conflicts' ? 'bg-cyan-700 text-white' : 'bg-purple-950/60 text-purple-300 border border-purple-500/30'
            }`}>
              ABA 1.7/1.9
            </span>
          </button>
        </div>
      </div>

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
        <div className="space-y-6">
          {/* Sync Toast Notification */}
          {syncToastMessage && (
            <div className="bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 px-4 py-2.5 rounded-xl text-xs flex items-center justify-between shadow-lg animate-in fade-in duration-200">
              <div className="flex items-center space-x-2">
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="font-semibold">{syncToastMessage}</span>
              </div>
              <button
                onClick={() => setSyncToastMessage(null)}
                className="text-emerald-400 hover:text-white"
              >
                ✕
              </button>
            </div>
          )}

          {/* Sync Status Banner & Schedule Controls */}
          <div className="bg-[#181924] border border-[#262838] p-4 rounded-xl flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            {/* Left: Navigation and Date Controls */}
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center space-x-1 bg-[#14151F] border border-[#262838] rounded-xl p-1">
                <button
                  onClick={prevMonth}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
                  title="Previous Month"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="px-3 text-xs font-bold text-white min-w-[140px] text-center font-mono">
                  {monthNames[calendarCurrentMonth]} {calendarCurrentYear}
                </div>
                <button
                  onClick={nextMonth}
                  className="p-1.5 text-slate-400 hover:text-white rounded-lg transition-colors"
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
                className="px-2.5 py-1.5 text-xs text-cyan-400 hover:bg-cyan-950/40 rounded-lg border border-cyan-500/30 transition-colors font-medium"
              >
                Today
              </button>

              {/* Live Sync Status Beacon */}
              <div className="flex items-center space-x-2 px-3 py-1.5 bg-[#14151F] border border-[#262838] rounded-xl text-xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-slate-300 font-medium">Task Sync Active</span>
                <span className="text-[10px] text-slate-500 font-mono hidden sm:inline">
                  • {lastSyncedTime}
                </span>
                <button
                  onClick={handleTriggerSyncNow}
                  disabled={isSyncing}
                  className="ml-1 text-cyan-400 hover:text-cyan-300 flex items-center space-x-1 text-[11px] font-semibold"
                  title="Force re-sync tasks with calendar"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span className="hidden md:inline">Sync Now</span>
                </button>
              </div>
            </div>

            {/* Right: Source Filter & Actions */}
            <div className="flex flex-wrap items-center gap-2">
              {/* Filter by Type */}
              <div className="bg-[#14151F] border border-[#262838] p-1 rounded-xl flex items-center space-x-1 text-xs">
                <button
                  onClick={() => setCalendarSourceFilter('all')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'all'
                      ? 'bg-cyan-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  All ({calendarEvents.length + syncedTaskCalendarEvents.length})
                </button>
                <button
                  onClick={() => setCalendarSourceFilter('hearings')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'hearings'
                      ? 'bg-cyan-500 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Hearings ({calendarEvents.length})
                </button>
                <button
                  onClick={() => setCalendarSourceFilter('tasks')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarSourceFilter === 'tasks'
                      ? 'bg-emerald-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Tasks ({syncedTaskCalendarEvents.length})
                </button>
              </div>

              {/* View Mode Switcher */}
              <div className="bg-[#14151F] border border-[#262838] p-1 rounded-xl flex items-center space-x-1 text-xs">
                <button
                  onClick={() => setCalendarViewMode('month')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarViewMode === 'month'
                      ? 'bg-[#202230] text-cyan-400 border border-cyan-500/30'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Month
                </button>
                <button
                  onClick={() => setCalendarViewMode('agenda')}
                  className={`px-2.5 py-1 rounded-lg font-semibold transition-all ${
                    calendarViewMode === 'agenda'
                      ? 'bg-[#202230] text-cyan-400 border border-cyan-500/30'
                      : 'text-slate-400 hover:text-white'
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
                className="flex items-center space-x-1 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-xl shadow transition-all"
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
                className="flex items-center space-x-1 px-3 py-1.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white text-xs font-semibold rounded-xl shadow transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Court Hearing</span>
              </button>
            </div>
          </div>

          {calendarViewMode === 'month' ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left 2 Cols: Monthly Grid */}
              <div className="lg:col-span-2 bg-[#181924] border border-[#262838] rounded-2xl p-5 shadow-xl">
                {/* Days of week */}
                <div className="grid grid-cols-7 gap-1 text-center font-bold text-[11px] text-slate-400 mb-2 uppercase tracking-wider">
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
                      className="h-24 bg-[#14151F]/40 border border-[#262838]/40 rounded-xl p-1 text-slate-600 text-xs"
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
                            ? 'bg-cyan-950/40 border-cyan-500 shadow-md ring-1 ring-cyan-500/50'
                            : 'bg-[#14151F] border-[#262838] hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-mono font-bold ${
                              isSelected
                                ? 'text-cyan-400'
                                : dayEvents.length > 0
                                ? 'text-white'
                                : 'text-slate-400'
                            }`}
                          >
                            {dayNum}
                          </span>
                          <div className="flex items-center space-x-1">
                            {hasHearing && (
                              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" title="Court Hearing" />
                            )}
                            {hasTask && (
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Synced Task Deadline" />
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
                                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                      : isOverdue
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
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
                                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                    : ev.type === 'Trial'
                                    ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                    : ev.type === 'Mediation'
                                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                }`}
                                title={`${ev.time} ${ev.type}: ${ev.title}`}
                              >
                                {ev.time} {ev.title}
                              </div>
                            );
                          })}
                          {dayEvents.length > 2 && (
                            <div className="text-[8px] text-slate-400 text-center font-mono">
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
              <div className="bg-[#181924] border border-[#262838] rounded-2xl p-5 shadow-xl space-y-4">
                <div className="border-b border-[#262838] pb-3 flex items-center justify-between">
                  <div>
                    <div className="text-[11px] text-cyan-400 uppercase font-bold tracking-wider">
                      Selected Day Schedule
                    </div>
                    <div className="text-base font-bold text-white mt-0.5">
                      {calendarSelectedDate}
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="px-2 py-0.5 rounded bg-cyan-950/60 text-cyan-300 border border-cyan-500/30 text-[10px] font-mono font-bold">
                      {eventsForSelectedDate.length} item{eventsForSelectedDate.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {eventsForSelectedDate.length === 0 ? (
                  <div className="p-8 text-center bg-[#14151F] rounded-xl border border-[#262838]">
                    <CalendarDays className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                    <p className="text-xs text-slate-400 font-medium">
                      No court appearances or task deadlines scheduled on this date.
                    </p>
                    <div className="mt-4 flex items-center justify-center space-x-2">
                      <button
                        onClick={() => {
                          setNewEventScheduleType('task');
                          setNewEventDate(calendarSelectedDate);
                          setShowNewEventModal(true);
                        }}
                        className="px-2.5 py-1.5 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white rounded-lg text-xs font-semibold border border-emerald-500/30 transition-colors"
                      >
                        + Add Task
                      </button>
                      <button
                        onClick={() => {
                          setNewEventScheduleType('hearing');
                          setNewEventDate(calendarSelectedDate);
                          setShowNewEventModal(true);
                        }}
                        className="px-2.5 py-1.5 bg-cyan-600/30 hover:bg-cyan-600 text-cyan-300 hover:text-white rounded-lg text-xs font-semibold border border-cyan-500/30 transition-colors"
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
                        <div className="text-[10px] uppercase font-bold text-slate-400 tracking-wider flex items-center space-x-1.5">
                          <Gavel className="w-3 h-3 text-cyan-400" />
                          <span>Court Proceedings ({eventsForSelectedDate.filter((ev) => !ev.isTask).length})</span>
                        </div>
                        {eventsForSelectedDate
                          .filter((ev) => !ev.isTask)
                          .map((ev) => (
                            <div
                              key={ev.id}
                              onClick={() => setSelectedEventForModal(ev)}
                              className="p-3.5 bg-[#14151F] border border-[#262838] hover:border-cyan-500/40 rounded-xl cursor-pointer transition-colors space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <span
                                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                                    ev.type === 'Hearing'
                                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                      : ev.type === 'Trial'
                                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                                  }`}
                                >
                                  {ev.type}
                                </span>
                                <span className="text-xs font-mono text-cyan-400 font-bold">
                                  {ev.time} ({ev.duration})
                                </span>
                              </div>

                              <div className="font-bold text-white text-xs leading-snug">
                                {ev.title}
                              </div>

                              {ev.matterTitle && (
                                <div className="text-[11px] text-slate-400 truncate">
                                  Matter: <span className="text-slate-200">{ev.matterTitle}</span>
                                </div>
                              )}

                              <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
                                <MapPin className="w-3.5 h-3.5 text-slate-500" />
                                <span className="truncate">{ev.location} • {ev.courtroom}</span>
                              </div>

                              {ev.judge && (
                                <div className="text-[11px] text-slate-400 flex items-center space-x-1.5">
                                  <Gavel className="w-3.5 h-3.5 text-amber-400" />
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
                        <div className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider flex items-center space-x-1.5">
                          <CheckSquare className="w-3 h-3 text-emerald-400" />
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
                                className={`p-3.5 bg-[#14151F] border rounded-xl cursor-pointer transition-all space-y-2.5 ${
                                  isDone
                                    ? 'border-emerald-500/30 bg-emerald-950/10'
                                    : ev.taskOverdue
                                    ? 'border-rose-500/40 bg-rose-950/10'
                                    : 'border-[#262838] hover:border-emerald-500/40'
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-1.5">
                                    <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                      Task
                                    </span>
                                    {ev.taskCategory && ev.taskCategory !== '-' && (
                                      <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#202230] text-slate-300 font-mono">
                                        {ev.taskCategory}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                                      isDone
                                        ? 'bg-emerald-500/20 text-emerald-300'
                                        : ev.taskStatus === 'In Progress'
                                        ? 'bg-amber-500/20 text-amber-300'
                                        : ev.taskOverdue
                                        ? 'bg-rose-500/20 text-rose-300'
                                        : 'bg-slate-700/50 text-slate-300'
                                    }`}
                                  >
                                    {ev.taskStatus}
                                  </span>
                                </div>

                                <div className={`font-bold text-xs leading-snug ${isDone ? 'line-through text-slate-400' : 'text-white'}`}>
                                  {ev.title}
                                </div>

                                {ev.matterTitle && (
                                  <div className="text-[11px] text-slate-400 truncate">
                                    Case: <span className="text-slate-200">{ev.matterTitle}</span> ({ev.matterNumber})
                                  </div>
                                )}

                                {/* Direct Task Actions inside Calendar Card */}
                                <div className="pt-1 flex items-center justify-between border-t border-[#262838]/60">
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (ev.taskId) {
                                        handleToggleTaskStatusFromCalendar(ev.taskId);
                                      }
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10px] font-semibold flex items-center space-x-1 transition-colors ${
                                      isDone
                                        ? 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                                        : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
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
                                    className="text-[10px] text-cyan-400 hover:underline flex items-center space-x-1 font-medium"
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
            <div className="bg-[#181924] border border-[#262838] rounded-2xl p-5 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#262838]">
                <div>
                  <h3 className="text-sm font-bold text-white">Upcoming Court Hearings & Task Deadlines</h3>
                  <p className="text-xs text-slate-400">
                    Chronological roll of judicial fixtures and synchronized task commitments.
                  </p>
                </div>
                <span className="text-xs text-cyan-400 font-mono font-bold">
                  {mergedCalendarEvents.length} total entries
                </span>
              </div>

              <div className="space-y-3">
                {mergedCalendarEvents.map((ev) => (
                  <div
                    key={ev.id}
                    onClick={() => setSelectedEventForModal(ev)}
                    className="p-4 bg-[#14151F] border border-[#262838] hover:border-cyan-500/40 rounded-xl cursor-pointer transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex items-start space-x-4">
                      <div className={`p-3 rounded-xl border text-center min-w-[75px] ${
                        ev.isTask
                          ? 'bg-emerald-950/30 text-emerald-400 border-emerald-500/30'
                          : 'bg-cyan-950/40 text-cyan-400 border-cyan-500/30'
                      }`}>
                        <div className="text-[10px] uppercase font-bold text-slate-400">
                          {new Date(ev.date).toLocaleDateString('en-US', { month: 'short' })}
                        </div>
                        <div className="text-xl font-bold font-mono text-white">
                          {new Date(ev.date).getDate()}
                        </div>
                        <div className="text-[10px] font-mono">
                          {ev.isTask ? 'TASK' : ev.time}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                              ev.isTask
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : ev.type === 'Hearing'
                                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                                : ev.type === 'Trial'
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                            }`}
                          >
                            {ev.isTask ? 'TASK DEADLINE' : ev.type}
                          </span>
                          {ev.taskCategory && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#202230] text-slate-300 font-mono">
                              {ev.taskCategory}
                            </span>
                          )}
                          <span className="text-white font-bold text-xs">{ev.title}</span>
                        </div>

                        <div className="text-xs text-slate-300">
                          Case: <span className="font-semibold text-white">{ev.matterTitle}</span> ({ev.matterNumber})
                        </div>

                        <div className="text-xs text-slate-400 flex items-center space-x-3">
                          <span className="flex items-center space-x-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-500" />
                            <span>{ev.location}</span>
                          </span>
                          {ev.judge && (
                            <span className="flex items-center space-x-1">
                              <Gavel className="w-3.5 h-3.5 text-amber-400" />
                              <span>{ev.judge}</span>
                            </span>
                          )}
                          {ev.isTask && (
                            <span className="font-mono text-emerald-400">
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
                          className="px-3 py-1.5 bg-emerald-600/30 hover:bg-emerald-600 text-emerald-300 hover:text-white text-xs font-semibold rounded-lg border border-emerald-500/30 transition-colors"
                        >
                          {ev.taskStatus === 'Complete' ? 'Reopen' : 'Mark Complete'}
                        </button>
                      )}
                      <button
                        onClick={() => setSelectedEventForModal(ev)}
                        className="px-3 py-1.5 bg-[#202230] hover:bg-cyan-600 hover:text-white text-slate-300 text-xs font-semibold rounded-lg border border-[#2d3044] transition-colors"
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
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-[#181924] border border-[#262838] rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-[#262838] flex items-center justify-between bg-[#14151F]">
              <div className="flex items-center space-x-2.5">
                {newEventScheduleType === 'task' ? (
                  <CheckSquare className="w-5 h-5 text-emerald-400" />
                ) : (
                  <CalendarIcon className="w-5 h-5 text-cyan-400" />
                )}
                <h3 className="font-bold text-white text-sm">
                  {newEventScheduleType === 'task' ? 'Add Task & Milestone Deadline' : 'Schedule Court Appearance / Session'}
                </h3>
              </div>
              <button
                onClick={() => setShowNewEventModal(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            {/* Type Switcher Tab in Modal */}
            <div className="px-6 pt-4 pb-2 bg-[#181924] flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setNewEventScheduleType('hearing')}
                className={`flex-1 py-2 text-xs font-bold rounded-xl border flex items-center justify-center space-x-1.5 transition-all ${
                  newEventScheduleType === 'hearing'
                    ? 'bg-cyan-600/30 text-cyan-300 border-cyan-500/50 shadow'
                    : 'bg-[#14151F] text-slate-400 border-[#262838] hover:text-white'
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
                    ? 'bg-emerald-600/30 text-emerald-300 border-emerald-500/50 shadow'
                    : 'bg-[#14151F] text-slate-400 border-[#262838] hover:text-white'
                }`}
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Task / Deadline (Syncs)</span>
              </button>
            </div>

            <form onSubmit={handleCreateEvent} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">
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
                  className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Associated Case</label>
                  <select
                    value={newEventMatterId}
                    onChange={(e) => setNewEventMatterId(e.target.value)}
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
                  <label className="block text-slate-300 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Category' : 'Proceeding Type'}
                  </label>
                  {newEventScheduleType === 'task' ? (
                    <select
                      value={newEventTaskCategory}
                      onChange={(e) => setNewEventTaskCategory(e.target.value)}
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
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
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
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
                  <label className="block text-slate-300 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Due Date' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={newEventDate}
                    onChange={(e) => setNewEventDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1">
                    {newEventScheduleType === 'task' ? 'Priority' : 'Time'}
                  </label>
                  {newEventScheduleType === 'task' ? (
                    <select
                      value={newEventPriority}
                      onChange={(e) => setNewEventPriority(e.target.value as 'Normal' | 'Urgent')}
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                    >
                      <option value="Normal">Normal</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  ) : (
                    <input
                      type="time"
                      value={newEventTime}
                      onChange={(e) => setNewEventTime(e.target.value)}
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                    />
                  )}
                </div>
              </div>

              {newEventScheduleType === 'hearing' ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Court / Location</label>
                    <input
                      type="text"
                      value={newEventLocation}
                      onChange={(e) => setNewEventLocation(e.target.value)}
                      placeholder="Milimani High Court"
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-300 font-medium mb-1">Presiding Judge / Bench</label>
                    <input
                      type="text"
                      value={newEventJudge}
                      onChange={(e) => setNewEventJudge(e.target.value)}
                      placeholder="Hon. Justice..."
                      className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Assignee</label>
                  <input
                    type="text"
                    value={newEventAssignee}
                    onChange={(e) => setNewEventAssignee(e.target.value)}
                    placeholder="Advocate / Associate name"
                    className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-300 font-medium mb-1">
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
                  className="w-full px-3 py-2 bg-[#14151F] border border-[#262838] rounded-xl text-white focus:outline-none focus:border-cyan-500 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-[#262838] flex items-center justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => setShowNewEventModal(false)}
                  className="px-4 py-2 bg-[#202230] text-slate-300 hover:text-white rounded-xl text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-2 text-white rounded-xl text-xs font-semibold shadow transition-all ${
                    newEventScheduleType === 'task'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500'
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
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-[#181924] border border-[#262838] rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#262838]">
              <div className="flex items-center space-x-2">
                <span
                  className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                    selectedEventForModal.isTask
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : selectedEventForModal.type === 'Hearing'
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                      : selectedEventForModal.type === 'Trial'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                  }`}
                >
                  {selectedEventForModal.isTask ? 'TASK DEADLINE' : selectedEventForModal.type}
                </span>
                {selectedEventForModal.taskCategory && (
                  <span className="px-1.5 py-0.5 rounded text-[10px] bg-[#202230] text-slate-300 font-mono">
                    {selectedEventForModal.taskCategory}
                  </span>
                )}
                {!selectedEventForModal.isTask && (
                  <span className="text-xs font-mono text-cyan-400 font-bold">
                    {selectedEventForModal.time}
                  </span>
                )}
              </div>
              <button
                onClick={() => setSelectedEventForModal(null)}
                className="text-slate-400 hover:text-white"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-bold text-white mb-1">
                {selectedEventForModal.title}
              </h3>
              <p className="text-xs text-slate-400">
                Case: <span className="text-white font-medium">{selectedEventForModal.matterTitle}</span> ({selectedEventForModal.matterNumber})
              </p>
            </div>

            {selectedEventForModal.isTask ? (
              /* Task-Specific Detail View */
              <div className="space-y-3">
                <div className="space-y-2 text-xs bg-[#14151F] p-3.5 rounded-xl border border-[#262838]">
                  <div className="flex items-center justify-between text-slate-300">
                    <span className="flex items-center space-x-2">
                      <CalendarIcon className="w-4 h-4 text-emerald-400" />
                      <span>Due Date: {selectedEventForModal.date}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                        selectedEventForModal.taskStatus === 'Complete'
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : selectedEventForModal.taskOverdue
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-amber-500/20 text-amber-300'
                      }`}
                    >
                      {selectedEventForModal.taskStatus}
                    </span>
                  </div>

                  {selectedEventForModal.location && (
                    <div className="flex items-center space-x-2 text-slate-300">
                      <MapPin className="w-4 h-4 text-slate-400" />
                      <span>{selectedEventForModal.location}</span>
                    </div>
                  )}

                  {selectedEventForModal.taskPriority && (
                    <div className="flex items-center space-x-2 text-slate-300">
                      <span className="text-slate-400 font-mono">Priority:</span>
                      <span
                        className={`font-semibold ${
                          selectedEventForModal.taskPriority === 'Urgent' ? 'text-rose-400' : 'text-slate-300'
                        }`}
                      >
                        {selectedEventForModal.taskPriority}
                      </span>
                    </div>
                  )}
                </div>

                {selectedEventForModal.notes && (
                  <div className="text-xs bg-[#14151F] p-3 rounded-xl border border-[#262838]">
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">
                      Directives & Notes
                    </div>
                    <p className="text-slate-300 leading-relaxed">{selectedEventForModal.notes}</p>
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
                          ? 'bg-slate-700 hover:bg-slate-600 text-white'
                          : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow'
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
                      className="px-3 py-2 bg-[#202230] text-cyan-400 hover:bg-cyan-950/60 rounded-xl text-xs font-semibold flex items-center space-x-1 border border-cyan-500/30"
                    >
                      <span>Open in Tasks Hub</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      onClick={() => setSelectedEventForModal(null)}
                      className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              /* Court Hearing Detail View */
              <div className="space-y-3">
                <div className="space-y-2 text-xs bg-[#14151F] p-3.5 rounded-xl border border-[#262838]">
                  <div className="flex items-center space-x-2 text-slate-300">
                    <CalendarIcon className="w-4 h-4 text-cyan-400" />
                    <span>Date: {selectedEventForModal.date} ({selectedEventForModal.duration || '1h'})</span>
                  </div>
                  <div className="flex items-center space-x-2 text-slate-300">
                    <MapPin className="w-4 h-4 text-slate-400" />
                    <span>Venue: {selectedEventForModal.location} ({selectedEventForModal.courtroom})</span>
                  </div>
                  {selectedEventForModal.judge && (
                    <div className="flex items-center space-x-2 text-slate-300">
                      <Gavel className="w-4 h-4 text-amber-400" />
                      <span>Presiding: {selectedEventForModal.judge}</span>
                    </div>
                  )}
                </div>

                {selectedEventForModal.notes && (
                  <div className="text-xs bg-[#14151F] p-3 rounded-xl border border-[#262838]">
                    <div className="text-[10px] uppercase font-bold text-slate-400 mb-1">Directives & Instructions</div>
                    <p className="text-slate-300 leading-relaxed">{selectedEventForModal.notes}</p>
                  </div>
                )}

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={() => setSelectedEventForModal(null)}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-semibold"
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
