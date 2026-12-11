import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'cms-db.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET !== 'REPLACE_WITH_SECURE_RANDOM_SECRET'
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface StoredStudent {
  uid: string;
  fullName: string;
  studentId: string;
  email: string;
  department: string;
  semester: string;
  phone: string;
  accountStatus: 'active' | 'deactivated';
  passwordHash: string;
  createdAt: string;
}

interface StoredAdmin {
  uid: string;
  fullName: string;
  email: string;
  role: 'super_admin' | 'admin';
  passwordHash: string;
  createdAt: string;
}

interface StoredComplaint {
  complaintId: string;
  studentUid: string;
  studentName: string;
  studentId: string;
  studentEmail: string;
  title: string;
  category: string;
  subcategory: string;
  department: string;
  location: string;
  description: string;
  incidentDate: string;
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  attachmentUrl: string | null;
  attachmentName: string | null;
  status: 'Pending' | 'In Progress' | 'Resolved' | 'Rejected';
  adminRemarks: string;
  resolutionDetails: string;
  rejectionReason: string;
  createdAt: string;
  updatedAt: string;
}

interface StoredHistory {
  historyId: string;
  complaintId: string;
  previousStatus: string;
  newStatus: 'Pending' | 'In Progress' | 'Resolved' | 'Rejected';
  updatedBy: string;
  remarks: string;
  createdAt: string;
}

interface StoredNotification {
  notificationId: string;
  recipientUid: string;
  title: string;
  message: string;
  complaintId: string | null;
  isRead: boolean;
  createdAt: string;
}

interface StoredResetRequest {
  email: string;
  role: 'student' | 'admin';
  codeHash: string;
  expiresAt: number;
}

interface CmsDatabase {
  students: StoredStudent[];
  admins: StoredAdmin[];
  complaints: StoredComplaint[];
  complaintHistory: StoredHistory[];
  notifications: StoredNotification[];
  passwordResets: StoredResetRequest[];
  complaintCounter: number;
}

function defaultDb(): CmsDatabase {
  return {
    students: [],
    admins: [],
    complaints: [],
    complaintHistory: [],
    notifications: [],
    passwordResets: [],
    complaintCounter: 1000,
  };
}

function loadDb(): CmsDatabase {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const fresh = defaultDb();
      fs.writeFileSync(DB_FILE, JSON.stringify(fresh, null, 2), 'utf8');
      return fresh;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<CmsDatabase>;
    return {
      students: Array.isArray(parsed.students) ? parsed.students : [],
      admins: Array.isArray(parsed.admins) ? parsed.admins : [],
      complaints: Array.isArray(parsed.complaints) ? parsed.complaints : [],
      complaintHistory: Array.isArray(parsed.complaintHistory) ? parsed.complaintHistory : [],
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
      passwordResets: Array.isArray(parsed.passwordResets) ? parsed.passwordResets : [],
      complaintCounter: typeof parsed.complaintCounter === 'number' ? parsed.complaintCounter : 1000,
    };
  } catch {
    return defaultDb();
  }
}

function saveDb(db: CmsDatabase): void {
  const tempFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const keyBuffer = Buffer.from(keyHex, 'hex');
  const derivedBuffer = crypto.scryptSync(password, salt, 64);
  if (keyBuffer.length !== derivedBuffer.length) return false;
  return crypto.timingSafeEqual(keyBuffer, derivedBuffer);
}

interface SessionPayload {
  uid: string;
  role: 'student' | 'admin';
  exp: number;
}

