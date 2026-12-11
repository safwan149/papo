import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  GraduationCap,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Search,
  UserCircle2,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import {
  DEPARTMENTS,
  SEMESTERS,
  type Complaint,
  type NotificationItem,
  type StudentProfile,
} from '../types/cms';
import { ComplaintTracker } from './student/ComplaintTracker';
import { SubmitComplaintForm } from './student/SubmitComplaintForm';
import { StatusLabel, formatDateShort, formatDateTime } from './ui/StatusIndicators';

type StudentTab = 'dashboard' | 'submit' | 'track' | 'notifications' | 'profile';

interface StudentPortalProps {
  student: StudentProfile;
  onProfileUpdate: (profile: StudentProfile) => void;
  onLogout: () => void;
}

export function StudentPortal({ student, onProfileUpdate, onLogout }: StudentPortalProps) {
  const [activeTab, setActiveTab] = useState<StudentTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);

  // Profile & password state
  const [profName, setProfName] = useState(student.fullName);
  const [profDept, setProfDept] = useState(student.department);
  const [profSem, setProfSem] = useState(student.semester);
  const [profPhone, setProfPhone] = useState(student.phone);
  const [profMessage, setProfMessage] = useState('');
  const [profError, setProfError] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');
  const [passMessage, setPassMessage] = useState('');
  const [passError, setPassError] = useState('');

  const refreshData = useCallback(async () => {
    try {
      const [cmpRes, notifRes] = await Promise.all([
        api.listComplaints(),
        api.listNotifications(),
      ]);
      setComplaints(cmpRes.complaints);
      setNotifications(notifRes.notifications);
    } catch (err) {
      if (err instanceof Error && err.message.includes('deactivated')) {
        onLogout();
      }
    } finally {
      setLoading(false);
    }
  }, [onLogout]);

  useEffect(() => {
    refreshData();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        refreshData();
      }
    }, 10000);
    return () => window.clearInterval(timer);
  }, [refreshData]);

  const stats = useMemo(() => {
    return {
      total: complaints.length,
      pending: complaints.filter((c) => c.status === 'Pending').length,
      inProgress: complaints.filter((c) => c.status === 'In Progress').length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
      rejected: complaints.filter((c) => c.status === 'Rejected').length,
    };
  }, [complaints]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications],
  );

  async function handleNotificationClick(item: NotificationItem) {
    if (!item.isRead) {
      await api.markNotificationRead(item.notificationId).catch(() => {});
      setNotifications((prev) =>
        prev.map((n) => (n.notificationId === item.notificationId ? { ...n, isRead: true } : n)),
      );
    }
    if (item.complaintId) {
      setSelectedTrackId(item.complaintId);
      setActiveTab('track');
    }
  }

  async function handleMarkAllRead() {
    await api.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function handleProfileSave(e: FormEvent) {
    e.preventDefault();
    setProfError('');
    setProfMessage('');
    try {
      const res = await api.updateStudentProfile({
        fullName: profName.trim(),
        department: profDept,
        semester: profSem,
        phone: profPhone.trim(),
      });
      onProfileUpdate(res.profile);
      setProfMessage('Profile information updated.');
    } catch (err) {
      setProfError(err instanceof Error ? err.message : 'Unable to update profile.');
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    setPassError('');
    setPassMessage('');
    try {
      const res = await api.changePassword({
        currentPassword: currPass,
        newPassword: newPass,
        confirmPassword: confPass,
      });
      setPassMessage(res.message);
      setCurrPass('');
      setNewPass('');
      setConfPass('');
    } catch (err) {
      setPassError(err instanceof Error ? err.message : 'Could not change password.');
    }
  }

  const navItems: { id: StudentTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'submit', label: 'Submit Complaint', icon: FilePlus2 },
    { id: 'track', label: 'Track & History', icon: Search },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'profile', label: 'Profile & Settings', icon: UserCircle2 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-6">
          <GraduationCap className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <span className="text-base font-bold tracking-tight text-slate-900">Student Portal</span>
        </div>

        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-md bg-blue-700 px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold text-slate-900">{student.fullName}</p>
            <p className="truncate font-mono text-xs text-slate-500">{student.studentId}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
              <span className="font-bold text-slate-900">Student Portal</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-4">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-sm font-medium cursor-pointer ${
                      active ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="rounded-md bg-blue-700 px-1.5 py-0.5 font-mono text-xs text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 p-4">
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="text-base font-bold text-slate-900 sm:text-lg truncate">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('notifications')}
              aria-label="Notifications"
              className="relative rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-700 px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('submit')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              Submit New Complaint
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Welcome Banner */}
              <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    Welcome, {student.fullName}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {student.studentId} · {student.department} · {student.semester}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('submit')}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FilePlus2 className="h-4 w-4" aria-hidden="true" />
                  Submit New Complaint
                </button>
              </div>

              {/* 5 Real-Time Stat Cards */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
                <StatCard
                  label="Total Submitted"
                  value={stats.total}
                  icon={<ClipboardList className="h-4 w-4 text-blue-700" />}
                />
                <StatCard
                  label="Pending"
                  value={stats.pending}
                  icon={<Clock className="h-4 w-4 text-amber-600" />}
                />
                <StatCard
                  label="In Progress"
                  value={stats.inProgress}
                  icon={<Loader2 className="h-4 w-4 text-blue-600" />}
                />
                <StatCard
                  label="Resolved"
                  value={stats.resolved}
                  icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                />
                <StatCard
                  label="Rejected"
                  value={stats.rejected}
                  icon={<XCircle className="h-4 w-4 text-red-600" />}
                />
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                {/* Recent Complaints & Status Overview */}
                <div className="space-y-6 lg:col-span-8">
                  <div className="rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                      <h3 className="text-base font-bold text-slate-900">Recent Complaints</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('track')}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        View Complete History
                      </button>
                    </div>

                    {loading ? (
                      <div className="p-8 text-center text-sm text-slate-500">
                        Loading your complaints...
                      </div>
                    ) : complaints.length === 0 ? (
                      <div className="p-8 text-center">
                        <p className="text-sm text-slate-600">
                          You have not submitted any complaints yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => setActiveTab('submit')}
                          className="mt-3 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                        >
                          Submit First Complaint
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {complaints.slice(0, 5).map((cmp) => (
                          <button
                            key={cmp.complaintId}
                            type="button"
                            onClick={() => {
                              setSelectedTrackId(cmp.complaintId);
                              setActiveTab('track');
                            }}
                            className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 text-xs text-slate-500">
                                <span className="font-mono font-semibold text-blue-700 tabular-nums">
                                  {cmp.complaintId}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{cmp.category}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">{formatDateShort(cmp.createdAt)}</span>
                              </div>
                              <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                                {cmp.title}
                              </p>
                            </div>
                            <StatusLabel status={cmp.status} />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Complaint Status Overview */}
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <h3 className="text-base font-bold text-slate-900">Complaint Status Overview</h3>
                    <div className="mt-4 space-y-3">
                      {[
                        { label: 'Pending Review', count: stats.pending, color: 'bg-amber-500' },
                        { label: 'In Progress', count: stats.inProgress, color: 'bg-blue-600' },
                        { label: 'Resolved', count: stats.resolved, color: 'bg-emerald-600' },
                        { label: 'Rejected', count: stats.rejected, color: 'bg-red-600' },
                      ].map((row) => {
                        const pct = stats.total > 0 ? Math.round((row.count / stats.total) * 100) : 0;
                        return (
                          <div key={row.label}>
                            <div className="flex justify-between text-xs font-medium text-slate-700">
                              <span>{row.label}</span>
                              <span className="font-mono tabular-nums">
                                {row.count} ({pct}%)
                              </span>
                            </div>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                              <div
                                className={`h-full ${row.color}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Right Column: Profile Summary & Notifications */}
                <div className="space-y-6 lg:col-span-4">
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-bold text-slate-900">Student Profile</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('profile')}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        Edit
                      </button>
                    </div>
                    <dl className="mt-4 space-y-2.5 text-sm">
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Name</dt>
                        <dd className="font-medium text-slate-900 text-right">{student.fullName}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Student ID</dt>
                        <dd className="font-mono font-medium text-slate-900">{student.studentId}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Department</dt>
                        <dd className="font-medium text-slate-900 text-right">{student.department}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Semester</dt>
                        <dd className="font-medium text-slate-900">{student.semester}</dd>
                      </div>
                      <div className="flex justify-between gap-2">
                        <dt className="text-slate-500">Phone</dt>
                        <dd className="font-mono text-slate-900">{student.phone}</dd>
                      </div>
                    </dl>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white">
                    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                      <h3 className="text-base font-bold text-slate-900">Notifications</h3>
                      <button
                        type="button"
                        onClick={() => setActiveTab('notifications')}
                        className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                      >
                        View All
                      </button>
                    </div>
                    <div className="divide-y divide-slate-200">
                      {notifications.slice(0, 4).map((n) => (
                        <button
                          key={n.notificationId}
                          type="button"
                          onClick={() => handleNotificationClick(n)}
                          className={`w-full px-5 py-3.5 text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                            !n.isRead ? 'bg-blue-50/40' : ''
                          }`}
                        >
                          <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{n.message}</p>
                          <span className="mt-1 block font-mono text-[11px] text-slate-400 tabular-nums">
                            {formatDateTime(n.createdAt)}
                          </span>
                        </button>
                      ))}
                      {notifications.length === 0 && (
                        <div className="p-5 text-center text-xs text-slate-500">
                          No notifications yet.
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'submit' && (
            <SubmitComplaintForm
              student={student}
              onSubmitted={() => {
                refreshData();
              }}
              onTrackComplaint={(id) => {
                setSelectedTrackId(id);
                setActiveTab('track');
              }}
            />
          )}

          {activeTab === 'track' && (
            <ComplaintTracker
              complaints={complaints}
              initialComplaintId={selectedTrackId}
              onNewComplaint={() => setActiveTab('submit')}
            />
          )}

          {activeTab === 'notifications' && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">
                  Notifications ({notifications.length})
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" aria-hidden="true" />
                    Mark All as Read
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-200">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    You have no notifications at the moment.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.notificationId}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className={`flex w-full items-start justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50 transition-colors cursor-pointer ${
                        !n.isRead ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {n.title}{' '}
                          {!n.isRead && (
                            <span className="ml-2 text-xs font-semibold text-blue-700">(Unread)</span>
                          )}
                        </p>
                        <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                      </div>
                      <span className="shrink-0 font-mono text-xs text-slate-400 tabular-nums">
                        {formatDateTime(n.createdAt)}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900">Student Profile Information</h2>
                <p className="mt-1 text-sm text-slate-600">
                  Student ID and university email are locked to your institutional record.
                </p>

                {profError && (
                  <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                    {profError}
                  </div>
                )}
                {profMessage && (
                  <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                    {profMessage}
                  </div>
                )}

                <form onSubmit={handleProfileSave} className="mt-5 space-y-4">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-500">Student ID</label>
                      <input
                        type="text"
                        readOnly
                        value={student.studentId}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-600"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500">Email</label>
                      <input
                        type="email"
                        readOnly
                        value={student.email}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      id="prof-name"
                      type="text"
                      required
                      value={profName}
                      onChange={(e) => setProfName(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prof-dept" className="block text-sm font-medium text-slate-700">
                        Department
                      </label>
                      <select
                        id="prof-dept"
                        value={profDept}
                        onChange={(e) => setProfDept(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      >
                        {DEPARTMENTS.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="prof-sem" className="block text-sm font-medium text-slate-700">
                        Semester
                      </label>
                      <select
                        id="prof-sem"
                        value={profSem}
                        onChange={(e) => setProfSem(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      >
                        {SEMESTERS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prof-phone" className="block text-sm font-medium text-slate-700">
                      Phone Number
                    </label>
                    <input
                      id="prof-phone"
                      type="tel"
                      required
                      value={profPhone}
                      onChange={(e) => setProfPhone(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
                  >
                    Save Profile Changes
                  </button>
                </form>
              </div>

              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-bold text-slate-900">Change Password</h2>
                  {passError && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {passError}
                    </div>
                  )}
                  {passMessage && (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                      {passMessage}
                    </div>
                  )}

                  <form onSubmit={handleChangePassword} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="stu-curr-pw" className="block text-sm font-medium text-slate-700">
                        Current Password
                      </label>
                      <input
                        id="stu-curr-pw"
                        type="password"
                        required
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="stu-new-pw" className="block text-sm font-medium text-slate-700">
                        New Password
                      </label>
                      <input
                        id="stu-new-pw"
                        type="password"
                        required
                        minLength={8}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="stu-conf-pw" className="block text-sm font-medium text-slate-700">
                        Confirm New Password
                      </label>
                      <input
                        id="stu-conf-pw"
                        type="password"
                        required
                        minLength={8}
                        value={confPass}
                        onChange={(e) => setConfPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
                    >
                      Update Password
                    </button>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Session Controls</h3>
                    <p className="text-xs text-slate-500">Sign out of your Student Portal session.</p>
                  </div>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Logout
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon}
      </div>
      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}
