import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_PRIMARY_ADMIN_EMAIL = 'raju.lpa2022@gmail.com';
const REVOKED_LEGACY_EMAILS = new Set(['rajumoktan@gmail.com']);
const OFFICIAL_SCHOOL_EMAIL = 'lifeprepacademy2022@gmail.com';

const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB max per image
const MAX_VIDEO_BYTES = 15 * 1024 * 1024; // 15 MB max per short highlight video
const MAX_EVENT_PHOTOS = 10;

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');
const DATA_DIR = path.resolve(__dirname, 'data');
const EVENTS_DATA_FILE = path.join(DATA_DIR, 'events.json');
const INQUIRIES_DATA_FILE = path.join(DATA_DIR, 'inquiries.json');
const SITE_CONTENT_FILE = path.join(DATA_DIR, 'site-content.json');
const UPDATES_DATA_FILE = path.join(DATA_DIR, 'updates.json');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

interface ClaimedAdmin {
  primaryEmail: string;
  salt: string;
  passwordHash: string;
}

interface AdminTokenPayload {
  email: string;
  role: 'primary' | 'staff';
  exp: number;
}

interface AuthenticatedRequest extends Request {
  admin?: AdminTokenPayload;
}

function getEnvPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getPrimaryAdminEmail(): string {
  const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  if (envEmail && isValidEmail(envEmail) && !REVOKED_LEGACY_EMAILS.has(envEmail)) {
    return envEmail;
  }
  return DEFAULT_PRIMARY_ADMIN_EMAIL;
}

let claimedAdmin: ClaimedAdmin | null = null;
let staffEmails: string[] = [getPrimaryAdminEmail()];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isRevokedEmail(email: string): boolean {
  return REVOKED_LEGACY_EMAILS.has(email.trim().toLowerCase());
}

function hashPassword(password: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function verifyScryptPassword(password: string, salt: string, expectedHashHex: string): boolean {
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHashHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function verifyConstantTimeString(input: string, expected: string): boolean {
  const inputHash = crypto.createHash('sha256').update(input).digest();
  const expectedHash = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(inputHash, expectedHash);
}

function signToken(payload: AdminTokenPayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifyToken(token: string): AdminTokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig);
  const expectedBuf = Buffer.from(expectedSig);
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as AdminTokenPayload;

    if (!decoded.email || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    if (isRevokedEmail(decoded.email)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function isAdminConfigured(): boolean {
  return Boolean(getEnvPasscode()) || claimedAdmin !== null;
}

function ensurePrimaryInStaffList() {
  const primary = getPrimaryAdminEmail();
  const sanitized = staffEmails.filter((e) => !isRevokedEmail(e) && e !== primary);
  staffEmails = [primary, ...sanitized];
}

function requireAdminAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const verified = verifyToken(token);
  if (!verified) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }

  ensurePrimaryInStaffList();
  const cleanEmail = verified.email.toLowerCase();
  if (isRevokedEmail(cleanEmail) || !staffEmails.includes(cleanEmail)) {
    res.status(403).json({ error: 'Access has been revoked.' });
    return;
  }

  req.admin = verified;
  next();
}

function detectAllowedMedia(
  contentTypeHeader: string,
  buffer: Buffer
): { ext: string; kind: 'image' | 'video'; mimeType: string } | null {
  const mime = contentTypeHeader.split(';')[0].trim().toLowerCase();

  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return { ext: '.jpg', kind: 'image', mimeType: 'image/jpeg' };
    }
    return null;
  }

  if (mime === 'image/png') {
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    ) {
      return { ext: '.png', kind: 'image', mimeType: 'image/png' };
    }
    return null;
  }

  if (mime === 'image/webp') {
    if (
      buffer.length >= 12 &&
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return { ext: '.webp', kind: 'image', mimeType: 'image/webp' };
    }
    return null;
  }

  if (mime === 'image/gif') {
    const header = buffer.subarray(0, 4).toString('ascii');
    if (buffer.length >= 6 && header === 'GIF8') {
      return { ext: '.gif', kind: 'image', mimeType: 'image/gif' };
    }
    return null;
  }

  if (mime === 'video/mp4') {
    if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
      return { ext: '.mp4', kind: 'video', mimeType: 'video/mp4' };
    }
    return null;
  }

  if (mime === 'video/webm') {
    if (
      buffer.length >= 4 &&
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3
    ) {
      return { ext: '.webm', kind: 'video', mimeType: 'video/webm' };
    }
    return null;
  }

  return null;
}

