import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Complaint } from '../../types/cms';

const STATUS_COLORS: Record<string, string> = {
  Pending: '#D97706',
  'In Progress': '#1D4ED8',
  Resolved: '#16A34A',
  Rejected: '#DC2626',
};

export function AdminDashboardCharts({ complaints }: { complaints: Complaint[] }) {
  const statusData = useMemo(() => {
    const counts: Record<string, number> = {
      Pending: 0,
      'In Progress': 0,
      Resolved: 0,
      Rejected: 0,
    };
    for (const c of complaints) {
      counts[c.status] = (counts[c.status] || 0) + 1;
    }
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => ({ name, value }));
  }, [complaints]);

  const categoryData = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of complaints) {
      map.set(c.category, (map.get(c.category) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([category, count]) => ({
        category: category.length > 22 ? `${category.slice(0, 20)}…` : category,
        fullCategory: category,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [complaints]);

  const departmentData = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of complaints) {
      map.set(c.department, (map.get(c.department) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([department, count]) => ({
        department: department.length > 16 ? `${department.slice(0, 14)}…` : department,
        fullDepartment: department,
        count,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);
  }, [complaints]);

  const monthlyData = useMemo(() => {
    const map = new Map<string, { label: string; total: number; resolved: number }>();
    const sorted = [...complaints].sort(
      (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    for (const c of sorted) {
      const d = new Date(c.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
      const entry = map.get(key) || { label, total: 0, resolved: 0 };
      entry.total += 1;
      if (c.status === 'Resolved') entry.resolved += 1;
      map.set(key, entry);
    }
    return Array.from(map.values());
  }, [complaints]);

  if (complaints.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
        <h3 className="text-base font-bold text-slate-900">Analytics Charts Ready</h3>
        <p className="mt-1 text-sm text-slate-600">
          Category, status, monthly, and departmental charts will populate automatically as students submit complaints.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      {/* Complaints by Status */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">Complaints by Status</h3>
        <p className="mt-0.5 text-xs text-slate-500">Live breakdown across active resolution states</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={statusData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius={56}
                outerRadius={88}
                paddingAngle={2}
              >
                {statusData.map((entry) => (
                  <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#1D4ED8'} />
                ))}
              </Pie>
              <Tooltip />
              <Legend verticalAlign="bottom" height={32} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Monthly Complaint Statistics */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">Monthly Complaint Statistics</h3>
        <p className="mt-0.5 text-xs text-slate-500">Submitted volume vs. resolved tickets by month</p>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={monthlyData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip />
              <Legend verticalAlign="bottom" height={32} />
              <Area
                type="monotone"
                dataKey="total"
                name="Total Submitted"
                stroke="#1D4ED8"
                fill="#DBEAFE"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#16A34A"
                fill="#DCFCE7"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Complaints by Category */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">Complaints by Category</h3>
        <p className="mt-0.5 text-xs text-slate-500">Top campus service categories by submission count</p>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={categoryData}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 16, bottom: 0 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <YAxis
                type="category"
                dataKey="category"
                width={130}
                tick={{ fontSize: 11, fill: '#334155' }}
              />
              <Tooltip
                formatter={(val) => [val, 'Complaints']}
                labelFormatter={(_l, payload) => payload?.[0]?.payload?.fullCategory || ''}
              />
              <Bar dataKey="count" fill="#1D4ED8" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Department-wise Complaints */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <h3 className="text-base font-bold text-slate-900">Department-wise Complaints</h3>
        <p className="mt-0.5 text-xs text-slate-500">Distribution across academic and campus departments</p>
        <div className="mt-4 h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={departmentData} margin={{ top: 8, right: 16, left: -12, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="department"
                tick={{ fontSize: 11, fill: '#475569' }}
                interval={0}
                angle={-18}
                textAnchor="end"
              />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#475569' }} />
              <Tooltip
                formatter={(val) => [val, 'Complaints']}
                labelFormatter={(_l, payload) => payload?.[0]?.payload?.fullDepartment || ''}
              />
              <Bar dataKey="count" fill="#0F172A" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
