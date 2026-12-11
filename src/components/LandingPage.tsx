import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  FileSearch,
  GraduationCap,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';

export type LandingRoute = 'student-login' | 'student-register' | 'admin-login';

interface LandingPageProps {
  onNavigate: (route: LandingRoute) => void;
}

const CAMPUS_CATEGORIES = [
  {
    title: 'Academic & Faculty Affairs',
    items: 'Teachers & Faculty · Examinations · Classroom Facilities · Library Services',
  },
  {
    title: 'Hostel & Residential Life',
    items: 'Hostel Facilities · Mess & Food Quality · Water Supply · Electricity Backup',
  },
  {
    title: 'Campus Infrastructure & IT',
    items: 'Wi-Fi & LMS · Computer & Science Labs · Cleanliness · Washrooms',
  },
  {
    title: 'Administration & Campus Safety',
    items: 'Security & Gate Access · Transport Buses · Fee & Accounts · Sports Grounds',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Authenticated Student Filing',
    detail:
      'Registered students log in with verified university credentials, select from 18 structured campus categories, attach supporting photos or documents, and receive an immediate tracking ID.',
  },
  {
    step: '02',
    title: 'Centralized Triage & Review',
    detail:
      'University administrators receive real-time alerts, review incident dates, department assignments, and priority levels, and move tickets into active investigation.',
  },
  {
    step: '03',
    title: 'Transparent Audit Trail',
    detail:
      'Every status transition from Pending to In Progress, Resolved, or Rejected is logged with timestamped remarks, accountability records, and instant student notifications.',
  },
  {
    step: '04',
    title: 'Departmental Analytics & Exports',
    detail:
      'Leadership monitors category trends, department response rates, and resolution backlogs across semesters with exportable CSV and PDF compliance reports.',
  },
];