function createSessionToken(uid: string, role: 'student' | 'admin', rememberMe: boolean): string {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const payload: SessionPayload = { uid, role, exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  try {
    const [encoded, sig] = token.split('.');
    if (!encoded || !sig) return null;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload.uid || !payload.role || typeof payload.exp !== 'number') return null;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function sanitizeStudent(s: StoredStudent) {
  const { passwordHash: _removed, ...safe } = s;
  return safe;
}

function sanitizeAdmin(a: StoredAdmin) {
  const { passwordHash: _removed, ...safe } = a;
  return safe;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CATEGORIES = new Set([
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
]);
const VALID_PRIORITIES = new Set(['Low', 'Medium', 'High', 'Urgent']);
const VALID_STATUSES = new Set(['Pending', 'In Progress', 'Resolved', 'Rejected']);
const ALLOWED_UPLOAD_TYPES: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
};

// Bootstrap initial admin from environment variables if supplied and no admins exist yet.
(function bootstrapAdminIfConfigured() {
  const envEmail = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase();
  const envPassword = process.env.INITIAL_ADMIN_PASSWORD?.trim();
  const envName = process.env.INITIAL_ADMIN_NAME?.trim() || 'Chief Campus Administrator';
  if (envEmail && envPassword && EMAIL_REGEX.test(envEmail) && envPassword.length >= 8) {
    const db = loadDb();
    if (db.admins.length === 0) {
      db.admins.push({
        uid: `adm_${crypto.randomUUID()}`,
        fullName: envName,
        email: envEmail,
        role: 'super_admin',
        passwordHash: hashPassword(envPassword),
        createdAt: new Date().toISOString(),
      });
      saveDb(db);
    }
  }
})();

interface AuthedRequest extends Request {
  auth?: SessionPayload;
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice(7).trim();
  }
  return null;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid. Please log in again.' });
    return;
  }
  req.auth = payload;
  next();
}

function requireStudent(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'student') {
      res.status(403).json({ error: 'Student access required.' });
      return;
    }
    const db = loadDb();
    const student = db.students.find((s) => s.uid === req.auth?.uid);
    if (!student) {
      res.status(401).json({ error: 'Student account not found.' });
      return;
    }
    if (student.accountStatus !== 'active') {
      res.status(403).json({ error: 'Your student account has been deactivated by an administrator.' });
      return;
    }
    next();
  });
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (req.auth?.role !== 'admin') {
      res.status(403).json({ error: 'Administrator privileges required.' });
      return;
    }
    const db = loadDb();
    const admin = db.admins.find((a) => a.uid === req.auth?.uid);
    if (!admin) {
      res.status(403).json({ error: 'Authorized administrator account not found.' });
      return;
    }
    next();
  });
}

function pushNotification(
  db: CmsDatabase,
  recipientUid: string,
  title: string,
  message: string,
  complaintId: string | null,
) {
  db.notifications.unshift({
    notificationId: `notif_${crypto.randomUUID()}`,
    recipientUid,
    title,
    message,
    complaintId,
    isRead: false,
    createdAt: new Date().toISOString(),
  });
}

const app = express();
app.use(express.json({ limit: '10mb' }));

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Secure file serving
app.get('/api/uploads/:filename', (req, res) => {
  const filename = path.basename(req.params.filename);
  if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'Attachment not found.' });
    return;
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(fullPath);
});

// Check whether initial administrator setup is needed
app.get('/api/setup/admin-status', (_req, res) => {
  const db = loadDb();
  res.json({ hasAdmin: db.admins.length > 0 });
});

