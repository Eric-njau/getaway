import React, { useState, useEffect } from 'react';
import {
  ShoppingCart,
  Banknote,
  DollarSign,
  Plus,
  Minus,
  Server,
  Ticket,
  Folder,
  Calendar,
  Search,
  CheckCircle,
  Clock,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  X,
  FileText,
  AlertCircle,
  TrendingUp,
  TrendingDown,
  Layers,
  ArrowRight,
  ExternalLink,
  Shield,
  User,
  Briefcase,
  Gavel,
  Users,
  Sparkles,
  Copy,
  Check,
  Loader2,
  Send,
  ListTodo,
  Scale
} from 'lucide-react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts';
import { Tenant, User as UserType, Matter, TrustTransaction, TimeEntry } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { auth } from '../firebase';

interface DashboardOverviewProps {
  tenant: Tenant;
  currentUser: UserType;
  matters: Matter[];
  transactions: TrustTransaction[];
  timeEntries: TimeEntry[];
  onNavigate: (tab: string) => void;
  onOpenNewMatter: () => void;
  onOpenNewTimer: () => void;
  onOpenNewTrustTx: () => void;
  onOpenOnboardingModal?: () => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  tenant,
  currentUser,
  matters,
  transactions,
  timeEntries,
  onNavigate,
  onOpenNewMatter,
  onOpenNewTimer,
  onOpenNewTrustTx,
  onOpenOnboardingModal,
}) => {
  const { t, language } = useLanguage();

  // Live Date & Time State (Screenshot 389)
  const [currentDateTime, setCurrentDateTime] = useState('');
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [clockInDurationSeconds, setClockInDurationSeconds] = useState(0);

  // Currency State (defaults to KES as in screenshots)
  const [currency, setCurrency] = useState<'KES' | 'USD'>('KES');
  const currencySymbol = currency === 'KES' ? 'KES' : '$';
  const currencyMultiplier = currency === 'KES' ? 1 : 1 / 130;

  // Format currency helper
  const fmt = (val: number) => {
    const converted = val * currencyMultiplier;
    return `${currencySymbol} ${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };

  // Live Clock effect
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      const localeMap: Record<string, string> = {
        English: 'en-US',
        Kiswahili: 'sw-KE',
        Español: 'es-ES',
        Français: 'fr-FR',
        Deutsch: 'de-DE',
      };
      const locale = localeMap[language] || 'en-US';

      try {
        const dayName = now.toLocaleDateString(locale, { weekday: 'long' });
        const dayNum = now.getDate();
        const monthName = now.toLocaleDateString(locale, { month: 'long' });
        const year = now.getFullYear();
        const pad = (n: number) => n.toString().padStart(2, '0');
        const timeStr = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const timeLabel = t('dashboard.time', 'Time');

        setCurrentDateTime(`${dayName} ${dayNum} ${monthName} - ${year}, ${timeLabel} ${timeStr}`);
      } catch {
        const pad = (n: number) => n.toString().padStart(2, '0');
        setCurrentDateTime(`${now.toDateString()}, ${t('dashboard.time', 'Time')} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`);
      }
    };

    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [language, t]);

  // Clock in timer effect
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isClockedIn) {
      timer = setInterval(() => {
        setClockInDurationSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isClockedIn]);

  const formatTimerDuration = (secs: number) => {
    const h = Math.floor(secs / 3600).toString().padStart(2, '0');
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${h}:${m}:${s}`;
  };

  // Active status tab state (Screenshot 389)
  const [activeStatusTab, setActiveStatusTab] = useState('cases');

  // Filter inputs
  const [goalMonth, setGoalMonth] = useState('2026-09');
  const [expenseYear, setExpenseYear] = useState('2026');
  const [incomeYear, setIncomeYear] = useState('2026');
  const [paymentsYear, setPaymentsYear] = useState('2026');
  const [financeYear, setFinanceYear] = useState('2026');
  const [incomeVsExpenseMonth, setIncomeVsExpenseMonth] = useState('2026-09');

  // Finance Overview checkboxes
  const [showExpenseLine, setShowExpenseLine] = useState(true);
  const [showIncomeLine, setShowIncomeLine] = useState(true);

  // Recently Paid Invoices collapse state
  const [collapsedInvoices, setCollapsedInvoices] = useState<Record<string, boolean>>({});
  const toggleInvoiceCollapse = (id: string) => {
    setCollapsedInvoices((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Modal states
  const [selectedMatterForModal, setSelectedMatterForModal] = useState<Matter | null>(null);
  const [showChatModal, setShowChatModal] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const chatBottomRef = React.useRef<HTMLDivElement>(null);

  interface AssistantMessage {
    id: string;
    sender: 'user' | 'bot';
    text: string;
    time: string;
  }

  const [chatMessages, setChatMessages] = useState<AssistantMessage[]>([]);
  const [inputChatText, setInputChatText] = useState('');

  const isClientRole = currentUser.role === 'Client';
  const todoStorageKey = `vanotechies_todo_items_${tenant.id}_${currentUser.id}`;

  const getDirectClientAnswer = (prompt: string): string => {
    const lower = prompt.toLowerCase();
    if (lower.includes('escrow') || lower.includes('trust')) {
      return 'A client trust account holds client trust funds segregated from operating funds. Monthly three-way reconciliation requires the bank statement, cash ledger, and the total of all client subledgers to match identically.';
    }
    if (lower.includes('case') || lower.includes('matter') || lower.includes('docket')) {
      if (matters.length === 0) {
        return `No active matters are currently assigned to your view in ${tenant.firmName}.`;
      }
      const preview = matters
        .slice(0, 5)
        .map((m) => `• ${m.title} (${m.matterNumber} — ${m.status})`)
        .join('\n');
      return `Your accessible matters in ${tenant.firmName}:\n${preview}`;
    }
    if (lower.includes('ledes') || lower.includes('bill') || lower.includes('invoice')) {
      return 'LEDES 1998B utilizes UTBMS standardized activity codes (e.g., A100 for research, A103 for document drafting, A106 for court appearances) for electronic legal billing.';
    }
    if (lower.includes('motion') || lower.includes('stay') || lower.includes('injunction')) {
      return `Statutory grounds for an urgent motion / interim injunction:
1. Prima facie case with high probability of success.
2. Irreparable injury not compensable by damages.
3. Balance of convenience favoring the preservation of status quo.`;
    }
    return `All accessible dockets and workspace records are verified for ${tenant.firmName}.`;
  };

  interface ToDoItem {
    id: number;
    text: string;
    status: string;
    endDate: string;
    done: boolean;
  }

  // To-Do list state with tenant & user scoped localStorage persistence
  const [toDoItems, setToDoItems] = useState<ToDoItem[]>(() => {
    try {
      const saved = localStorage.getItem(todoStorageKey);
      if (saved) return JSON.parse(saved);
    } catch {
      // Ignore storage read issues
    }
    return [];
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem(todoStorageKey);
      setToDoItems(saved ? JSON.parse(saved) : []);
    } catch {
      setToDoItems([]);
    }
  }, [todoStorageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(todoStorageKey, JSON.stringify(toDoItems));
    } catch {
      // Ignore storage write issues
    }
  }, [toDoItems, todoStorageKey]);

  useEffect(() => {
    if (showChatModal) {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages, isThinking, showChatModal]);

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const promptToSend = inputChatText.trim();
    if (!promptToSend || isThinking) return;

    const userMessage: AssistantMessage = {
      id: `usr-${Date.now()}`,
      sender: 'user',
      text: promptToSend,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMessage]);
    setInputChatText('');
    setIsThinking(true);

    try {
      const idToken = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) {
        headers.Authorization = `Bearer ${idToken}`;
      }

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: promptToSend,
          chatHistory: chatMessages.slice(-8).map((m) => ({
            sender: m.sender,
            text: m.text,
          })),
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();

      const botMessage: AssistantMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: data.text || getDirectClientAnswer(promptToSend),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setChatMessages((prev) => [...prev, botMessage]);
    } catch {
      const botMessage: AssistantMessage = {
        id: `bot-${Date.now()}`,
        sender: 'bot',
        text: getDirectClientAnswer(promptToSend),
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, botMessage]);
    } finally {
      setIsThinking(false);
    }
  };

  const renderInlineStyles = (str: string) => {
    const parts = str.split(/(\*\*.*?\*\*|\*.*?\*)/g);
    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={i} className="font-bold text-slate-900">{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('*') && part.endsWith('*')) {
        return <em key={i} className="italic text-slate-700">{part.slice(1, -1)}</em>;
      }
      return part;
    });
  };

  const renderFormattedText = (text: string) => {
    return text.split('\n').map((line, lIdx) => {
      if (line.startsWith('```')) return null;
      if (line.startsWith('### ')) {
        return (
          <h4 key={lIdx} className="font-bold text-slate-900 text-xs mt-1.5 mb-0.5 border-b border-slate-100 pb-0.5">
            {line.replace('### ', '')}
          </h4>
        );
      }
      if (line.startsWith('- ') || line.startsWith('• ')) {
        const content = line.replace(/^[-•]\s+/, '');
        return (
          <div key={lIdx} className="flex items-start space-x-1.5 my-0.5 ml-1">
            <span className="text-cyan-600 font-bold">•</span>
            <span>{renderInlineStyles(content)}</span>
          </div>
        );
      }
      if (/^\d+\.\s+/.test(line)) {
        return (
          <div key={lIdx} className="my-0.5 ml-1 flex items-start space-x-1.5">
            <span className="text-blue-600 font-bold">{line.match(/^\d+\./)?.[0]}</span>
            <span>{renderInlineStyles(line.replace(/^\d+\.\s+/, ''))}</span>
          </div>
        );
      }
      if (!line.trim()) return <div key={lIdx} className="h-1" />;
      return <p key={lIdx} className="my-0.5">{renderInlineStyles(line)}</p>;
    });
  };

  const [newToDoText, setNewToDoText] = useState('');
  const [showAddToDoModal, setShowAddToDoModal] = useState(false);

  const toggleToDoDone = (id: number) => {
    setToDoItems((prev: any[]) =>
      prev.map((item) => (item.id === id ? { ...item, done: !item.done } : item))
    );
  };

  const handleAddToDo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newToDoText.trim()) return;
    setToDoItems((prev: any[]) => [
      {
        id: Date.now(),
        text: newToDoText.trim(),
        status: 'In Progress',
        endDate: '03.01.2025',
        done: false,
      },
      ...prev,
    ]);
    setNewToDoText('');
    setShowAddToDoModal(false);
  };

  // Interactive Tasks list state (Screenshot 392)
  const [myTasks, setMyTasks] = useState([
    { id: 1, title: 'goal for august', progress: 65, isOverdue: true, endDate: '09.01.2024', checked: false },
    { id: 2, title: 'washrooms from 10th to 15th floor', progress: 40, isOverdue: true, endDate: '08.30.2024', checked: false },
    { id: 3, title: 'task 1', progress: 80, isOverdue: true, endDate: '09.11.2024', checked: false },
    { id: 4, title: 'Court session', progress: 50, isOverdue: true, endDate: '10.15.2024', checked: false },
    { id: 5, title: 'Court session', progress: 30, isOverdue: true, endDate: '10.17.2024', checked: false },
    { id: 6, title: 'Court hearing on 25th', progress: 90, isOverdue: true, endDate: '10.25.2024', checked: false },
  ]);

  const toggleTaskChecked = (id: number) => {
    setMyTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, checked: !t.checked } : t))
    );
  };

  // Cases List derived strictly from tenant & client-scoped matters
  const myCasesList = matters.slice(0, 9).map((m) => ({
    id: m.id,
    name: m.title,
    endDate: m.openedDate,
    isOverdue: m.status === 'Pending Conflict Clearance',
  }));

  // Recently Paid Invoices (Screenshot 392)
  const recentlyPaidInvoices = [
    { id: 'inv_42', code: '[INV]-2026-Jul-29-0042', amount: 50000, client: 'Apex Health Holdings', date: '29 Jul 2026' },
    { id: 'inv_40', code: 'INV-2025-Sep-03-0040', amount: 20000, client: 'NOVA3 Commercial', date: '03 Sep 2025' },
    { id: 'inv_39', code: 'INV-2025-Mar-13-0039', amount: 20000, client: 'Muthaiga Residency Assn', date: '13 Mar 2025' },
    { id: 'inv_37', code: 'INV-2025-Feb-17-0037', amount: 8000, client: 'Radol Lenana Properties', date: '17 Feb 2025' },
    { id: 'inv_36', code: 'INV-2024-Oct-22-0036', amount: 100000, client: 'Vanguard Bio Retainer', date: '22 Oct 2024' },
  ];

  // Recent Activities (Screenshot 390)
  const recentActivities = [
    {
      id: 1,
      user: 'Admin',
      timeAgo: '2 days ago',
      title: 'Task Information Update! MATTERS COMING UP ON 16TH SEPTEMBER 2026',
      badge: 'TASK UPDATE',
    },
    {
      id: 2,
      user: 'Admin',
      timeAgo: '2 months ago',
      title: 'Save Case Details Test',
      badge: 'CASE SAVED',
    },
    {
      id: 3,
      user: 'Admin',
      timeAgo: '2 months ago',
      title: 'Expense information added ABSA 3000',
      badge: 'EXPENSE ADDED',
    },
    {
      id: 4,
      user: 'Admin',
      timeAgo: '2 months ago',
      title: 'Create Estimate [INV]-2026-Jul-29-0001',
      badge: 'ESTIMATE CREATED',
    },
    {
      id: 5,
      user: 'Admin',
      timeAgo: '2 months ago',
      title: 'Deposit information added ABSA 50000',
      badge: 'DEPOSIT ADDED',
    },
  ];

  // Announcements List (Screenshot 393)
  const [announcements, setAnnouncements] = useState([
    {
      id: 1,
      title: 'Court Vacation Schedule Announced',
      date: '15 Sep 2026',
      content: 'High Court recess commences next month. All urgent conservatory and injunction motions must be lodged by Friday.',
    },
    {
      id: 2,
      title: 'Client Trust Account Reconciliation Notice',
      date: '01 Sep 2026',
      content: 'All associate attorneys must submit their September LEDES time logs for monthly trust ledger audit.',
    },
  ]);
  const [showAddAnnouncementModal, setShowAddAnnouncementModal] = useState(false);
  const [newAnnounceTitle, setNewAnnounceTitle] = useState('');
  const [newAnnounceContent, setNewAnnounceContent] = useState('');

  const handleAddAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAnnounceTitle.trim()) return;
    setAnnouncements((prev) => [
      {
        id: Date.now(),
        title: newAnnounceTitle.trim(),
        date: 'Today',
        content: newAnnounceContent.trim() || 'Internal firm notice.',
      },
      ...prev,
    ]);
    setNewAnnounceTitle('');
    setNewAnnounceContent('');
    setShowAddAnnouncementModal(false);
  };

  // Recharts Chart Mock Data
  // 1. Goal Reports Bar Chart (Screenshot 391: 12 bars with 45° angled labels)
  const goalReportsData = [
    { name: 'Total Income', value: 50000 },
    { name: 'Income By Bank', value: 45000 },
    { name: 'Total Expense', value: 3000 },
    { name: 'Expense By Bank', value: 2800 },
    { name: 'Invoice Goal', value: 65000 },
    { name: 'Estimate Goal', value: 12000 },
    { name: 'Payment Goal', value: 48000 },
    { name: 'Task Done Goal', value: 18000 },
    { name: 'Resolved Bugs Goal', value: 5000 },
    { name: 'Leads to Client', value: 24000 },
    { name: 'Client Converted', value: 21000 },
    { name: 'Project Goal', value: 35000 },
  ];

  // 2. Expense Report Area Chart (Screenshot 393: 12 months with peak in July)
  const monthlyExpenseData = [
    { month: 'Jan', amount: 0 },
    { month: 'Feb', amount: 200 },
    { month: 'Mar', amount: 150 },
    { month: 'Apr', amount: 400 },
    { month: 'May', amount: 350 },
    { month: 'Jun', amount: 600 },
    { month: 'Jul', amount: 3000 }, // Peak as shown in screenshot
    { month: 'Aug', amount: 450 },
    { month: 'Sep', amount: 300 },
    { month: 'Oct', amount: 200 },
    { month: 'Nov', amount: 100 },
    { month: 'Dec', amount: 150 },
  ];

  // 3. Income Report Area Chart (Screenshot 394: 12 months with peak in July at 50,000)
  const monthlyIncomeData = [
    { month: 'Jan', amount: 0 },
    { month: 'Feb', amount: 4000 },
    { month: 'Mar', amount: 6500 },
    { month: 'Apr', amount: 8000 },
    { month: 'May', amount: 12000 },
    { month: 'Jun', amount: 15000 },
    { month: 'Jul', amount: 50000 }, // Peak
    { month: 'Aug', amount: 22000 },
    { month: 'Sep', amount: 18000 },
    { month: 'Oct', amount: 14000 },
    { month: 'Nov', amount: 9000 },
    { month: 'Dec', amount: 11000 },
  ];

  // 4. Finance Overview Comparison (Screenshot 391: Income vs Expense)
  const financeOverviewData = [
    { month: 'Jan', income: 0, expense: 0 },
    { month: 'Feb', income: 4000, expense: 200 },
    { month: 'Mar', income: 6500, expense: 150 },
    { month: 'Apr', income: 8000, expense: 400 },
    { month: 'May', income: 12000, expense: 350 },
    { month: 'Jun', income: 15000, expense: 600 },
    { month: 'Jul', income: 50000, expense: 3000 },
    { month: 'Aug', income: 22000, expense: 450 },
    { month: 'Sep', income: 18000, expense: 300 },
    { month: 'Oct', income: 14000, expense: 200 },
    { month: 'Nov', income: 9000, expense: 100 },
    { month: 'Dec', income: 11000, expense: 150 },
  ];

  // 5. Payments Report Data (Screenshot 395)
  const paymentsReportData = [
    { month: 'Jan', payments: 0 },
    { month: 'Feb', payments: 3500 },
    { month: 'Mar', payments: 5000 },
    { month: 'Apr', payments: 7200 },
    { month: 'May', payments: 10500 },
    { month: 'Jun', payments: 14000 },
    { month: 'Jul', payments: 48000 },
    { month: 'Aug', payments: 20000 },
    { month: 'Sep', payments: 16500 },
    { month: 'Oct', payments: 12000 },
    { month: 'Nov', payments: 8000 },
    { month: 'Dec', payments: 9500 },
  ];

  if (isClientRole) {
    const clientTrustTotal = matters.reduce((sum, m) => sum + (Number(m.trustBalance) || 0), 0);
    return (
      <div className="space-y-5 pb-12 select-none text-slate-800">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2 border-b border-slate-200/80 gap-3">
          <div className="flex items-center space-x-2">
            <h1 className="text-xl font-bold text-slate-900 tracking-tight font-sans">
              Client Portal
            </h1>
            <span className="text-xs text-slate-400 font-mono hidden md:inline">
              / {tenant.firmName}
            </span>
          </div>
          <div className="text-slate-600 font-medium text-xs sm:text-right">
            <span>{currentDateTime}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] text-slate-500 font-semibold uppercase">Your Active Matters</div>
            <div className="text-2xl font-bold text-slate-900 font-mono mt-1">{matters.length}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
            <div className="text-[11px] text-slate-500 font-semibold uppercase">Your Trust Escrow Balance</div>
            <div className="text-2xl font-bold text-emerald-700 font-mono mt-1">{fmt(clientTrustTotal)}</div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs flex items-center justify-between">
            <div>
              <div className="text-[11px] text-slate-500 font-semibold uppercase">Client Documents</div>
              <div className="text-xs text-slate-600 mt-1">View your uploaded & shared files</div>
            </div>
            <button
              onClick={() => onNavigate('documents-files')}
              className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white rounded-lg text-xs font-bold"
            >
              Open Vault
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">Your Matters</h2>
              <button
                onClick={() => onNavigate('cases')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
              >
                View all
              </button>
            </div>
            {myCasesList.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No matters assigned to your client account yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#FAFBFD] text-slate-500 font-bold border-b border-slate-100">
                    <tr>
                      <th className="py-2.5 px-4 font-semibold">Case Name</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Opened</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {myCasesList.map((c) => {
                      const matchedMatter = matters.find((m) => m.id === c.id);
                      return (
                        <tr
                          key={c.id}
                          onClick={() => matchedMatter && setSelectedMatterForModal(matchedMatter)}
                          className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                        >
                          <td className="py-2.5 px-4 font-medium text-slate-900">{c.name}</td>
                          <td className="py-2.5 px-4 text-right font-mono text-slate-600 text-xs">{c.endDate}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">Firm Announcements</h2>
            <div className="space-y-2.5 text-xs">
              {announcements.map((ann) => (
                <div key={ann.id} className="p-3 bg-slate-50 rounded-md border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">{ann.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{ann.date}</span>
                  </div>
                  <p className="text-slate-600 text-xs mt-1 leading-relaxed">{ann.content}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 pb-12 select-none text-slate-800">
      {/* 1. Breadcrumb & Clock In Bar (Screenshot 389) */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-2 border-b border-slate-200/80 gap-3">
        <div className="flex items-center space-x-2">
          <h1 className="text-xl font-bold text-slate-900 tracking-tight font-sans">
            Dashboard
          </h1>
          <span className="text-xs text-slate-400 font-mono hidden md:inline">
            / {tenant.firmName}
          </span>
        </div>

        <div className="flex items-center space-x-3 text-xs">
          {/* Dynamic Date & Time */}
          <div className="text-slate-600 font-medium text-xs sm:text-right">
            <span>{currentDateTime || 'Saturday 19th September - 2026, Time 15:51:15'}</span>
          </div>

          {/* Clock In / Clock Out Button (Screenshot 389) */}
          <button
            onClick={() => {
              if (isClockedIn) {
                setIsClockedIn(false);
              } else {
                setIsClockedIn(true);
                setClockInDurationSeconds(0);
              }
            }}
            className={`px-3.5 py-1.5 rounded-md font-bold text-xs flex items-center space-x-1.5 transition-all shadow-xs ${
              isClockedIn
                ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{isClockedIn ? `${t('dashboard.clock_out', 'Clock Out')} (${formatTimerDuration(clockInDurationSeconds)})` : t('dashboard.clock_in', 'Clock In')}</span>
          </button>
        </div>
      </div>

      {/* 2. Currency Switcher Controls */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        {/* Currency Switcher (Defaults to KES from screenshot) */}
        <div className="flex items-center space-x-1 bg-white border border-slate-200 rounded-md p-1 shadow-2xs text-xs font-mono">
          <span className="text-[10px] text-slate-400 uppercase px-1 font-sans">{t('dashboard.currency', 'Currency')}:</span>
          <button
            onClick={() => setCurrency('KES')}
            className={`px-2 py-0.5 rounded text-xs font-bold transition-colors ${
              currency === 'KES'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            KES
          </button>
          <button
            onClick={() => setCurrency('USD')}
            className={`px-2 py-0.5 rounded text-xs font-bold transition-colors ${
              currency === 'USD'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            USD ($)
          </button>
        </div>
      </div>

      {/* 3. The 3 Big KPI Stat Cards (2x2 Grid inside each, Screenshot 389) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Card 1: Invoicing & Payment Tracker */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
            {/* Top-Left: Invoice Today */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <ShoppingCart className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-900 font-mono">
                  {fmt(0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.invoice_today', 'Invoice Today')}</div>
              <button
                onClick={() => onNavigate('billing')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Top-Right: Payment Today */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <Banknote className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-900 font-mono">
                  {fmt(0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.payment_today', 'Payment Today')}</div>
              <button
                onClick={() => onNavigate('trust')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Left: Paid Amount */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <Banknote className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-bold text-slate-900 font-mono truncate">
                  {fmt(24742397.2)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.paid_amount', 'Paid Amount')}</div>
              <button
                onClick={() => onNavigate('trust')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Right: Due Amount (Red Dollar Icon) */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <DollarSign className="w-4 h-4 text-rose-600 font-bold" />
                <span className="text-xs font-bold text-slate-900 font-mono truncate">
                  {fmt(41496560.8)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.due_amount', 'Due Amount')}</div>
              <button
                onClick={() => onNavigate('billing')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 2: Income & Expense Ledger */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
            {/* Top-Left: Income Today (Cyan Plus) */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <div className="w-4 h-4 rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center font-bold text-xs">
                  +
                </div>
                <span className="text-xs font-bold text-slate-900 font-mono">
                  {fmt(0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.income_today', 'Income Today')}</div>
              <button
                onClick={() => onNavigate('trust')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Top-Right: Expense Today (Red Minus) */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <div className="w-4 h-4 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs">
                  -
                </div>
                <span className="text-xs font-bold text-slate-900 font-mono">
                  {fmt(0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.expense_today', 'Expense Today')}</div>
              <button
                onClick={() => onNavigate('billing')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Left: Total Income (Cyan Plus) */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <div className="w-4 h-4 rounded-full bg-cyan-100 text-cyan-600 flex items-center justify-center font-bold text-xs">
                  +
                </div>
                <span className="text-xs font-bold text-slate-900 font-mono truncate">
                  {fmt(23042397.2)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.total_income', 'Total Income')}</div>
              <button
                onClick={() => onNavigate('trust')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Right: Total Expense (Red Minus) */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <div className="w-4 h-4 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center font-bold text-xs">
                  -
                </div>
                <span className="text-xs font-bold text-slate-900 font-mono truncate">
                  {fmt(14263272.0)}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.total_expense', 'Total Expense')}</div>
              <button
                onClick={() => onNavigate('billing')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>

        {/* Card 3: Operations & Dockets */}
        <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
          <div className="grid grid-cols-2 divide-x divide-y divide-slate-100">
            {/* Top-Left: In Progress Task */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <Server className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-bold text-slate-900 font-mono">1</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.in_progress_task', 'In Progress Task')}</div>
              <button
                onClick={() => onNavigate('matters')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Top-Right: Open Tickets */}
            <div className="p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <Ticket className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-bold text-slate-900 font-mono">1</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.open_tickets', 'Open Tickets')}</div>
              <button
                onClick={() => onNavigate('matters')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>

            {/* Bottom-Span: In Progress Cases */}
            <div className="col-span-2 p-3.5 space-y-1">
              <div className="flex items-center space-x-2 text-slate-500">
                <Folder className="w-4 h-4 text-rose-600" />
                <span className="text-xs font-bold text-slate-900 font-mono">12</span>
              </div>
              <div className="text-[11px] text-slate-500 font-medium">{t('dashboard.in_progress_cases', 'In Progress Cases')}</div>
              <button
                onClick={() => onNavigate('matters')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium flex items-center space-x-1 pt-1"
              >
                <span>{t('dashboard.more_info', 'More info')}</span>
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tabbed Status Header Bar & Summary Stats (Screenshot 389) */}
      <div className="bg-white rounded-lg border border-slate-200 shadow-2xs overflow-hidden">
        {/* Grey Status Tab Pills */}
        <div className="flex flex-wrap items-center border-b border-slate-200 bg-[#EBF0F5]/60 text-xs font-medium">
          {[
            { id: 'cases', label: `${t('dashboard.overdue_cases', 'Overdue Cases')}(17)` },
            { id: 'tasks', label: `${t('dashboard.overdue_tasks', 'Overdue Tasks')}(16)` },
            { id: 'invoices', label: `${t('dashboard.overdue_invoices', 'Overdue Invoice')}(39)` },
            { id: 'estimate', label: `${t('dashboard.expired_estimates', 'Expired Estimate')}(0)` },
            { id: 'bugs', label: `${t('dashboard.unconfirmed_bugs', 'Unconfirmed Bugs')}(0)` },
            { id: 'opportunities', label: `${t('dashboard.overdue_opportunities', 'Overdue Opportunities')}(3)` },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveStatusTab(tab.id)}
              className={`px-4 py-2.5 transition-colors border-r border-slate-200/80 font-medium text-[11px] sm:text-xs ${
                activeStatusTab === tab.id
                  ? 'bg-white text-cyan-700 font-bold border-t-2 border-t-cyan-500'
                  : 'text-slate-600 hover:bg-white/80 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* 6 Quick Metrics Summary Strip (Screenshot 389) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-x divide-y lg:divide-y-0 divide-slate-100 p-2 sm:p-3 text-center">
          <div className="p-2">
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono">5</div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.complete_cases', 'Complete Cases')}</div>
          </div>
          <div className="p-2">
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono">2</div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.complete_tasks', 'Complete Tasks')}</div>
          </div>
          <div className="p-2">
            <div className="text-xs sm:text-sm font-bold text-slate-900 font-mono truncate">
              {fmt(66238958.0)}
            </div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.total_invoice_amount', 'Total Invoice Amount')}</div>
          </div>
          <div className="p-2">
            <div className="text-xs sm:text-sm font-bold text-slate-900 font-mono truncate">
              {fmt(0)}
            </div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.total_estimate', 'Total Estimate')}</div>
          </div>
          <div className="p-2">
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono">0</div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.resolved_bugs', 'Resolved Bugs')}</div>
          </div>
          <div className="p-2">
            <div className="text-base sm:text-lg font-bold text-slate-900 font-mono">0</div>
            <div className="text-[10px] text-slate-500 font-medium">{t('dashboard.won_opportunities', 'Won Opportunities')}</div>
          </div>
        </div>
      </div>

      {/* 5. Two-Column Dashboard Grid (Screenshots 390 - 395) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* ========================================================
            LEFT COLUMN
        ======================================================== */}
        <div className="space-y-4">
          {/* Card L1: Recent Activities (Screenshot 390) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.recent_activities', 'Recent Activities')}</h2>
              <button
                onClick={() => onNavigate('matters')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
              >
                {t('dashboard.view_all', 'View all')}
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {recentActivities.map((act) => (
                <div key={act.id} className="p-3.5 flex items-start space-x-3 hover:bg-slate-50/70 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold text-xs flex-shrink-0">
                    A
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <span className="font-bold text-slate-900">{act.user}</span>
                      <span className="text-[10px] text-slate-400">{act.timeAgo}</span>
                    </div>
                    <p className="text-slate-700 font-medium text-xs mt-0.5 leading-snug">
                      {act.title}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Card L2: Goal Reports (Screenshot 391, Recharts Bar Chart with angled labels) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.goal_reports', 'Goal Reports')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">{t('dashboard.select_month', 'Select Month *')}</span>
                <div className="relative">
                  <input
                    type="month"
                    value={goalMonth}
                    onChange={(e) => setGoalMonth(e.target.value)}
                    className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            {/* Recharts Bar Chart */}
            <div className="h-64 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={goalReportsData} margin={{ top: 10, right: 10, left: -20, bottom: 45 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#64748B', fontSize: 10 }}
                    interval={0}
                    angle={-45}
                    textAnchor="end"
                  />
                  <YAxis tick={{ fill: '#64748B', fontSize: 10 }} />
                  <Tooltip
                    formatter={(val: any) => [fmt(Number(val)), 'Amount']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Bar dataKey="value" fill="#0EA5E9" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card L3: Recently Paid Invoices (Screenshot 392) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.recently_paid_invoices', 'Recently Paid Invoices')}</h2>
              <button
                onClick={() => onNavigate('billing')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
              >
                {t('dashboard.view_all', 'View all')}
              </button>
            </div>

            <div className="divide-y divide-slate-100 text-xs">
              {recentlyPaidInvoices.map((inv) => {
                const isCollapsed = collapsedInvoices[inv.id];
                return (
                  <div key={inv.id} className="p-3 hover:bg-slate-50/70 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span className="font-mono text-cyan-700 font-bold text-xs">{inv.code}</span>
                        <span className="text-slate-500">-</span>
                        <span className="font-bold text-slate-900 font-mono">{fmt(inv.amount)}</span>
                      </div>
                      <button
                        onClick={() => toggleInvoiceCollapse(inv.id)}
                        className="px-2 py-0.5 text-xs text-slate-500 hover:text-slate-800 font-mono"
                      >
                        {isCollapsed ? '[+]' : '[-]'}
                      </button>
                    </div>

                    {!isCollapsed && (
                      <div className="mt-1.5 pl-2 text-[11px] text-slate-500 flex items-center justify-between border-l-2 border-cyan-400">
                        <span>{t('dashboard.client', 'Client')}: <strong className="text-slate-700">{inv.client}</strong></span>
                        <span className="font-mono">{inv.date}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="p-3 bg-slate-50/60 border-t border-slate-100 text-right text-xs text-slate-600 font-mono">
              {t('dashboard.total_receipts', 'Total Receipts')}: <strong className="text-slate-900 font-bold">{fmt(198000)}</strong>
            </div>
          </div>

          {/* Card L4: Announcements (Screenshot 393) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.announcements', 'Announcements')}</h2>
              <button
                onClick={() => setShowAddAnnouncementModal(true)}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-bold flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>{t('dashboard.add_notice', 'Add Notice')}</span>
              </button>
            </div>

            <div className="space-y-2.5 text-xs">
              {announcements.map((ann) => (
                <div key={ann.id} className="p-3 bg-slate-50 rounded-md border border-slate-100">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">{ann.title}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{ann.date}</span>
                  </div>
                  <p className="text-slate-600 text-xs mt-1 leading-relaxed">{ann.content}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Card L5: Expense Report (Screenshot 393: Recharts Area Chart across 12 months with peak in July) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.expense_report', 'Expense Report')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">{t('dashboard.select_year', 'Select Year *')}</span>
                <input
                  type="number"
                  value={expenseYear}
                  onChange={(e) => setExpenseYear(e.target.value)}
                  className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                />
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyExpenseData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [fmt(Number(val)), 'Expense']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#0EA5E9"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#expenseGrad)"
                    dot={{ r: 3, fill: '#0EA5E9' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card L6: Income Reports (Screenshot 394: Recharts Area Chart with peak in July) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.income_reports', 'Income Reports')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">{t('dashboard.select_year', 'Select Year *')}</span>
                <input
                  type="number"
                  value={incomeYear}
                  onChange={(e) => setIncomeYear(e.target.value)}
                  className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                />
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyIncomeData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [fmt(Number(val)), 'Income']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="amount"
                    stroke="#10B981"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                    dot={{ r: 3, fill: '#10B981' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* ========================================================
            RIGHT COLUMN
        ======================================================== */}
        <div className="space-y-4">
          {/* Card R1: My Case (Screenshot 390, Overdue Badges + Dates) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.my_case', 'My Case')}</h2>
              <button
                onClick={() => onNavigate('cases')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
              >
                {t('dashboard.view_all', 'View all')}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFBFD] text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{t('dashboard.case_name', 'Case Name')}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t('dashboard.end_date', 'End Date')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myCasesList.map((c) => {
                    const matchedMatter = matters.find((m) => m.id === c.id);
                    return (
                      <tr
                        key={c.id}
                        onClick={() => {
                          if (matchedMatter) {
                            setSelectedMatterForModal(matchedMatter);
                          }
                        }}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {c.name}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center space-x-1.5">
                            {c.isOverdue && (
                              <span className="px-2 py-0.5 rounded-sm bg-rose-600 text-white font-bold text-[10px]">
                                {t('dashboard.overdue', 'Overdue')}
                              </span>
                            )}
                            <span className="font-mono text-slate-600 text-xs">{c.endDate}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card R2: Finance Overview (Screenshot 391, Annual KPI + Comparison Area Chart) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.finance_overview', 'Finance Overview')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <input
                  type="number"
                  value={financeYear}
                  onChange={(e) => setFinanceYear(e.target.value)}
                  className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                />
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            {/* 3 Summary figures matching Screenshot 391 */}
            <div className="grid grid-cols-3 gap-2 pt-1 text-center font-mono">
              <div className="p-2 bg-slate-50 rounded-md border border-slate-100">
                <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">{fmt(50000)}</div>
                <div className="text-[10px] text-slate-500 font-sans mt-0.5">{t('dashboard.total_annual_income', 'Total Annual Income')}</div>
              </div>
              <div className="p-2 bg-slate-50 rounded-md border border-slate-100">
                <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">{fmt(3000)}</div>
                <div className="text-[10px] text-slate-500 font-sans mt-0.5">{t('dashboard.total_annual_expense', 'Total Annual Expense')}</div>
              </div>
              <div className="p-2 bg-slate-50 rounded-md border border-slate-100">
                <div className="text-xs sm:text-sm font-bold text-emerald-700 truncate">{fmt(47000)}</div>
                <div className="text-[10px] text-slate-500 font-sans mt-0.5">{t('dashboard.total_annual_profit', 'Total Annual Profit')}</div>
              </div>
            </div>

            {/* Legend checkboxes matching Screenshot 391 */}
            <div className="flex items-center space-x-4 pt-1 text-xs">
              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showExpenseLine}
                  onChange={(e) => setShowExpenseLine(e.target.checked)}
                  className="rounded text-cyan-500 focus:ring-cyan-500"
                />
                <span className="text-slate-700 font-medium text-xs">{t('dashboard.expense_today', 'Expense')}</span>
              </label>

              <label className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={showIncomeLine}
                  onChange={(e) => setShowIncomeLine(e.target.checked)}
                  className="rounded text-emerald-500 focus:ring-emerald-500"
                />
                <span className="text-slate-700 font-medium text-xs">{t('dashboard.income_today', 'Income')}</span>
              </label>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-56 w-full pt-1">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={financeOverviewData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [fmt(Number(val)), '']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                  />
                  {showIncomeLine && (
                    <Area
                      type="monotone"
                      dataKey="income"
                      stroke="#10B981"
                      strokeWidth={2}
                      fillOpacity={0.15}
                      fill="#10B981"
                      dot={{ r: 3, fill: '#10B981' }}
                    />
                  )}
                  {showExpenseLine && (
                    <Area
                      type="monotone"
                      dataKey="expense"
                      stroke="#0EA5E9"
                      strokeWidth={2}
                      fillOpacity={0.15}
                      fill="#0EA5E9"
                      dot={{ r: 3, fill: '#0EA5E9' }}
                    />
                  )}
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Card R3: Income Vs Expense Month Selector */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.income_vs_expense', 'Income Vs Expense')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">{t('dashboard.select_month', 'Select Month *')}</span>
                <input
                  type="month"
                  value={incomeVsExpenseMonth}
                  onChange={(e) => setIncomeVsExpenseMonth(e.target.value)}
                  className="pl-2 pr-6 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                />
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-md border border-slate-100 flex items-center justify-between text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">{t('dashboard.recorded_inflow', 'Recorded Inflow')}</span>
                <span className="font-bold text-emerald-600 text-sm">{fmt(50000)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">{t('dashboard.operating_outflow', 'Operating Outflow')}</span>
                <span className="font-bold text-rose-600 text-sm">{fmt(3000)}</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-400 block font-sans uppercase">{t('dashboard.net_margin', 'Net Margin')}</span>
                <span className="font-bold text-slate-900 text-sm">{fmt(47000)}</span>
              </div>
            </div>
          </div>

          {/* Card R4: My Tasks (Screenshot 392, Progress Bar + Overdue Badges) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.my_tasks', 'My Tasks')}</h2>
              <button
                onClick={() => onNavigate('matters')}
                className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
              >
                {t('dashboard.view_all', 'View all')}
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFBFD] text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">{t('dashboard.task_name', 'Task Name')}</th>
                    <th className="py-2.5 px-4 font-semibold text-right">{t('dashboard.end_date', 'End Date')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {myTasks.map((tItem) => (
                    <tr key={tItem.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-4">
                        <div className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            checked={tItem.checked}
                            onChange={() => toggleTaskChecked(tItem.id)}
                            className="rounded text-cyan-600 focus:ring-cyan-500"
                          />
                          <div className="min-w-0">
                            <span
                              className={`font-medium block truncate ${
                                tItem.checked ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {tItem.title}
                            </span>
                            {/* Blue Progress Bar (Screenshot 392) */}
                            <div className="w-28 bg-slate-200 rounded-full h-1.5 mt-1 overflow-hidden">
                              <div
                                className="bg-cyan-500 h-1.5 rounded-full"
                                style={{ width: `${tItem.progress}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center space-x-1.5">
                          {tItem.isOverdue && (
                            <span className="px-2 py-0.5 rounded-sm bg-rose-600 text-white font-bold text-[10px]">
                              {t('dashboard.overdue', 'Overdue')}
                            </span>
                          )}
                          <span className="font-mono text-slate-600 text-xs">{tItem.endDate}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card R5: To Do List (Screenshot 393, Add new button) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.to_do_list', 'To Do List')}</h2>
                <span className="text-slate-300">|</span>
                <button
                  onClick={() => onNavigate('tasks')}
                  className="text-[11px] text-cyan-600 hover:text-cyan-700 font-medium"
                >
                  {t('dashboard.view_all', 'View all')}
                </button>
              </div>

              {/* Green Add New Button (Screenshot 393) */}
              <button
                onClick={() => setShowAddToDoModal(true)}
                className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center space-x-1"
              >
                <Plus className="w-3 h-3" />
                <span>{t('dashboard.add_new', 'Add new')}</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#FAFBFD] text-slate-500 font-bold border-b border-slate-100">
                  <tr>
                    <th className="py-2 px-3 font-semibold">{t('dashboard.what_to_do', 'What To Do')}</th>
                    <th className="py-2 px-3 font-semibold">{t('dashboard.status', 'Status')}</th>
                    <th className="py-2 px-3 font-semibold text-right">{t('dashboard.end_date', 'End Date')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {toDoItems.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3">
                        <label className="flex items-center space-x-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={item.done}
                            onChange={() => toggleToDoDone(item.id)}
                            className="rounded text-cyan-600 focus:ring-cyan-500"
                          />
                          <span
                            className={`font-medium ${
                              item.done ? 'line-through text-slate-400' : 'text-slate-800'
                            }`}
                          >
                            {item.text}
                          </span>
                        </label>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.done
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {item.done ? t('dashboard.completed', 'Completed') : item.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-slate-600 text-xs">
                        {item.endDate}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Card R6: Payments Report (Screenshot 395) */}
          <div className="bg-white rounded-lg border border-slate-200 border-t-2 border-t-cyan-500 shadow-2xs p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 tracking-tight">{t('dashboard.payments_report', 'Payments Report')}</h2>

              <div className="flex items-center space-x-1.5 text-xs">
                <span className="text-slate-500 text-[11px]">{t('dashboard.select_year', 'Select Year *')}</span>
                <input
                  type="number"
                  value={paymentsYear}
                  onChange={(e) => setPaymentsYear(e.target.value)}
                  className="w-16 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-700"
                />
                <button className="px-2.5 py-1 bg-cyan-600 hover:bg-cyan-700 text-white rounded text-xs font-bold transition-colors">
                  {t('dashboard.search', 'Search')}
                </button>
              </div>
            </div>

            {/* Recharts Area Chart */}
            <div className="h-56 w-full pt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={paymentsReportData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="paymentsGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                  <XAxis dataKey="month" tick={{ fill: '#64748B', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    formatter={(val: any) => [fmt(Number(val)), 'Payments']}
                    contentStyle={{ backgroundColor: '#0F172A', color: '#fff', borderRadius: '8px', fontSize: '11px' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="payments"
                    stroke="#0EA5E9"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#paymentsGrad)"
                    dot={{ r: 3, fill: '#0EA5E9' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Floating AI Chat Support Widget in Bottom Right (Screenshot 389 - 395) */}
      <div className="fixed bottom-6 right-6 z-50">
        <button
          onClick={() => setShowChatModal(!showChatModal)}
          className="relative w-14 h-14 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 text-white shadow-2xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all ring-4 ring-white/80"
          title="Open Vano-Techies LLP Assistant & Support"
        >
          <MessageSquare className="w-6 h-6" />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-2 ring-white animate-ping" />
          <span className="absolute top-0 right-0 w-3.5 h-3.5 bg-emerald-500 rounded-full ring-2 ring-white" />
        </button>

        {showChatModal && (
          <div className="absolute bottom-16 right-0 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col h-[480px] animate-in fade-in zoom-in-95">
            {/* Chatbot Header */}
            <div className="p-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between shadow-xs">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-sm shadow-inner">
                  💬
                </div>
                <div>
                  <div className="font-bold text-sm">Vano-Techies Assistant</div>
                  <div className="text-[10px] text-blue-100 flex items-center space-x-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Online</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowChatModal(false)}
                className="p-1 rounded-lg text-white/80 hover:text-white hover:bg-white/20 transition-colors"
                title="Close Chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Messages body */}
            <div className="flex-1 p-3.5 overflow-y-auto space-y-3 text-xs bg-slate-50/70">
              {chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 text-slate-400 space-y-2">
                  <div className="w-10 h-10 rounded-full bg-slate-200/70 flex items-center justify-center text-slate-500">
                    <MessageSquare className="w-5 h-5 text-slate-500" />
                  </div>
                  <p className="text-xs font-medium text-slate-600">Ask any question to get an immediate direct answer.</p>
                </div>
              ) : (
                chatMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] p-3 rounded-2xl leading-relaxed shadow-2xs ${
                        m.sender === 'user'
                          ? 'bg-blue-600 text-white rounded-br-xs'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                      }`}
                    >
                      <div className="whitespace-pre-wrap">{renderFormattedText(m.text)}</div>
                      <div
                        className={`text-[9px] mt-1 text-right ${
                          m.sender === 'user' ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        {m.time}
                      </div>
                    </div>
                  </div>
                ))
              )}

              {isThinking && (
                <div className="flex justify-start">
                  <div className="px-3.5 py-2 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center space-x-2 text-slate-500">
                    <Loader2 className="w-3.5 h-3.5 text-blue-600 animate-spin" />
                    <span className="text-xs">Typing...</span>
                  </div>
                </div>
              )}
              <div ref={chatBottomRef} />
            </div>

            {/* Chat input form */}
            <form onSubmit={handleSendChat} className="p-2.5 border-t border-slate-200 bg-white flex items-center space-x-2">
              <input
                type="text"
                value={inputChatText}
                onChange={(e) => setInputChatText(e.target.value)}
                disabled={isThinking}
                placeholder="Ask a question..."
                className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:bg-white transition-all disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={isThinking || !inputChatText.trim()}
                className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-xs flex items-center justify-center transition-all active:scale-95"
                title="Send"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Add To-Do Modal */}
      {showAddToDoModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Add New To-Do Task</h3>
              <button
                onClick={() => setShowAddToDoModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddToDo} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Task Description</label>
                <input
                  type="text"
                  required
                  value={newToDoText}
                  onChange={(e) => setNewToDoText(e.target.value)}
                  placeholder="e.g. Lodge certificate of urgency with registrar"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddToDoModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                >
                  Save Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Announcement Modal */}
      {showAddAnnouncementModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-base">Post Firm Notice</h3>
              <button
                onClick={() => setShowAddAnnouncementModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddAnnouncement} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Title</label>
                <input
                  type="text"
                  required
                  value={newAnnounceTitle}
                  onChange={(e) => setNewAnnounceTitle(e.target.value)}
                  placeholder="e.g. Mandatory Partners Meeting on Friday"
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div>
                <label className="font-semibold text-slate-700 block mb-1">Notice Content</label>
                <textarea
                  rows={3}
                  value={newAnnounceContent}
                  onChange={(e) => setNewAnnounceContent(e.target.value)}
                  placeholder="Enter notice details for all lawyers..."
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddAnnouncementModal(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-700 text-white font-bold"
                >
                  Post Notice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Docket Dossier Modal (Detailed Legal Breakdown) */}
      {selectedMatterForModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 animate-in fade-in zoom-in-95">
            {/* Header */}
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-cyan-50 text-cyan-800 font-bold border border-cyan-200">
                    {selectedMatterForModal.matterNumber}
                  </span>
                  <span className="text-xs px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold">
                    {selectedMatterForModal.practiceArea}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-2 font-sans">
                  {selectedMatterForModal.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Client: <span className="font-semibold text-slate-800">{selectedMatterForModal.clientName}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedMatterForModal(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Financial Account Balances */}
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Trust Escrow</span>
                <span className="text-sm font-bold text-emerald-700 font-mono mt-0.5 block">
                  {fmt(selectedMatterForModal.trustBalance)}
                </span>
                <span className="text-[10px] text-slate-500">Segregated Trust</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Operating Balance</span>
                <span className="text-sm font-bold text-slate-800 font-mono mt-0.5 block">
                  {fmt(selectedMatterForModal.operatingBalance)}
                </span>
                <span className="text-[10px] text-slate-500">Earned Fees</span>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Unbilled WIP</span>
                <span className="text-sm font-bold text-cyan-800 font-mono mt-0.5 block">
                  {fmt(selectedMatterForModal.unbilledWIP)}
                </span>
                <span className="text-[10px] text-slate-500">LEDES Increments</span>
              </div>
            </div>

            {/* Court Milestones */}
            {selectedMatterForModal.courtMilestones && selectedMatterForModal.courtMilestones.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center space-x-1.5">
                  <Gavel className="w-3.5 h-3.5 text-cyan-600" />
                  <span>Court Hearings & Milestone Calendar</span>
                </h4>
                <div className="space-y-1.5 text-xs">
                  {selectedMatterForModal.courtMilestones.map((ms) => (
                    <div key={ms.id} className="p-2.5 bg-slate-50 rounded-lg border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-800">{ms.title}</div>
                        {ms.judge && <div className="text-[11px] text-slate-500 mt-0.5">{ms.judge}</div>}
                      </div>
                      <div className="font-mono text-slate-700 font-bold">{ms.date}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Action Bar */}
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-[11px] font-mono text-slate-400">
                Opened: {selectedMatterForModal.openedDate}
              </span>
              <div className="flex space-x-2">
                <button
                  onClick={() => setSelectedMatterForModal(null)}
                  className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-lg"
                >
                  Close
                </button>
                {!isClientRole && (
                  <button
                    onClick={() => {
                      setSelectedMatterForModal(null);
                      onNavigate('trust');
                    }}
                    className="px-3.5 py-1.5 bg-cyan-600 hover:bg-cyan-700 text-white font-bold rounded-lg shadow-2xs"
                  >
                    Open Trust Ledger
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
