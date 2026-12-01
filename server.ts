import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const DEFAULT_PRIMARY_ADMIN_EMAIL = 'rajumoktan@gmail.com';
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000;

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
  return envEmail || DEFAULT_PRIMARY_ADMIN_EMAIL;
}

let claimedAdmin: ClaimedAdmin | null = null;
let staffEmails: string[] = [getPrimaryAdminEmail()];

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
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
  if (!staffEmails.includes(primary)) {
    staffEmails = [primary, ...staffEmails.filter((e) => e !== primary)];
  }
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
  if (!staffEmails.includes(cleanEmail)) {
    res.status(403).json({ error: 'Access has been revoked.' });
    return;
  }

  req.admin = verified;
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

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

    if (cleanEmail !== primaryEmail) {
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
