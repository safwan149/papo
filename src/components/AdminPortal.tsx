import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BarChart3,
  Bell,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { api } from '../lib/api';
import type {
  AdminProfile,
  Complaint,
  NotificationItem,
  StudentProfile,
} from '../types/cms';
import { AdminComplaintManagement } from './admin/AdminComplaintManagement';
import { AdminDashboardCharts } from './admin/AdminDashboardCharts';
import { AdminReports } from './admin/AdminReports';
import { AdminStudentManagement } from './admin/AdminStudentManagement';
import { StatusLabel, formatDateShort, formatDateTime } from './ui/StatusIndicators';

type AdminTab =
  | 'overview'
  | 'complaints'
  | 'students'
  | 'reports'
  | 'notifications'
  | 'profile';

interface AdminPortalProps {
  admin: AdminProfile;
  onProfileUpdate: (profile: AdminProfile) => void;
  onLogout: () => void;
}

export function AdminPortal({ admin, onProfileUpdate, onLogout }: AdminPortalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [focusedComplaintId, setFocusedComplaintId] = useState<string | null>(null);

  // Admin Profile & Password state
  const [admName, setAdmName] = useState(admin.fullName);
  const [profMessage, setProfMessage] = useState('');
  const [profError, setProfError] = useState('');

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confPass, setConfPass] = useState('');
  const [passMessage, setPassMessage] = useState('');
  const [passError, setPassError] = useState('');

  // Add Authorized Admin state
  const [newAdmName, setNewAdmName] = useState('');
  const [newAdmEmail, setNewAdmEmail] = useState('');
  const [newAdmPass, setNewAdmPass] = useState('');
  const [addAdmMsg, setAddAdmMsg] = useState('');
  const [addAdmErr, setAddAdmErr] = useState('');

  const refreshData = useCallback(async () => {
    try {
      const [cmpRes, stuRes, notifRes] = await Promise.all([
        api.listComplaints(),
        api.listStudents(),
        api.listNotifications(),
      ]);
      setComplaints(cmpRes.complaints);
      setStudents(stuRes.students);
      setNotifications(notifRes.notifications);
    } catch {
      // ignore transient polling failure
    } finally {
      setLoading(false);
    }
  }, []);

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
      students: students.length,
      total: complaints.length,
      pending: complaints.filter((c) => c.status === 'Pending').length,
      inProgress: complaints.filter((c) => c.status === 'In Progress').length,
      resolved: complaints.filter((c) => c.status === 'Resolved').length,
      rejected: complaints.filter((c) => c.status === 'Rejected').length,
    };
  }, [students, complaints]);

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
      setFocusedComplaintId(item.complaintId);
      setActiveTab('complaints');
    }
  }

  async function handleMarkAllRead() {
    await api.markAllNotificationsRead().catch(() => {});
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
  }

  async function handleAdminProfileSave(e: FormEvent) {
    e.preventDefault();
    setProfError('');
    setProfMessage('');
    try {
      const res = await api.updateAdminProfile({ fullName: admName.trim() });
      onProfileUpdate(res.profile);
      setProfMessage('Administrator name updated.');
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
      setPassError(err instanceof Error ? err.message : 'Unable to change password.');
    }
  }

  async function handleCreateAdmin(e: FormEvent) {
    e.preventDefault();
    setAddAdmErr('');
    setAddAdmMsg('');
    try {
      const res = await api.createAdmin({
        fullName: newAdmName.trim(),
        email: newAdmEmail.trim(),
        password: newAdmPass,
      });
      setAddAdmMsg(`Authorized administrator ${res.admin.fullName} (${res.admin.email}) created.`);
      setNewAdmName('');
      setNewAdmEmail('');
      setNewAdmPass('');
    } catch (err) {
      setAddAdmErr(err instanceof Error ? err.message : 'Could not create administrator.');
    }
  }

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Admin Dashboard', icon: LayoutDashboard },
    { id: 'complaints', label: 'Manage Complaints', icon: ClipboardList, badge: stats.pending },
    { id: 'students', label: 'Student Management', icon: Users },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'profile', label: 'Profile & Settings', icon: UserCircle2 },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-800 px-6">
          <ShieldCheck className="h-5 w-5 text-blue-400" aria-hidden="true" />
          <span className="text-base font-bold tracking-tight text-white">Admin Portal</span>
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
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="rounded-md bg-blue-500 px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="mb-3 px-2">
            <p className="truncate text-sm font-semibold text-white">{admin.fullName}</p>
            <p className="truncate text-xs text-slate-400">{admin.email}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium text-red-300 hover:bg-slate-800 hover:text-red-200 transition-colors cursor-pointer"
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
            className="fixed inset-0 bg-slate-900/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 flex w-72 flex-col bg-slate-900 text-slate-100 shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
              <span className="font-bold text-white">Admin Portal</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 cursor-pointer"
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
                      active ? 'bg-blue-700 text-white' : 'text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className="rounded-md bg-blue-500 px-1.5 py-0.5 font-mono text-xs text-white tabular-nums">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-800 p-4">
              <button
                type="button"
                onClick={onLogout}
                className="flex w-full items-center gap-3 rounded-lg px-3.5 py-2 text-sm font-medium text-red-300 hover:bg-slate-800 cursor-pointer"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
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
              onClick={() => setActiveTab('reports')}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              Export Reports
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-8">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* 6 Admin Dashboard KPI Cards */}
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
                <AdminStatCard
                  label="Registered Students"
                  value={stats.students}
                  icon={<Users className="h-4 w-4 text-slate-700" />}
                />
                <AdminStatCard
                  label="Total Complaints"
                  value={stats.total}
                  icon={<ClipboardList className="h-4 w-4 text-blue-700" />}
                />
                <AdminStatCard
                  label="Pending"
                  value={stats.pending}
                  icon={<Clock className="h-4 w-4 text-amber-600" />}
                />
                <AdminStatCard
                  label="In Progress"
                  value={stats.inProgress}
                  icon={<Loader2 className="h-4 w-4 text-blue-600" />}
                />
                <AdminStatCard
                  label="Resolved"
                  value={stats.resolved}
                  icon={<CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                />
                <AdminStatCard
                  label="Rejected"
                  value={stats.rejected}
                  icon={<XCircle className="h-4 w-4 text-red-600" />}
                />
              </div>

              {/* Interactive Charts */}
              {loading ? (
                <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  Loading university analytics...
                </div>
              ) : (
                <AdminDashboardCharts complaints={complaints} />
              )}

              {/* Recent Incoming Complaints */}
              <div className="rounded-xl border border-slate-200 bg-white">
                <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                  <h3 className="text-base font-bold text-slate-900">Latest Submitted Complaints</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('complaints')}
                    className="text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    Open Complaint Queue
                  </button>
                </div>
                {complaints.length === 0 ? (
                  <div className="p-8 text-center text-sm text-slate-500">
                    No complaints have been submitted by students yet.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200">
                    {complaints.slice(0, 5).map((c) => (
                      <button
                        key={c.complaintId}
                        type="button"
                        onClick={() => {
                          setFocusedComplaintId(c.complaintId);
                          setActiveTab('complaints');
                        }}
                        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-mono font-semibold text-blue-700 tabular-nums">
                              {c.complaintId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>
                              {c.studentName} ({c.studentId})
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{c.department}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatDateShort(c.createdAt)}</span>
                          </div>
                          <p className="mt-1 truncate text-sm font-semibold text-slate-900">
                            {c.title}
                          </p>
                        </div>
                        <StatusLabel status={c.status} />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'complaints' && (
            <AdminComplaintManagement
              complaints={complaints}
              initialComplaintId={focusedComplaintId}
              onComplaintUpdated={refreshData}
            />
          )}

          {activeTab === 'students' && (
            <AdminStudentManagement
              students={students}
              complaints={complaints}
              onStudentsUpdated={refreshData}
            />
          )}

          {activeTab === 'reports' && <AdminReports complaints={complaints} />}

          {activeTab === 'notifications' && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
                <h2 className="text-base font-bold text-slate-900">
                  Administrator Notifications ({notifications.length})
                </h2>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 cursor-pointer"
                  >
                    <CheckCheck className="h-4 w-4" aria-hidden="true" />
                    Mark All Read
                  </button>
                )}
              </div>
              <div className="divide-y divide-slate-200">
                {notifications.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    No notifications received yet.
                  </div>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.notificationId}
                      type="button"
                      onClick={() => handleNotificationClick(n)}
                      className={`flex w-full items-start justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50 cursor-pointer ${
                        !n.isRead ? 'bg-blue-50/50' : ''
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {n.title}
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
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="text-lg font-bold text-slate-900">Administrator Profile</h2>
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

                  <form onSubmit={handleAdminProfileSave} className="mt-5 space-y-4">
                    <div>
                      <label htmlFor="adm-prof-name" className="block text-sm font-medium text-slate-700">
                        Admin Name
                      </label>
                      <input
                        id="adm-prof-name"
                        type="text"
                        required
                        value={admName}
                        onChange={(e) => setAdmName(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-500">Admin Email</label>
                      <input
                        type="email"
                        readOnly
                        value={admin.email}
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-600"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-700 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                    >
                      Save Admin Name
                    </button>
                  </form>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-700" aria-hidden="true" />
                    <h2 className="text-lg font-bold text-slate-900">Add Authorized Administrator</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Only authenticated administrators can grant admin access to university staff.
                  </p>

                  {addAdmErr && (
                    <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                      {addAdmErr}
                    </div>
                  )}
                  {addAdmMsg && (
                    <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                      {addAdmMsg}
                    </div>
                  )}

                  <form onSubmit={handleCreateAdmin} className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="new-adm-name" className="block text-xs font-medium text-slate-700">
                        Staff Full Name
                      </label>
                      <input
                        id="new-adm-name"
                        type="text"
                        required
                        value={newAdmName}
                        onChange={(e) => setNewAdmName(e.target.value)}
                        placeholder="Dr. Nadia Ali"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-adm-email" className="block text-xs font-medium text-slate-700">
                        University Email
                      </label>
                      <input
                        id="new-adm-email"
                        type="email"
                        required
                        value={newAdmEmail}
                        onChange={(e) => setNewAdmEmail(e.target.value)}
                        placeholder="nadia.ali@university.edu"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="new-adm-pass" className="block text-xs font-medium text-slate-700">
                        Initial Password
                      </label>
                      <input
                        id="new-adm-pass"
                        type="password"
                        required
                        minLength={8}
                        value={newAdmPass}
                        onChange={(e) => setNewAdmPass(e.target.value)}
                        placeholder="Minimum 8 characters"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Create Admin Account
                    </button>
                  </form>
                </div>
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
                      <label htmlFor="adm-curr-pw" className="block text-sm font-medium text-slate-700">
                        Current Password
                      </label>
                      <input
                        id="adm-curr-pw"
                        type="password"
                        required
                        value={currPass}
                        onChange={(e) => setCurrPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-new-pw" className="block text-sm font-medium text-slate-700">
                        New Password
                      </label>
                      <input
                        id="adm-new-pw"
                        type="password"
                        required
                        minLength={8}
                        value={newPass}
                        onChange={(e) => setNewPass(e.target.value)}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-700 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="adm-conf-pw" className="block text-sm font-medium text-slate-700">
                        Confirm New Password
                      </label>
                      <input
                        id="adm-conf-pw"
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
                      className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Update Password
                    </button>
                  </form>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-6">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">End Administrative Session</h3>
                    <p className="text-xs text-slate-500">Sign out of the Administrator Portal.</p>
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

function AdminStatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500">{label}</span>
        {icon}
      </div>
      <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">{value}</p>
    </div>
  );
}
