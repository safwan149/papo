import { useMemo, useState } from 'react';
import { CheckCircle2, Search, UserCheck, UserX, X } from 'lucide-react';
import { api } from '../../lib/api';
import { DEPARTMENTS, SEMESTERS, type Complaint, type StudentProfile } from '../../types/cms';
import { StatusLabel, formatDateShort } from '../ui/StatusIndicators';

interface AdminStudentManagementProps {
  students: StudentProfile[];
  complaints: Complaint[];
  onStudentsUpdated: () => void;
}

export function AdminStudentManagement({
  students,
  complaints,
  onStudentsUpdated,
}: AdminStudentManagementProps) {
  const [search, setSearch] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [semesterFilter, setSemesterFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState<StudentProfile | null>(null);
  const [togglingUid, setTogglingUid] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return students.filter((s) => {
      if (departmentFilter !== 'All' && s.department !== departmentFilter) return false;
      if (semesterFilter !== 'All' && s.semester !== semesterFilter) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q)
      );
    });
  }, [students, search, departmentFilter, semesterFilter]);

  async function toggleStatus(student: StudentProfile) {
    const nextStatus = student.accountStatus === 'active' ? 'deactivated' : 'active';
    setTogglingUid(student.uid);
    try {
      const res = await api.updateStudentAccountStatus(student.uid, nextStatus);
      if (selectedStudent?.uid === student.uid) {
        setSelectedStudent(res.student);
      }
      onStudentsUpdated();
    } finally {
      setTogglingUid(null);
    }
  }

  const studentComplaints = useMemo(() => {
    if (!selectedStudent) return [];
    return complaints.filter((c) => c.studentUid === selectedStudent.uid);
  }, [complaints, selectedStudent]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="relative md:col-span-2">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student name, Student ID, or email..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-blue-700 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by Department"
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Departments</option>
            {DEPARTMENTS.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by Semester"
            value={semesterFilter}
            onChange={(e) => setSemesterFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-700 focus:outline-none"
          >
            <option value="All">All Semesters</option>
            {SEMESTERS.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3 whitespace-nowrap">Student ID</th>
                <th className="px-4 py-3 whitespace-nowrap">Full Name</th>
                <th className="px-4 py-3 whitespace-nowrap">Email</th>
                <th className="px-4 py-3 whitespace-nowrap">Department</th>
                <th className="px-4 py-3 whitespace-nowrap">Semester</th>
                <th className="px-4 py-3 whitespace-nowrap">Registered</th>
                <th className="px-4 py-3 whitespace-nowrap">Complaints</th>
                <th className="px-4 py-3 whitespace-nowrap">Account Status</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-12 text-center text-sm text-slate-500">
                    No registered students match the current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((stu) => {
                  const count = complaints.filter((c) => c.studentUid === stu.uid).length;
                  const active = stu.accountStatus === 'active';
                  return (
                    <tr key={stu.uid} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                        {stu.studentId}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                        {stu.fullName}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {stu.email}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {stu.department}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                        {stu.semester}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap tabular-nums">
                        {formatDateShort(stu.createdAt)}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900 tabular-nums">
                        {count}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {active ? (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                            <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                            Deactivated
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => setSelectedStudent(stu)}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 cursor-pointer"
                        >
                          Profile & History
                        </button>
                        <button
                          type="button"
                          disabled={togglingUid === stu.uid}
                          onClick={() => toggleStatus(stu)}
                          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100'
                              : 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Student Profile & Complaint History Modal */}
      {selectedStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{selectedStudent.fullName}</h2>
                <p className="font-mono text-xs text-slate-500">
                  {selectedStudent.studentId} · {selectedStudent.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                <div>
                  <span className="text-xs text-slate-500">Department</span>
                  <p className="font-medium text-slate-900">{selectedStudent.department}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Semester</span>
                  <p className="font-medium text-slate-900">{selectedStudent.semester}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Phone Number</span>
                  <p className="font-mono text-slate-900">{selectedStudent.phone}</p>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Registered On</span>
                  <p className="font-mono text-slate-900 tabular-nums">
                    {formatDateShort(selectedStudent.createdAt)}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Complaint History ({studentComplaints.length})
                </h3>
                {studentComplaints.length === 0 ? (
                  <p className="mt-2 text-sm text-slate-500">
                    This student has not submitted any complaints.
                  </p>
                ) : (
                  <div className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {studentComplaints.map((c) => (
                      <div
                        key={c.complaintId}
                        className="flex items-center justify-between gap-4 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                            {c.complaintId}
                          </span>
                          <p className="truncate text-sm font-medium text-slate-900">{c.title}</p>
                          <p className="text-xs text-slate-500">
                            {c.category} · {formatDateShort(c.createdAt)}
                          </p>
                        </div>
                        <StatusLabel status={c.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200 px-6 py-4 bg-slate-50">
              <button
                type="button"
                disabled={togglingUid === selectedStudent.uid}
                onClick={() => toggleStatus(selectedStudent)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer ${
                  selectedStudent.accountStatus === 'active'
                    ? 'bg-red-600 text-white hover:bg-red-700'
                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                }`}
              >
                {selectedStudent.accountStatus === 'active' ? (
                  <>
                    <UserX className="h-4 w-4" aria-hidden="true" />
                    Deactivate Student Account
                  </>
                ) : (
                  <>
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Activate Student Account
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