// One-time initial administrator setup (only works when 0 admins exist)
app.post('/api/setup/first-admin', (req, res) => {
  const db = loadDb();
  if (db.admins.length > 0) {
    res.status(403).json({ error: 'An administrator account already exists. Use Admin Login instead.' });
    return;
  }

  const fullName = String(req.body?.fullName || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
    return;
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    res.status(400).json({ error: 'Please provide a valid administrator email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }
  if (db.students.some((s) => s.email === email)) {
    res.status(409).json({ error: 'This email is already registered as a student account.' });
    return;
  }

  const admin: StoredAdmin = {
    uid: `adm_${crypto.randomUUID()}`,
    fullName,
    email,
    role: 'super_admin',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.admins.push(admin);
  saveDb(db);

  const token = createSessionToken(admin.uid, 'admin', false);
  res.status(201).json({
    token,
    user: { role: 'admin', profile: sanitizeAdmin(admin) },
  });
});

// Student Registration
app.post('/api/auth/student/register', (req, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  const studentId = String(req.body?.studentId || '').trim().toUpperCase();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const department = String(req.body?.department || '').trim();
  const semester = String(req.body?.semester || '').trim();
  const phone = String(req.body?.phone || '').trim();
  const password = String(req.body?.password || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
    return;
  }
  if (studentId.length < 3 || studentId.length > 40 || !/^[A-Z0-9\-/]+$/.test(studentId)) {
    res.status(400).json({ error: 'Enter a valid Student ID / Registration Number (letters, numbers, hyphens).' });
    return;
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    res.status(400).json({ error: 'Enter a valid university email address.' });
    return;
  }
  if (!department || department.length > 80) {
    res.status(400).json({ error: 'Please select your department.' });
    return;
  }
  if (!semester || semester.length > 40) {
    res.status(400).json({ error: 'Please select your current semester.' });
    return;
  }
  if (phone.length < 7 || phone.length > 25) {
    res.status(400).json({ error: 'Enter a valid phone number.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (password !== confirmPassword) {
    res.status(400).json({ error: 'Password and confirm password do not match.' });
    return;
  }

  const db = loadDb();
  if (db.students.some((s) => s.email === email) || db.admins.some((a) => a.email === email)) {
    res.status(409).json({ error: 'An account with this email address already exists.' });
    return;
  }
  if (db.students.some((s) => s.studentId === studentId)) {
    res.status(409).json({ error: 'This Student ID / Registration Number is already registered.' });
    return;
  }

  const student: StoredStudent = {
    uid: `stu_${crypto.randomUUID()}`,
    fullName,
    studentId,
    email,
    department,
    semester,
    phone,
    accountStatus: 'active',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.students.push(student);
  pushNotification(
    db,
    student.uid,
    'Welcome to University CMS',
    'Your student account is active. You can submit and track campus complaints anytime.',
    null,
  );
  saveDb(db);

  const token = createSessionToken(student.uid, 'student', true);
  res.status(201).json({
    token,
    user: { role: 'student', profile: sanitizeStudent(student) },
  });
});

// Student Login
app.post('/api/auth/student/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  const rememberMe = Boolean(req.body?.rememberMe);

  if (!EMAIL_REGEX.test(email) || !password) {
    res.status(400).json({ error: 'Please enter a valid email address and password.' });
    return;
  }

  const db = loadDb();
  const student = db.students.find((s) => s.email === email);
  if (!student || !verifyPassword(password, student.passwordHash)) {
    res.status(401).json({ error: 'Invalid university email or password.' });
    return;
  }
  if (student.accountStatus !== 'active') {
    res.status(403).json({ error: 'Your student account is currently deactivated. Please contact administration.' });
    return;
  }

  const token = createSessionToken(student.uid, 'student', rememberMe);
  res.json({
    token,
    user: { role: 'student', profile: sanitizeStudent(student) },
  });
});

// Admin Login (strictly checks admins collection; students cannot authenticate here)
app.post('/api/auth/admin/login', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!EMAIL_REGEX.test(email) || !password) {
    res.status(400).json({ error: 'Please enter a valid administrator email and password.' });
    return;
  }

  const db = loadDb();
  const admin = db.admins.find((a) => a.email === email);
  if (!admin || !verifyPassword(password, admin.passwordHash)) {
    res.status(401).json({ error: 'Invalid administrator credentials or unauthorized account.' });
    return;
  }

  const token = createSessionToken(admin.uid, 'admin', false);
  res.json({
    token,
    user: { role: 'admin', profile: sanitizeAdmin(admin) },
  });
});

// Get current session user
app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  if (req.auth?.role === 'student') {
    const student = db.students.find((s) => s.uid === req.auth?.uid);
    if (!student) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }
    if (student.accountStatus !== 'active') {
      res.status(403).json({ error: 'Your student account has been deactivated.' });
      return;
    }
    res.json({ role: 'student', profile: sanitizeStudent(student) });
    return;
  }
  if (req.auth?.role === 'admin') {
    const admin = db.admins.find((a) => a.uid === req.auth?.uid);
    if (!admin) {
      res.status(403).json({ error: 'Administrator account not found.' });
      return;
    }
    res.json({ role: 'admin', profile: sanitizeAdmin(admin) });
    return;
  }
  res.status(401).json({ error: 'Invalid session.' });
});

// Forgot password request (generates short-lived 6-digit verification code on server)
app.post('/api/auth/forgot-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = req.body?.role === 'admin' ? 'admin' : 'student';

  if (!EMAIL_REGEX.test(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }

  const db = loadDb();
  const accountExists =
    role === 'admin'
      ? db.admins.some((a) => a.email === email)
      : db.students.some((s) => s.email === email);

  if (accountExists) {
    const code = String(crypto.randomInt(100000, 999999));
    const codeHash = crypto.createHash('sha256').update(code).digest('hex');
    db.passwordResets = db.passwordResets.filter((r) => !(r.email === email && r.role === role));
    db.passwordResets.push({
      email,
      role,
      codeHash,
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    saveDb(db);
    // Log reset code in server console for administrator/IT support verification when no SMTP server is configured.
    console.info(`[CMS Password Reset] Verification code generated for ${role} (${email}): ${code}`);
  }

  res.json({
    message:
      'If an account matches that email, a 6-digit verification code has been issued. Check your university inbox or contact Campus IT Support for the server verification code.',
  });
});

// Confirm password reset with verification code
app.post('/api/auth/reset-password', (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const role = req.body?.role === 'admin' ? 'admin' : 'student';
  const code = String(req.body?.code || '').trim();
  const newPassword = String(req.body?.newPassword || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (!EMAIL_REGEX.test(email) || !code) {
    res.status(400).json({ error: 'Email and 6-digit verification code are required.' });
    return;
  }
  if (newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'New password must be at least 8 characters long.' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }

  const db = loadDb();
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');
  const resetIdx = db.passwordResets.findIndex(
    (r) => r.email === email && r.role === role && r.codeHash === codeHash && r.expiresAt > Date.now(),
  );

  if (resetIdx === -1) {
    res.status(400).json({ error: 'Invalid or expired verification code.' });
    return;
  }

  if (role === 'admin') {
    const admin = db.admins.find((a) => a.email === email);
    if (!admin) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    admin.passwordHash = hashPassword(newPassword);
  } else {
    const student = db.students.find((s) => s.email === email);
    if (!student) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    student.passwordHash = hashPassword(newPassword);
  }

  db.passwordResets.splice(resetIdx, 1);
  saveDb(db);
  res.json({ message: 'Password updated successfully. You can now log in.' });
});

// Change Password (authenticated student or admin)
app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
  const currentPassword = String(req.body?.currentPassword || '');
  const newPassword = String(req.body?.newPassword || '');
  const confirmPassword = String(req.body?.confirmPassword || '');

  if (!currentPassword || newPassword.length < 8 || newPassword.length > 128) {
    res.status(400).json({ error: 'Provide your current password and a new password (min 8 characters).' });
    return;
  }
  if (newPassword !== confirmPassword) {
    res.status(400).json({ error: 'New password and confirmation do not match.' });
    return;
  }

  const db = loadDb();
  if (req.auth?.role === 'student') {
    const student = db.students.find((s) => s.uid === req.auth?.uid);
    if (!student || !verifyPassword(currentPassword, student.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    student.passwordHash = hashPassword(newPassword);
    saveDb(db);
    res.json({ message: 'Password changed successfully.' });
    return;
  }

  if (req.auth?.role === 'admin') {
    const admin = db.admins.find((a) => a.uid === req.auth?.uid);
    if (!admin || !verifyPassword(currentPassword, admin.passwordHash)) {
      res.status(401).json({ error: 'Current password is incorrect.' });
      return;
    }
    admin.passwordHash = hashPassword(newPassword);
    saveDb(db);
    res.json({ message: 'Password changed successfully.' });
    return;
  }

  res.status(403).json({ error: 'Unauthorized.' });
});

// Update Student Profile (permitted fields only)
app.patch('/api/student/profile', requireStudent, (req: AuthedRequest, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  const department = String(req.body?.department || '').trim();
  const semester = String(req.body?.semester || '').trim();
  const phone = String(req.body?.phone || '').trim();

  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
    return;
  }
  if (!department || department.length > 80) {
    res.status(400).json({ error: 'Select a valid department.' });
    return;
  }
  if (!semester || semester.length > 40) {
    res.status(400).json({ error: 'Select a valid semester.' });
    return;
  }
  if (phone.length < 7 || phone.length > 25) {
    res.status(400).json({ error: 'Enter a valid phone number.' });
    return;
  }

  const db = loadDb();
  const student = db.students.find((s) => s.uid === req.auth?.uid);
  if (!student) {
    res.status(404).json({ error: 'Student profile not found.' });
    return;
  }

  student.fullName = fullName;
  student.department = department;
  student.semester = semester;
  student.phone = phone;
  saveDb(db);

  res.json({ profile: sanitizeStudent(student) });
});

// Student: Submit a complaint
app.post('/api/complaints', requireStudent, (req: AuthedRequest, res) => {
  const db = loadDb();
  const student = db.students.find((s) => s.uid === req.auth?.uid);
  if (!student) {
    res.status(404).json({ error: 'Student account not found.' });
    return;
  }

  const title = String(req.body?.title || '').trim();
  const category = String(req.body?.category || '').trim();
  const subcategory = String(req.body?.subcategory || '').trim();
  const department = String(req.body?.department || '').trim();
  const location = String(req.body?.location || '').trim();
  const description = String(req.body?.description || '').trim();
  const incidentDate = String(req.body?.incidentDate || '').trim();
  const priority = String(req.body?.priority || '').trim();
  const attachment = req.body?.attachment as
    | { name?: string; mimeType?: string; base64?: string }
    | null
    | undefined;

  if (title.length < 5 || title.length > 160) {
    res.status(400).json({ error: 'Complaint title must be between 5 and 160 characters.' });
    return;
  }
  if (!VALID_CATEGORIES.has(category)) {
    res.status(400).json({ error: 'Invalid complaint category selected.' });
    return;
  }
  if (!subcategory || subcategory.length > 100) {
    res.status(400).json({ error: 'Please select or enter a subcategory.' });
    return;
  }
  if (!department || department.length > 80) {
    res.status(400).json({ error: 'Please select a department.' });
    return;
  }
  if (location.length < 2 || location.length > 140) {
    res.status(400).json({ error: 'Location / Building must be between 2 and 140 characters.' });
    return;
  }
  if (description.length < 15 || description.length > 4000) {
    res.status(400).json({ error: 'Detailed description must be between 15 and 4000 characters.' });
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(incidentDate)) {
    res.status(400).json({ error: 'Please select a valid incident date.' });
    return;
  }
  if (!VALID_PRIORITIES.has(priority)) {
    res.status(400).json({ error: 'Invalid priority level.' });
    return;
  }

  let attachmentUrl: string | null = null;
  let attachmentName: string | null = null;

  if (attachment && attachment.base64) {
    const mimeType = String(attachment.mimeType || '');
    const ext = ALLOWED_UPLOAD_TYPES[mimeType];
    if (!ext) {
      res.status(400).json({ error: 'Only PNG, JPG, WEBP images or PDF documents are permitted.' });
      return;
    }
    const cleanBase64 = String(attachment.base64).replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(cleanBase64, 'base64');
    if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
      res.status(400).json({ error: 'Uploaded attachment must be under 5 MB.' });
      return;
    }
    const safeFilename = `${crypto.randomUUID()}${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, safeFilename), buffer);
    attachmentUrl = `/api/uploads/${safeFilename}`;
    attachmentName = String(attachment.name || `attachment${ext}`).slice(0, 120);
  }

  db.complaintCounter += 1;
  const year = new Date().getFullYear();
  const complaintId = `CMP-${year}-${db.complaintCounter}`;
  const now = new Date().toISOString();

  const complaint: StoredComplaint = {
    complaintId,
    studentUid: student.uid,
    studentName: student.fullName,
    studentId: student.studentId,
    studentEmail: student.email,
    title,
    category,
    subcategory,
    department,
    location,
    description,
    incidentDate,
    priority: priority as StoredComplaint['priority'],
    attachmentUrl,
    attachmentName,
    status: 'Pending',
    adminRemarks: '',
    resolutionDetails: '',
    rejectionReason: '',
    createdAt: now,
    updatedAt: now,
  };

  db.complaints.unshift(complaint);
  db.complaintHistory.unshift({
    historyId: `hist_${crypto.randomUUID()}`,
    complaintId,
    previousStatus: 'Submitted',
    newStatus: 'Pending',
    updatedBy: student.fullName,
    remarks: 'Complaint submitted via Student Portal and queued for administrative review.',
    createdAt: now,
  });

  pushNotification(
    db,
    student.uid,
    `Complaint ${complaintId} Submitted`,
    `Your complaint "${title}" has been logged with status Pending.`,
    complaintId,
  );

  for (const admin of db.admins) {
    pushNotification(
      db,
      admin.uid,
      `New ${priority} Priority Complaint`,
      `${student.fullName} (${student.studentId}) filed ${complaintId}: "${title}".`,
      complaintId,
    );
  }

  saveDb(db);
  res.status(201).json({ complaint });
});

// List complaints (Students see only their own; Admins see all)
app.get('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  if (req.auth?.role === 'student') {
    const own = db.complaints.filter((c) => c.studentUid === req.auth?.uid);
    res.json({ complaints: own });
    return;
  }
  if (req.auth?.role === 'admin') {
    res.json({ complaints: db.complaints });
    return;
  }
  res.status(403).json({ error: 'Unauthorized.' });
});

// Get single complaint + its history (Students restricted to own complaints)
app.get('/api/complaints/:complaintId', requireAuth, (req: AuthedRequest, res) => {
  const complaintId = String(req.params.complaintId || '').trim().toUpperCase();
  const db = loadDb();
  const complaint = db.complaints.find((c) => c.complaintId.toUpperCase() === complaintId);
  if (!complaint) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }
  if (req.auth?.role === 'student' && complaint.studentUid !== req.auth.uid) {
    res.status(403).json({ error: 'You are not authorized to view this complaint.' });
    return;
  }

  const history = db.complaintHistory
    .filter((h) => h.complaintId === complaint.complaintId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  res.json({ complaint, history });
});

// Admin: Update complaint status, remarks, resolution details, rejection reason
app.patch('/api/complaints/:complaintId/status', requireAdmin, (req: AuthedRequest, res) => {
  const complaintId = String(req.params.complaintId || '').trim();
  const nextStatus = String(req.body?.status || '').trim();
  const adminRemarks = String(req.body?.adminRemarks || '').trim();
  const resolutionDetails = String(req.body?.resolutionDetails || '').trim();
  const rejectionReason = String(req.body?.rejectionReason || '').trim();

  if (!VALID_STATUSES.has(nextStatus)) {
    res.status(400).json({ error: 'Invalid status value.' });
    return;
  }
  if (adminRemarks.length > 2000 || resolutionDetails.length > 2000 || rejectionReason.length > 2000) {
    res.status(400).json({ error: 'Remarks and resolution fields must be under 2000 characters.' });
    return;
  }
  if (nextStatus === 'Rejected' && rejectionReason.length < 10) {
    res.status(400).json({ error: 'A detailed rejection reason (at least 10 characters) is mandatory when rejecting a complaint.' });
    return;
  }
  if (nextStatus === 'Resolved' && resolutionDetails.length < 5 && adminRemarks.length < 5) {
    res.status(400).json({ error: 'Please provide resolution details or remarks when marking a complaint as Resolved.' });
    return;
  }

  const db = loadDb();
  const admin = db.admins.find((a) => a.uid === req.auth?.uid);
  const complaint = db.complaints.find((c) => c.complaintId === complaintId);
  if (!complaint || !admin) {
    res.status(404).json({ error: 'Complaint not found.' });
    return;
  }

  const previousStatus = complaint.status;
  const now = new Date().toISOString();

  complaint.status = nextStatus as StoredComplaint['status'];
  complaint.adminRemarks = adminRemarks;
  complaint.resolutionDetails = nextStatus === 'Resolved' ? resolutionDetails : complaint.resolutionDetails;
  complaint.rejectionReason = nextStatus === 'Rejected' ? rejectionReason : '';
  complaint.updatedAt = now;

  const historyRemark =
    nextStatus === 'Rejected'
      ? `Rejected: ${rejectionReason}${adminRemarks ? ` | Remarks: ${adminRemarks}` : ''}`
      : nextStatus === 'Resolved'
        ? `Resolved: ${resolutionDetails || adminRemarks}`
        : adminRemarks || `Status updated from ${previousStatus} to ${nextStatus}.`;

  const historyEntry: StoredHistory = {
    historyId: `hist_${crypto.randomUUID()}`,
    complaintId: complaint.complaintId,
    previousStatus,
    newStatus: complaint.status,
    updatedBy: `${admin.fullName} (Admin)`,
    remarks: historyRemark,
    createdAt: now,
  };
  db.complaintHistory.unshift(historyEntry);

  const notifTitle =
    nextStatus === 'Resolved'
      ? `Complaint ${complaint.complaintId} Resolved`
      : nextStatus === 'Rejected'
        ? `Complaint ${complaint.complaintId} Rejected`
        : nextStatus === 'In Progress'
          ? `Complaint ${complaint.complaintId} Under Review`
          : `Complaint ${complaint.complaintId} Updated`;

  const notifBody =
    nextStatus === 'Rejected'
      ? `Your complaint "${complaint.title}" was rejected. Reason: ${rejectionReason}`
      : nextStatus === 'Resolved'
        ? `Your complaint "${complaint.title}" has been resolved. ${resolutionDetails || adminRemarks}`
        : `Status changed from ${previousStatus} to ${nextStatus}. ${adminRemarks ? `Remarks: ${adminRemarks}` : ''}`;

  pushNotification(db, complaint.studentUid, notifTitle, notifBody.trim(), complaint.complaintId);
  saveDb(db);

  const history = db.complaintHistory
    .filter((h) => h.complaintId === complaint.complaintId)
    .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

  res.json({ complaint, history });
});

// Admin: List all students
app.get('/api/admin/students', requireAdmin, (_req, res) => {
  const db = loadDb();
  res.json({ students: db.students.map(sanitizeStudent) });
});

// Admin: Activate or deactivate student account
app.patch('/api/admin/students/:uid/status', requireAdmin, (req, res) => {
  const uid = String(req.params.uid || '');
  const accountStatus = req.body?.accountStatus;
  if (accountStatus !== 'active' && accountStatus !== 'deactivated') {
    res.status(400).json({ error: 'Account status must be active or deactivated.' });
    return;
  }

  const db = loadDb();
  const student = db.students.find((s) => s.uid === uid);
  if (!student) {
    res.status(404).json({ error: 'Student not found.' });
    return;
  }

  student.accountStatus = accountStatus;
  saveDb(db);
  res.json({ student: sanitizeStudent(student) });
});

// Admin: Create another authorized administrator account (only existing admins can add admins)
app.post('/api/admin/create-admin', requireAdmin, (req: AuthedRequest, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Administrator full name must be between 2 and 100 characters.' });
    return;
  }
  if (!EMAIL_REGEX.test(email) || email.length > 120) {
    res.status(400).json({ error: 'Enter a valid email address.' });
    return;
  }
  if (password.length < 8 || password.length > 128) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }

  const db = loadDb();
  if (db.admins.some((a) => a.email === email) || db.students.some((s) => s.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const newAdmin: StoredAdmin = {
    uid: `adm_${crypto.randomUUID()}`,
    fullName,
    email,
    role: 'admin',
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  db.admins.push(newAdmin);
  saveDb(db);
  res.status(201).json({ admin: sanitizeAdmin(newAdmin) });
});

// Admin: Update admin profile name
app.patch('/api/admin/profile', requireAdmin, (req: AuthedRequest, res) => {
  const fullName = String(req.body?.fullName || '').trim();
  if (fullName.length < 2 || fullName.length > 100) {
    res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
    return;
  }
  const db = loadDb();
  const admin = db.admins.find((a) => a.uid === req.auth?.uid);
  if (!admin) {
    res.status(404).json({ error: 'Administrator not found.' });
    return;
  }
  admin.fullName = fullName;
  saveDb(db);
  res.json({ profile: sanitizeAdmin(admin) });
});

// Notifications for current user
app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  const items = db.notifications.filter((n) => n.recipientUid === req.auth?.uid);
  res.json({ notifications: items });
});

app.patch('/api/notifications/:notificationId/read', requireAuth, (req: AuthedRequest, res) => {
  const notificationId = String(req.params.notificationId || '');
  const db = loadDb();
  const item = db.notifications.find(
    (n) => n.notificationId === notificationId && n.recipientUid === req.auth?.uid,
  );
  if (!item) {
    res.status(404).json({ error: 'Notification not found.' });
    return;
  }
  item.isRead = true;
  saveDb(db);
  res.json({ notification: item });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
  const db = loadDb();
  for (const item of db.notifications) {
    if (item.recipientUid === req.auth?.uid) {
      item.isRead = true;
    }
  }
  saveDb(db);
  res.json({ ok: true });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`University CMS server listening on http://localhost:${PORT}`);
  });
}

startServer();