export function LandingPage({ onNavigate }: LandingPageProps) {
  const [heroImgError, setHeroImgError] = useState(false);
  const [aboutImgError, setAboutImgError] = useState(false);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            University CMS
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#categories"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Categories
            </a>
            <a
              href="#about"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              About System
            </a>
            <a
              href="#portals"
              className="hover:text-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              Portals
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('student-login')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Student Login
            </button>
          </div>
        </div>
      </header>

      <main id="top">
        {/* Hero Split Section */}
        <section className="border-b border-slate-200 bg-slate-50/70">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 py-14 lg:grid-cols-12 lg:py-20">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-sm font-semibold text-blue-700">
                Institutional Grievance & Service Resolution
              </p>
              <h1
                className="mt-3 font-bold tracking-tight text-slate-900"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)', lineHeight: 1.1, textWrap: 'balance' }}
              >
                University Complaint Management System
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
                A unified campus portal where students report facility, academic, hostel, IT, and administrative concerns—and university administrators track, verify, and resolve every case with full accountability.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('student-login')}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                  Student Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('student-register')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:border-blue-700 hover:text-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Student Registration
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin-login')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  Admin Login
                </button>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-6 text-xs font-medium text-slate-600">
                <span>Role-Based Access Control</span>
                <span aria-hidden="true">·</span>
                <span>Unique Complaint IDs</span>
                <span aria-hidden="true">·</span>
                <span>Complete Status Audit Trail</span>
                <span aria-hidden="true">·</span>
                <span>CSV & PDF Reports</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:h-96 lg:h-full lg:min-h-[420px]">
                {!heroImgError ? (
                  <img
                    src="/src/assets/images/hero_university_campus_1796988451126.jpg"
                    alt="Modern university administration building and campus courtyard"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-blue-900 via-blue-800 to-slate-900 p-8 text-center text-white">
                    <Building2 className="h-12 w-12 text-blue-200" aria-hidden="true" />
                    <p className="mt-4 text-lg font-semibold">Central University Campus Administration</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mx-auto max-w-7xl px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
              Structured Resolution Workflow from Filing to Closure
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Every campus issue follows a clear, verifiable lifecycle with strict privacy boundaries between student records and administrative controls.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-2">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-white p-7 transition-colors hover:border-blue-300"
              >
                <div className="flex items-baseline gap-3">
                  <span className="font-mono text-sm font-semibold text-blue-700 tabular-nums">
                    {item.step}.
                  </span>
                  <h3 className="text-lg font-semibold text-slate-900">{item.title}</h3>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Categories Coverage */}
        <section id="categories" className="border-y border-slate-200 bg-slate-50/70">
          <div className="mx-auto max-w-7xl px-6 py-20">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div className="max-w-2xl">
                <h2 className="text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
                  18 Dedicated Campus Complaint Categories
                </h2>
                <p className="mt-3 text-base text-slate-600">
                  Categorized intake ensures maintenance, IT, hostel, academic, and security departments receive accurate, actionable reports immediately.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('student-register')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Create Student Account
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
              {CAMPUS_CATEGORIES.map((group) => (
                <div key={group.title} className="rounded-xl border border-slate-200 bg-white p-6">
                  <h3 className="text-base font-semibold text-slate-900">{group.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{group.items}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About the System Section */}
        <section id="about" className="mx-auto max-w-7xl px-6 py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 lg:h-full lg:min-h-[380px]">
                {!aboutImgError ? (
                  <img
                    src="/src/assets/images/about_student_services_1796988449096.jpg"
                    alt="University student affairs and academic support service hall"
                    referrerPolicy="no-referrer"
                    onError={() => setAboutImgError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full flex-col items-center justify-center bg-slate-800 p-8 text-center text-white">
                    <ClipboardCheck className="h-12 w-12 text-blue-300" aria-hidden="true" />
                    <p className="mt-4 text-lg font-semibold">Student Affairs & Campus Operations</p>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-col justify-center lg:col-span-7">
              <h2 className="text-3xl font-bold tracking-tight text-slate-900" style={{ textWrap: 'balance' }}>
                Built for Institutional Transparency and Data Security
              </h2>
              <p className="mt-4 text-base leading-relaxed text-slate-600">
                University Complaint Management System replaces fragmented paper forms and unmonitored emails with a single auditable platform. Students monitor real-time progress across Pending, In Progress, Resolved, and Rejected stages, while administrators maintain complete departmental visibility.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-6 border-t border-slate-200 pt-8 sm:grid-cols-2">
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    Strict Role Separation
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    Students can only view and track their own complaints. Administrative tools and student directories are protected behind verified admin authentication.
                  </p>
                </div>
                <div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <FileSearch className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    Immutable Resolution History
                  </div>
                  <p className="mt-2 text-sm text-slate-600">
                    Every status change captures the previous state, new state, responsible administrator, timestamp, and written remarks or rejection reason.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Portals Section */}
        <section id="portals" className="border-t border-slate-200 bg-slate-900 text-white">
          <div className="mx-auto max-w-7xl px-6 py-16">
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-8">
                <h3 className="text-xl font-bold">Student Portal</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Register with your Student ID and university email to file complaints, attach evidence, receive instant alerts, and follow every step of resolution.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('student-login')}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Student Login
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('student-register')}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-600 bg-transparent px-4 py-2 text-sm font-semibold text-white hover:border-slate-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Student Registration
                  </button>
                </div>
              </div>

              <div className="rounded-xl border border-slate-700 bg-slate-800/60 p-8">
                <h3 className="text-xl font-bold">Administrator Portal</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Authorized university staff log in to inspect incoming tickets, assign status updates, manage student accounts, and export CSV or PDF reports.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('admin-login')}
                    className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Admin Login
                    <CheckCircle2 className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-6 py-8 sm:flex-row sm:items-center">
          <div className="text-sm text-slate-600">
            <span className="font-semibold text-slate-900">University Complaint Management System</span>
            <span className="mx-2 text-slate-300" aria-hidden="true">·</span>
            <span>Campus Grievance & Service Operations</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('student-login')}
              className="hover:text-blue-700 transition-colors cursor-pointer"
            >
              Student Login
            </button>
            <button
              type="button"
              onClick={() => onNavigate('student-register')}
              className="hover:text-blue-700 transition-colors cursor-pointer"
            >
              Student Registration
            </button>
            <button
              type="button"
              onClick={() => onNavigate('admin-login')}
              className="hover:text-blue-700 transition-colors cursor-pointer"
            >
              Admin Login
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