function isSafeMediaRef(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/')) {
    return !trimmed.startsWith('//');
  }
  if (trimmed.startsWith('data:image/')) {
    return !trimmed.startsWith('data:image/svg+xml');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();

  // Serve uploaded event photos & videos with byte-range streaming support
  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      fallthrough: false,
      maxAge: '1d',
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
      }
    })
  );

  // Raw binary media upload route (authenticated admins only; strict magic-byte & size limits)
  app.post(
    '/api/admin/media',
    requireAdminAuth,
    express.raw({
      type: ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'video/mp4', 'video/webm'],
      limit: `${MAX_VIDEO_BYTES + 1024}b`
    }),
    (req: AuthenticatedRequest, res: Response) => {
      const contentType = String(req.headers['content-type'] || '');
      const body = req.body;

      if (!Buffer.isBuffer(body) || body.length === 0) {
        res.status(400).json({ error: 'Unsupported or empty media file. Allowed: JPG, PNG, WebP, GIF, MP4, WebM.' });
        return;
      }

      const detected = detectAllowedMedia(contentType, body);
      if (!detected) {
        res.status(400).json({ error: 'Invalid file format. Only JPG, PNG, WebP, GIF images and MP4/WebM videos are allowed.' });
        return;
      }

      if (detected.kind === 'image' && body.length > MAX_IMAGE_BYTES) {
        res.status(413).json({ error: 'Image file exceeds the 5 MB limit.' });
        return;
      }

      if (detected.kind === 'video' && body.length > MAX_VIDEO_BYTES) {
        res.status(413).json({
          error: 'Video file exceeds the 15 MB limit. Please upload a shorter clip or paste a YouTube link.'
        });
        return;
      }

      const filename = `${crypto.randomUUID()}${detected.ext}`;
      const targetPath = path.join(UPLOADS_DIR, filename);

      try {
        fs.writeFileSync(targetPath, body);
        res.json({
          url: `/uploads/${filename}`,
          kind: detected.kind,
          mimeType: detected.mimeType,
          size: body.length
        });
      } catch {
        res.status(500).json({ error: 'Failed to store uploaded media.' });
      }
    }
  );

  app.use(express.json({ limit: '2mb' }));

  // Handle oversized raw/JSON payloads with clean JSON response
  app.use((err: Error & { type?: string; status?: number }, _req: Request, res: Response, next: NextFunction) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      res.status(413).json({
        error: 'Uploaded file exceeds the size limit (max 15 MB for videos, 5 MB for images).'
      });
      return;
    }
    next(err);
  });

  // Check whether admin credentials are configured (never leaks emails or secrets)
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const configured = isAdminConfigured();
    res.json({
      configured,
      requiresSetup: !configured
    });
  });

  // First-run inline setup (restricted strictly to the primary admin email)
  app.post('/api/admin/setup', (req: Request, res: Response) => {
    if (isAdminConfigured()) {
      res.status(403).json({ error: 'Admin account is already configured.' });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const cleanEmail = rawEmail.trim().toLowerCase();
    const primaryEmail = getPrimaryAdminEmail();

    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (isRevokedEmail(cleanEmail) || cleanEmail !== primaryEmail) {
      res.status(403).json({ error: 'This email address is not authorized to set up admin access.' });
      return;
    }

    if (rawPassword.trim().length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const { salt, hash } = hashPassword(rawPassword);
    claimedAdmin = {
      primaryEmail,
      salt,
      passwordHash: hash
    };
    staffEmails = [primaryEmail];

    const token = signToken({
      email: primaryEmail,
      role: 'primary',
      exp: Date.now() + TOKEN_TTL_MS
    });

    res.json({
      token,
      email: primaryEmail,
      primaryEmail,
      isPrimary: true
    });
  });

  // Server-verified staff sign-in
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const rawPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    const cleanEmail = rawEmail.trim().toLowerCase();

    if (!cleanEmail || !rawPassword) {
      res.status(400).json({ error: 'Please enter your email and password.' });
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (!isAdminConfigured()) {
      res.status(409).json({ error: 'Initial admin setup is required.' });
      return;
    }

    if (isRevokedEmail(cleanEmail)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    ensurePrimaryInStaffList();
    const primaryEmail = getPrimaryAdminEmail();
    const isEmailAllowed = staffEmails.includes(cleanEmail);

    const envPasscode = getEnvPasscode();
    let passwordMatches = false;

    if (envPasscode) {
      passwordMatches = verifyConstantTimeString(rawPassword, envPasscode);
    } else if (claimedAdmin) {
      passwordMatches = verifyScryptPassword(
        rawPassword,
        claimedAdmin.salt,
        claimedAdmin.passwordHash
      );
    }

    if (!isEmailAllowed || !passwordMatches) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isPrimary = cleanEmail === primaryEmail;
    const token = signToken({
      email: cleanEmail,
      role: isPrimary ? 'primary' : 'staff',
      exp: Date.now() + TOKEN_TTL_MS
    });

    res.json({
      token,
      email: cleanEmail,
      primaryEmail,
      isPrimary
    });
  });

  // Get authorized staff list
  app.get('/api/admin/staff', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    ensurePrimaryInStaffList();
    const primaryEmail = getPrimaryAdminEmail();
    res.json({
      emails: staffEmails,
      primaryEmail,
      isPrimary: req.admin?.role === 'primary'
    });
  });

  // Add authorized admin email (Primary Admin only)
  app.post('/api/admin/staff', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.admin?.role !== 'primary') {
      res.status(403).json({ error: 'Only the primary administrator can add admin emails.' });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const target = rawEmail.trim().toLowerCase();

    if (!isValidEmail(target)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (isRevokedEmail(target)) {
      res.status(403).json({ error: 'This legacy email cannot be granted admin access.' });
      return;
    }

    ensurePrimaryInStaffList();
    if (staffEmails.includes(target)) {
      res.status(409).json({ error: 'This email already has admin access.' });
      return;
    }

    staffEmails = [...staffEmails, target];
    res.json({
      emails: staffEmails,
      primaryEmail: getPrimaryAdminEmail(),
      isPrimary: true
    });
  });

  // Remove authorized admin email (Primary Admin only)
  app.delete('/api/admin/staff', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    if (req.admin?.role !== 'primary') {
      res.status(403).json({ error: 'Only the primary administrator can remove admin emails.' });
      return;
    }

    const rawEmail = typeof req.body?.email === 'string' ? req.body.email : '';
    const target = rawEmail.trim().toLowerCase();
    const primaryEmail = getPrimaryAdminEmail();

    if (!target) {
      res.status(400).json({ error: 'Email is required.' });
      return;
    }

    if (target === primaryEmail) {
      res.status(400).json({ error: 'Cannot remove the primary admin email.' });
      return;
    }

    staffEmails = staffEmails.filter((em) => em !== target);
    res.json({
      emails: staffEmails,
      primaryEmail,
      isPrimary: true
    });
  });

  // Public events endpoint (persisted on disk when saved by an admin)
  app.get('/api/events', (_req: Request, res: Response) => {
    try {
      if (!fs.existsSync(EVENTS_DATA_FILE)) {
        res.json({ events: null });
        return;
      }
      const raw = fs.readFileSync(EVENTS_DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      res.json({ events: Array.isArray(parsed) ? parsed : null });
    } catch {
      res.json({ events: null });
    }
  });

  // Admin save events endpoint (enforces max 10 photos & safe media URLs)
  app.put('/api/admin/events', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const incoming = req.body?.events;
    if (!Array.isArray(incoming)) {
      res.status(400).json({ error: 'Events payload must be an array.' });
      return;
    }

    const sanitizedEvents = incoming.slice(0, 100).map((evt: Record<string, unknown>) => {
      const rawPhotos = Array.isArray(evt.photos) ? evt.photos : [];
      const photos = rawPhotos.filter(isSafeMediaRef).slice(0, MAX_EVENT_PHOTOS);
      const videoUrl = isSafeMediaRef(evt.videoUrl) ? evt.videoUrl.trim() : '';

      return {
        id: typeof evt.id === 'string' ? evt.id.slice(0, 80) : `evt-${Date.now()}`,
        title: typeof evt.title === 'string' ? evt.title.slice(0, 200) : '',
        date: typeof evt.date === 'string' ? evt.date.slice(0, 80) : '',
        month: typeof evt.month === 'string' ? evt.month.slice(0, 12) : 'SEP',
        day: typeof evt.day === 'string' ? evt.day.slice(0, 8) : '15',
        time: typeof evt.time === 'string' ? evt.time.slice(0, 80) : '',
        location: typeof evt.location === 'string' ? evt.location.slice(0, 160) : '',
        category: typeof evt.category === 'string' ? evt.category.slice(0, 60) : 'Academics',
        description: typeof evt.description === 'string' ? evt.description.slice(0, 2000) : '',
        photos,
        videoUrl
      };
    });

    try {
      fs.writeFileSync(EVENTS_DATA_FILE, JSON.stringify(sanitizedEvents, null, 2), 'utf8');
      res.json({ events: sanitizedEvents });
    } catch {
      res.status(500).json({ error: 'Failed to save events.' });
    }
  });

  // Unified public admissions / open inquiry / campus tour submission endpoint
  app.post('/api/inquiries', (req: Request, res: Response) => {
    const type = req.body?.type === 'tour' ? 'tour' : 'admissions';
    const payload = typeof req.body?.data === 'object' && req.body?.data !== null ? req.body.data : {};

    const referenceNumber = `LPA-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      id: `inq-${Date.now()}`,
      referenceNumber,
      type,
      recipientEmail: OFFICIAL_SCHOOL_EMAIL,
      submittedAt: new Date().toISOString(),
      data: {
        parentName: String(payload.parentName || '').slice(0, 120),
        senderEmail: String(payload.parentEmail || payload.email || '').slice(0, 160),
        phone: String(payload.parentPhone || payload.phone || '').slice(0, 60),
        studentName: `${String(payload.studentFirstName || '')} ${String(payload.studentLastName || '')}`.trim().slice(0, 120),
        grade: String(payload.applyingGrade || payload.gradeOfInterest || '').slice(0, 100),
        details: String(payload.message || payload.specialRequests || '').slice(0, 2000),
        preferredDate: String(payload.preferredDate || '').slice(0, 40),
        preferredTimeSlot: String(payload.preferredTimeSlot || '').slice(0, 60),
        tourType: String(payload.tourType || '').slice(0, 40)
      }
    };

    try {
      let existing: unknown[] = [];
      if (fs.existsSync(INQUIRIES_DATA_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(INQUIRIES_DATA_FILE, 'utf8'));
        if (Array.isArray(parsed)) existing = parsed;
      }
      const updated = [record, ...existing].slice(0, 500);
      fs.writeFileSync(INQUIRIES_DATA_FILE, JSON.stringify(updated, null, 2), 'utf8');
    } catch {
      // Non-fatal: still return reference and official recipient email
    }

    res.json({
      ok: true,
      referenceNumber,
      recipientEmail: OFFICIAL_SCHOOL_EMAIL
    });
  });

  // Public site content endpoint (school info, principal message, curriculum, pillars, facilities)
  app.get('/api/site-content', (_req: Request, res: Response) => {
    try {
      if (!fs.existsSync(SITE_CONTENT_FILE)) {
        res.json({ siteContent: null });
        return;
      }
      const parsed = JSON.parse(fs.readFileSync(SITE_CONTENT_FILE, 'utf8'));
      res.json({ siteContent: parsed && typeof parsed === 'object' ? parsed : null });
    } catch {
      res.json({ siteContent: null });
    }
  });

  // Admin update full site content endpoint
  app.put('/api/admin/site-content', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    const incoming = req.body?.siteContent;
    if (!incoming || typeof incoming !== 'object') {
      res.status(400).json({ error: 'Invalid site content payload.' });
      return;
    }

    const si = typeof incoming.schoolInfo === 'object' && incoming.schoolInfo ? incoming.schoolInfo : {};
    const hos = typeof incoming.headOfSchool === 'object' && incoming.headOfSchool ? incoming.headOfSchool : {};

    const cleanInfoEmail =
      typeof si.infoEmail === 'string' && isValidEmail(si.infoEmail.trim())
        ? si.infoEmail.trim()
        : OFFICIAL_SCHOOL_EMAIL;

    const sanitizedSiteContent = {
      schoolInfo: {
        name: String(si.name || 'Life Preparatory Academy').slice(0, 120),
        shortName: String(si.shortName || 'LifePrep Academy').slice(0, 80),
        motto: String(si.motto || 'Preparing Pupils for Life').slice(0, 120),
        tagline: String(si.tagline || '').slice(0, 160),
        logoUrl: isSafeMediaRef(si.logoUrl) ? si.logoUrl.trim() : '/logo.png',
        established: String(si.established || '2022').slice(0, 40),
        location: String(si.location || '').slice(0, 120),
        fullAddress: String(si.fullAddress || '').slice(0, 200),
        phone: String(si.phone || '').slice(0, 60),
        secondaryPhone: String(si.secondaryPhone || '').slice(0, 60),
        email: cleanInfoEmail,
        infoEmail: cleanInfoEmail,
        website: String(si.website || '').slice(0, 200),
        workingHours: String(si.workingHours || '').slice(0, 140),
        accreditations: Array.isArray(si.accreditations)
          ? si.accreditations.map((a: unknown) => String(a || '').slice(0, 160)).filter(Boolean).slice(0, 12)
          : [],
        quickStats: Array.isArray(si.quickStats)
          ? si.quickStats.slice(0, 8).map((st: Record<string, unknown>) => ({
              label: String(st?.label || '').slice(0, 80),
              value: String(st?.value || '').slice(0, 80),
              subtext: String(st?.subtext || '').slice(0, 140)
            }))
          : []
      },
      headOfSchool: {
        name: String(hos.name || 'Mr. Raju Moktan').slice(0, 120),
        title: String(hos.title || 'Founder & Principal').slice(0, 120),
        degree: String(hos.degree || '').slice(0, 160),
        image: isSafeMediaRef(hos.image) ? hos.image.trim() : '/principal.png',
        fallbackImage: isSafeMediaRef(hos.fallbackImage) ? hos.fallbackImage.trim() : '/principal.png',
        quote: String(hos.quote || '').slice(0, 600),
        message: String(hos.message || '').slice(0, 8000)
      },
      academicDivisions: Array.isArray(incoming.academicDivisions)
        ? incoming.academicDivisions.slice(0, 10).map((div: Record<string, unknown>) => ({
            id: div?.id === 'pre-primary' || div?.id === 'primary' || div?.id === 'secondary' ? div.id : 'primary',
            title: String(div?.title || '').slice(0, 140),
            grades: String(div?.grades || '').slice(0, 80),
            ageRange: String(div?.ageRange || '').slice(0, 80),
            tagline: String(div?.tagline || '').slice(0, 200),
            description: String(div?.description || '').slice(0, 2000),
            curriculumOverview: String(div?.curriculumOverview || '').slice(0, 2000),
            keyHighlights: Array.isArray(div?.keyHighlights)
              ? div.keyHighlights.map((h: unknown) => String(h || '').slice(0, 200)).filter(Boolean).slice(0, 12)
              : [],
            color: String(div?.color || 'from-blue-600 to-indigo-700').slice(0, 100),
            iconName: String(div?.iconName || 'BookOpen').slice(0, 40),
            image: isSafeMediaRef(div?.image) ? String(div.image).trim() : '/campus-main.jpg'
          }))
        : [],
      educationalPillars: Array.isArray(incoming.educationalPillars)
        ? incoming.educationalPillars.slice(0, 12).map((p: Record<string, unknown>) => ({
            id: String(p?.id || `pillar-${Date.now()}`).slice(0, 80),
            title: String(p?.title || '').slice(0, 140),
            subtitle: String(p?.subtitle || '').slice(0, 160),
            description: String(p?.description || '').slice(0, 2000),
            icon: String(p?.icon || 'BookOpen').slice(0, 40),
            highlights: Array.isArray(p?.highlights)
              ? p.highlights.map((h: unknown) => String(h || '').slice(0, 160)).filter(Boolean).slice(0, 10)
              : []
          }))
        : [],
      campusFacilities: Array.isArray(incoming.campusFacilities)
        ? incoming.campusFacilities.slice(0, 24).map((f: Record<string, unknown>) => ({
            id: String(f?.id || `fac-${Date.now()}`).slice(0, 80),
            name: String(f?.name || '').slice(0, 140),
            category: ['Academics', 'STEM', 'Athletics', 'Arts', 'Outdoors', 'Technology'].includes(String(f?.category))
              ? String(f.category)
              : 'Academics',
            shortDesc: String(f?.shortDesc || '').slice(0, 400),
            fullDesc: String(f?.fullDesc || '').slice(0, 2000),
            features: Array.isArray(f?.features)
              ? f.features.map((item: unknown) => String(item || '').slice(0, 200)).filter(Boolean).slice(0, 12)
              : [],
            image: isSafeMediaRef(f?.image) ? String(f.image).trim() : '/campus-main.jpg'
          }))
        : []
    };

    try {
      fs.writeFileSync(SITE_CONTENT_FILE, JSON.stringify(sanitizedSiteContent, null, 2), 'utf8');
      res.json({ siteContent: sanitizedSiteContent });
    } catch {
      res.status(500).json({ error: 'Failed to save site content.' });
    }
  });

  // Public updates endpoint (popups, news, faculty columns)
  app.get('/api/updates', (_req: Request, res: Response) => {
    try {
      if (!fs.existsSync(UPDATES_DATA_FILE)) {
        res.json({ popups: null, news: null, articles: null });
        return;
      }
      const parsed = JSON.parse(fs.readFileSync(UPDATES_DATA_FILE, 'utf8'));
      res.json({
        popups: Array.isArray(parsed?.popups) ? parsed.popups : null,
        news: Array.isArray(parsed?.news) ? parsed.news : null,
        articles: Array.isArray(parsed?.articles) ? parsed.articles : null
      });
    } catch {
      res.json({ popups: null, news: null, articles: null });
    }
  });

  // Admin save popups / news / columns updates
  app.put('/api/admin/updates', requireAdminAuth, (req: AuthenticatedRequest, res: Response) => {
    try {
      let existing: Record<string, unknown> = {};
      if (fs.existsSync(UPDATES_DATA_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(UPDATES_DATA_FILE, 'utf8'));
        if (parsed && typeof parsed === 'object') existing = parsed;
      }
      const nextData = {
        popups: Array.isArray(req.body?.popups) ? req.body.popups : existing.popups ?? null,
        news: Array.isArray(req.body?.news) ? req.body.news : existing.news ?? null,
        articles: Array.isArray(req.body?.articles) ? req.body.articles : existing.articles ?? null
      };
      fs.writeFileSync(UPDATES_DATA_FILE, JSON.stringify(nextData, null, 2), 'utf8');
      res.json(nextData);
    } catch {
      res.status(500).json({ error: 'Failed to save updates.' });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
