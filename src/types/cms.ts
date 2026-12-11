export const COMPLAINT_CATEGORIES = [
  'Cleanliness and Sanitation',
  'IT Facilities and Internet',
  'Hostel Facilities',
  'Hostel Mess and Food Quality',
  'Teachers and Faculty',
  'Classroom Facilities',
  'Laboratory Facilities',
  'Library Services',
  'Transport Services',
  'Electricity Problems',
  'Water Supply Problems',
  'Washroom Facilities',
  'Security Issues',
  'Administration and Management',
  'Examination and Academic Issues',
  'Fee and Accounts Issues',
  'Sports Facilities',
  'Other University Issues',
] as const;

export type ComplaintCategory = (typeof COMPLAINT_CATEGORIES)[number];

export const CATEGORY_SUBCATEGORIES: Record<ComplaintCategory, string[]> = {
  'Cleanliness and Sanitation': [
    'Classroom & Corridor Cleaning',
    'Waste Disposal & Bins',
    'Campus Grounds & Lawns',
    'Cafeteria Hygiene',
    'Pest Control',
  ],
  'IT Facilities and Internet': [
    'Campus Wi-Fi Connectivity',
    'Portal / LMS Login Issues',
    'Computer Lab Hardware',
    'Projector & Smartboard Fault',
    'Printing & Network Access',
  ],
  'Hostel Facilities': [
    'Room Maintenance & Furniture',
    'Hostel Wi-Fi & Utilities',
    'Laundry & Common Room',
    'Hostel Security & Entry',
    'Allocation & Allotment',
  ],
  'Hostel Mess and Food Quality': [
    'Food Hygiene & Freshness',
    'Menu Variety & Nutrition',
    'Dining Hall Cleanliness',
    'Mess Billing & Timings',
    'Drinking Water in Mess',
  ],
  'Teachers and Faculty': [
    'Class Scheduling & Punctuality',
    'Course Coverage & Syllabus',
    'Grading Transparency',
    'Faculty Conduct & Support',
    'Office Hours Availability',
  ],
  'Classroom Facilities': [
    'Seating & Desks',
    'Air Conditioning & Ventilation',
    'Lighting & Acoustics',
    'Whiteboard & Markers',
    'Audio-Visual Equipment',
  ],
  'Laboratory Facilities': [
    'Lab Equipment Malfunction',
    'Chemical & Material Supplies',
    'Lab Safety Gear',
    'Workstation Software',
    'Lab Scheduling',
  ],
  'Library Services': [
    'Book Availability & Reservations',
    'Study Space & Quiet Zones',
    'Digital Journal Access',
    'Library Hours',
    'Borrowing & Fine Disputes',
  ],
  'Transport Services': [
    'Bus Route Coverage',
    'Bus Timings & Delays',
    'Vehicle Condition & AC',
    'Driver Conduct & Safety',
    'Transport Pass Issues',
  ],
  'Electricity Problems': [
    'Frequent Power Outages',
    'Faulty Sockets & Wiring',
    'Backup Generator Delays',
    'Street & Walkway Lighting',
    'HVAC Electrical Faults',
  ],
  'Water Supply Problems': [
    'Drinking Water Coolers',
    'Low Water Pressure',
    'Water Leakage & Plumbing',
    'Hot Water in Hostels',
    'Water Filtration Quality',
  ],
  'Washroom Facilities': [
    'Cleanliness & Odor',
    'Broken Locks & Doors',
    'Water & Flush Issues',
    'Soap & Tissue Supplies',
    'Drainage Blockage',
  ],
  'Security Issues': [
    'Campus Gate Access Control',
    'Parking & Vehicle Safety',
    'CCTV Coverage',
    'Harassment or Misconduct Report',
    'Lost & Found / Theft',
  ],
  'Administration and Management': [
    'Document & Transcript Delays',
    'Staff Responsiveness',
    'ID Card & Registration Desk',
    'Policy & Circular Clarity',
    'Event Permissions',
  ],
  'Examination and Academic Issues': [
    'Exam Timetable Clashes',
    'Result & Transcript Errors',
    'Attendance Discrepancy',
    'Course Registration Errors',
    'Re-checking & Appeal Process',
  ],
  'Fee and Accounts Issues': [
    'Fee Voucher Generation',
    'Scholarship & Financial Aid',
    'Duplicate Payment Refund',
    'Late Fee Waiver Request',
    'Hostel / Transport Fee Billing',
  ],
  'Sports Facilities': [
    'Ground & Court Maintenance',
    'Sports Equipment Availability',
    'Gymnasium Facilities',
    'Locker Room Conditions',
    'Tournament Scheduling',
  ],
  'Other University Issues': [
    'Campus Medical Center',
    'Canteen & Tuck Shop',
    'Accessibility & Ramps',
    'General Suggestion',
    'Other Unlisted Issue',
  ],
};

export const DEPARTMENTS = [
  'Computer Science',
  'Software Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Business Administration',
  'Mathematics',
  'Physics',
  'Chemistry',
  'Biotechnology',
  'Economics',
  'English & Humanities',
  'Architecture',
  'Pharmacy',
  'Law',
] as const;

export const SEMESTERS = [
  '1st Semester',
  '2nd Semester',
  '3rd Semester',
  '4th Semester',
  '5th Semester',
  '6th Semester',
  '7th Semester',
  '8th Semester',
  'Graduate / MS',
  'PhD / Research',
] as const;

export const PRIORITY_LEVELS = ['Low', 'Medium', 'High', 'Urgent'] as const;
export type PriorityLevel = (typeof PRIORITY_LEVELS)[number];

export const COMPLAINT_STATUSES = ['Pending', 'In Progress', 'Resolved', 'Rejected'] as const;
export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export type UserRole = 'student' | 'admin';

export interface StudentProfile {
  uid: string;
  fullName: string;
  studentId: string;
  email: string;
  department: string;
  semester: string;
  phone: string;
  accountStatus: 'active' | 'deactivated';
  createdAt: string;
}

export interface AdminProfile {
  uid: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'admin';
  createdAt: string;
}

export interface Complaint {
  complaintId: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  title: string;
  category: ComplaintCategory;
  subcategory: string;
  department: string;
  location: string;
  description: string;
  incidentDate: string;
  priority: PriorityLevel;
  attachmentUrl: string | null;
  attachmentName: string | null;
  status: ComplaintStatus;
  adminRemarks: string;
  resolutionDetails: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintHistoryItem {
  historyId: string;
  complaintId: string;
  previousStatus: string;
  newStatus: ComplaintStatus;
  updatedBy: string;
  remarks: string;
  createdAt: string;
}

export interface NotificationItem {
  notificationId: string;
  recipientUid: string;
  title: string;
  message: string;
  complaintId: string | null;
  isRead: boolean;
  createdAt: string;
}

export type AuthUser =
  | { role: 'student'; profile: StudentProfile }
  | { role: 'admin'; profile: AdminProfile };
