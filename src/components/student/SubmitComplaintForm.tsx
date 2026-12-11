import { useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, FileText, Paperclip, Send, X } from 'lucide-react';
import { api } from '../../lib/api';
import {
  CATEGORY_SUBCATEGORIES,
  COMPLAINT_CATEGORIES,
  DEPARTMENTS,
  PRIORITY_LEVELS,
  type Complaint,
  type ComplaintCategory,
  type PriorityLevel,
  type StudentProfile,
} from '../../types/cms';

interface SubmitComplaintFormProps {
  student: StudentProfile;
  onSubmitted: (complaint: Complaint) => void;
  onTrackComplaint: (complaintId: string) => void;
}

const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'application/pdf'];
const MAX_BYTES = 5 * 1024 * 1024;

export function SubmitComplaintForm({
  student,
  onSubmitted,
  onTrackComplaint,
}: SubmitComplaintFormProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplaintCategory>(COMPLAINT_CATEGORIES[0]);
  const [subcategory, setSubcategory] = useState(CATEGORY_SUBCATEGORIES[COMPLAINT_CATEGORIES[0]][0]);
  const [department, setDepartment] = useState(student.department || DEPARTMENTS[0]);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [incidentDate, setIncidentDate] = useState(new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<PriorityLevel>('Medium');
  const [attachment, setAttachment] = useState<{
    name: string;
    mimeType: string;
    base64: string;
    size: number;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [createdComplaint, setCreatedComplaint] = useState<Complaint | null>(null);

  function handleCategoryChange(nextCat: ComplaintCategory) {
    setCategory(nextCat);
    const list = CATEGORY_SUBCATEGORIES[nextCat] || ['General'];
    setSubcategory(list[0]);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    setError('');
    const file = e.target.files?.[0];
    if (!file) {
      setAttachment(null);
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      setError('Unsupported file format. Please upload PNG, JPG, WEBP, or PDF files only.');
      e.target.value = '';
      return;
    }
    if (file.size > MAX_BYTES) {
      setError('Attachment size must be 5 MB or smaller.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          name: file.name,
          mimeType: file.type,
          base64: reader.result,
          size: file.size,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await api.submitComplaint({
        title: title.trim(),
        category,
        subcategory,
        department,
        location: location.trim(),
        description: description.trim(),
        incidentDate,
        priority,
        attachment: attachment
          ? {
              name: attachment.name,
              mimeType: attachment.mimeType,
              base64: attachment.base64,
            }
          : null,
      });
      setCreatedComplaint(res.complaint);
      onSubmitted(res.complaint);
      setTitle('');
      setLocation('');
      setDescription('');
      setAttachment(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit complaint.');
    } finally {
      setSubmitting(false);
    }
  }

  const subcategories = CATEGORY_SUBCATEGORIES[category] || [];

  return (
    <div className="space-y-6">
      {createdComplaint && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <h3 className="text-sm font-bold text-emerald-900">
                  Complaint Submitted Successfully
                </h3>
                <p className="mt-1 text-sm text-emerald-800">
                  Your unique tracking ID is{' '}
                  <span className="font-mono font-semibold tabular-nums">
                    {createdComplaint.complaintId}
                  </span>
                  . Current status: <span className="font-semibold">{createdComplaint.status}</span>.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onTrackComplaint(createdComplaint.complaintId)}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Track Complaint
              </button>
              <button
                type="button"
                onClick={() => setCreatedComplaint(null)}
                aria-label="Dismiss notification"
                className="rounded-lg p-1.5 text-emerald-700 hover:bg-emerald-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="border-b border-slate-200 pb-5">
          <h2 className="text-xl font-bold text-slate-900">Submit New University Complaint</h2>
          <p className="mt-1 text-sm text-slate-600">
            Provide accurate incident details so university administration can review and route your complaint quickly.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Auto-filled Student Info */}
          <div className="grid grid-cols-1 gap-4 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-500">Student Name</label>
              <input
                type="text"
                readOnly
                value={student.fullName}
                className="mt-1 w-full bg-transparent text-sm font-semibold text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">Student ID</label>
              <input
                type="text"
                readOnly
                value={student.studentId}
                className="mt-1 w-full bg-transparent font-mono text-sm font-semibold text-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500">University Email</label>
              <input
                type="text"
                readOnly
                value={student.email}
                className="mt-1 w-full truncate bg-transparent text-sm font-medium text-slate-800 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cmp-title" className="block text-sm font-medium text-slate-700">
              Complaint Title <span className="text-red-600">*</span>
            </label>
            <input
              id="cmp-title"
              type="text"
              required
              minLength={5}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Campus Wi-Fi outage in Science Block 3rd Floor Labs"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="cmp-category" className="block text-sm font-medium text-slate-700">
                Complaint Category <span className="text-red-600">*</span>
              </label>
              <select
                id="cmp-category"
                value={category}
                onChange={(e) => handleCategoryChange(e.target.value as ComplaintCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {COMPLAINT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="cmp-subcategory" className="block text-sm font-medium text-slate-700">
                Complaint Subcategory <span className="text-red-600">*</span>
              </label>
              <select
                id="cmp-subcategory"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {subcategories.map((sub) => (
                  <option key={sub} value={sub}>
                    {sub}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="cmp-dept" className="block text-sm font-medium text-slate-700">
                Department <span className="text-red-600">*</span>
              </label>
              <select
                id="cmp-dept"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
                <option value="Administration / General">Administration / General</option>
              </select>
            </div>

            <div>
              <label htmlFor="cmp-date" className="block text-sm font-medium text-slate-700">
                Date of Incident <span className="text-red-600">*</span>
              </label>
              <input
                id="cmp-date"
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              />
            </div>

            <div>
              <label htmlFor="cmp-priority" className="block text-sm font-medium text-slate-700">
                Priority Level <span className="text-red-600">*</span>
              </label>
              <select
                id="cmp-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityLevel)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
              >
                {PRIORITY_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="cmp-location" className="block text-sm font-medium text-slate-700">
              Location / Building <span className="text-red-600">*</span>
            </label>
            <input
              id="cmp-location"
              type="text"
              required
              minLength={2}
              maxLength={140}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g., Iqbal Block Room 204, Hostel B Wing 2, Main Library"
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label htmlFor="cmp-desc" className="block text-sm font-medium text-slate-700">
              Detailed Complaint Description <span className="text-red-600">*</span>
            </label>
            <textarea
              id="cmp-desc"
              required
              minLength={15}
              maxLength={4000}
              rows={5}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the issue clearly, including when it started, how it affects students, and any prior steps taken..."
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-700/20"
            />
          </div>

          <div>
            <label htmlFor="cmp-file" className="block text-sm font-medium text-slate-700">
              Upload Image or Document (Optional)
            </label>
            <div className="mt-1.5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label
                htmlFor="cmp-file"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Paperclip className="h-4 w-4 text-slate-500" aria-hidden="true" />
                Choose File (PNG, JPG, WEBP, PDF · Max 5 MB)
              </label>
              <input
                id="cmp-file"
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                onChange={handleFileChange}
                className="sr-only"
              />
              {attachment && (
                <div className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-900">
                  <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="max-w-xs truncate">{attachment.name}</span>
                  <span className="text-blue-700 tabular-nums">
                    ({Math.round(attachment.size / 1024)} KB)
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachment(null)}
                    aria-label="Remove attachment"
                    className="ml-1 text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-5">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Submitting Complaint...' : 'Submit Complaint'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
