import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { Complaint } from '../types/cms';

function escapeCsvCell(value: string): string {
  const cleaned = String(value ?? '').replace(/\r?\n/g, ' ');
  if (cleaned.includes(',') || cleaned.includes('"') || cleaned.includes('\n')) {
    return `"${cleaned.replace(/"/g, '""')}"`;
  }
  return cleaned;
}

export function exportComplaintsCsv(complaints: Complaint[], reportTitle: string): void {
  const headers = [
    'Complaint ID',
    'Student Name',
    'Student ID',
    'Student Email',
    'Title',
    'Category',
    'Subcategory',
    'Department',
    'Location',
    'Priority',
    'Status',
    'Incident Date',
    'Submitted At',
    'Last Updated',
    'Admin Remarks',
    'Resolution Details',
    'Rejection Reason',
  ];

  const rows = complaints.map((c) => [
    c.complaintId,
    c.studentName,
    c.studentId,
    c.studentEmail,
    c.title,
    c.category,
    c.subcategory,
    c.department,
    c.location,
    c.priority,
    c.status,
    c.incidentDate,
    new Date(c.createdAt).toLocaleString(),
    new Date(c.updatedAt).toLocaleString(),
    c.adminRemarks,
    c.resolutionDetails,
    c.rejectionReason,
  ]);

  const csvContent =
    [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n') + '\n';

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${slug}-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportComplaintsPdf(
  complaints: Complaint[],
  reportTitle: string,
  summaryBreakdown?: { label: string; total: number; pending: number; inProgress: number; resolved: number; rejected: number }[],
): void {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

  doc.setFillColor(30, 64, 175);
  doc.rect(0, 0, doc.internal.pageSize.getWidth(), 68, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('University Complaint Management System', 40, 30);
  doc.setFontSize(11);
  doc.text(`${reportTitle} · Generated ${new Date().toLocaleString()}`, 40, 50);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(10);
  const pending = complaints.filter((c) => c.status === 'Pending').length;
  const inProgress = complaints.filter((c) => c.status === 'In Progress').length;
  const resolved = complaints.filter((c) => c.status === 'Resolved').length;
  const rejected = complaints.filter((c) => c.status === 'Rejected').length;

  doc.text(
    `Records: ${complaints.length}   |   Pending: ${pending}   |   In Progress: ${inProgress}   |   Resolved: ${resolved}   |   Rejected: ${rejected}`,
    40,
    92,
  );

  let nextStartY = 108;

  if (summaryBreakdown && summaryBreakdown.length > 0) {
    autoTable(doc, {
      startY: nextStartY,
      head: [['Group', 'Total', 'Pending', 'In Progress', 'Resolved', 'Rejected']],
      body: summaryBreakdown.map((item) => [
        item.label,
        String(item.total),
        String(item.pending),
        String(item.inProgress),
        String(item.resolved),
        String(item.rejected),
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [30, 58, 138], textColor: 255 },
      margin: { left: 40, right: 40 },
    });
    const lastTable = (doc as jsPDF & { lastAutoTable?: { finalY: number } }).lastAutoTable;
    nextStartY = (lastTable?.finalY ?? 180) + 20;
  }

  autoTable(doc, {
    startY: nextStartY,
    head: [['Complaint ID', 'Student', 'Department', 'Category', 'Title', 'Priority', 'Status', 'Submitted']],
    body: complaints.map((c) => [
      c.complaintId,
      `${c.studentName} (${c.studentId})`,
      c.department,
      c.category,
      c.title,
      c.priority,
      c.status,
      new Date(c.createdAt).toLocaleDateString(),
    ]),
    styles: { fontSize: 8, cellPadding: 4, overflow: 'linebreak' },
    headStyles: { fillColor: [15, 23, 42], textColor: 255 },
    columnStyles: {
      0: { cellWidth: 82 },
      4: { cellWidth: 165 },
    },
    margin: { left: 40, right: 40 },
  });

  const slug = reportTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  doc.save(`${slug}-${new Date().toISOString().slice(0, 10)}.pdf`);
}
