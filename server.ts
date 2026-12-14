import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

// Ephemeral signing secret fallback when SESSION_SECRET isn't set
const TOKEN_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

interface ClaimedCredential {
  salt: string;
  hashHex: string;
}

let claimedOwnerCredential: ClaimedCredential | null = null;
const revokedTokens = new Set<string>();

interface ActivityRecord {
  id: string;
  type:
    | 'page_view'
    | 'product_view'
    | 'search'
    | 'category_filter'
    | 'currency_change'
    | 'wishlist_toggle'
    | 'cart_add'
    | 'checkout_complete'
    | 'contact_click';
  summary: string;
  detail: string;
  currency?: string;
  amountLabel?: string;
  timestamp: string;
}

const ALLOWED_ACTIVITY_TYPES = new Set<ActivityRecord['type']>([
  'page_view',
  'product_view',
  'search',
  'category_filter',
  'currency_change',
  'wishlist_toggle',
  'cart_add',
  'checkout_complete',
  'contact_click',
]);

const activityLog: ActivityRecord[] = [];
const MAX_ACTIVITY_RECORDS = 250;

function recordActivity(entry: Omit<ActivityRecord, 'id' | 'timestamp'>): ActivityRecord {
  const record: ActivityRecord = {
    id: `act_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  activityLog.unshift(record);
  if (activityLog.length > MAX_ACTIVITY_RECORDS) {
    activityLog.length = MAX_ACTIVITY_RECORDS;
  }
  return record;
}

function getEnvPasscode(): string {
  return (process.env.OWNER_DASHBOARD_PASSWORD || '').trim();
}

function hashPassword(password: string, saltHex?: string): ClaimedCredential {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hashHex: derived };
}

function safeEqualStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasswordAgainstStored(password: string): boolean {
  const envPass = getEnvPasscode();
  if (envPass.length > 0) {
    const candidateHash = crypto.scryptSync(password, 'worldnest-env-salt', 64);
    const expectedHash = crypto.scryptSync(envPass, 'worldnest-env-salt', 64);
    return crypto.timingSafeEqual(candidateHash, expectedHash);
  }
  if (!claimedOwnerCredential) return false;
  const candidate = hashPassword(password, claimedOwnerCredential.salt);
  return safeEqualStrings(candidate.hashHex, claimedOwnerCredential.hashHex);
}

function issueOwnerToken(): string {
  const payload = {
    role: 'owner',
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12,
    jti: crypto.randomBytes(12).toString('hex'),
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payloadB64)
    .digest('base64url');
  return `${payloadB64}.${sig}`;
}

function verifyOwnerToken(token: string): boolean {
  if (!token || revokedTokens.has(token)) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(payloadB64)
    .digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return false;
  try {
    const decoded = JSON.parse(
      Buffer.from(payloadB64, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    if (decoded.role !== 'owner') return false;
    if (typeof decoded.exp !== 'number' || decoded.exp < Date.now()) return false;
    return true;
  } catch {
    return false;
  }
}

function requireOwnerAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Owner authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  if (!verifyOwnerToken(token)) {
    res.status(401).json({ error: 'Invalid or expired owner session.' });
    return;
  }
  next();
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Check whether owner passcode is configured via env or first-run setup
  app.get('/api/owner/status', (_req, res) => {
    const envPass = getEnvPasscode();
    if (envPass.length > 0) {
      res.json({ configured: true, mode: 'env' });
      return;
    }
    if (claimedOwnerCredential) {
      res.json({ configured: true, mode: 'claimed' });
      return;
    }
    res.json({ configured: false, mode: 'unclaimed' });
  });

  // One-time first-run owner password setup when env secret is unset
  app.post('/api/owner/setup', (req, res) => {
    const envPass = getEnvPasscode();
    if (envPass.length > 0 || claimedOwnerCredential) {
      res.status(409).json({
        error: 'Owner password is already configured. Sign in instead.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    claimedOwnerCredential = hashPassword(password);
    const token = issueOwnerToken();
    res.status(201).json({ token });
  });

  // Owner login route
  app.post('/api/owner/login', (req, res) => {
    const envPass = getEnvPasscode();
    if (envPass.length === 0 && !claimedOwnerCredential) {
      res.status(400).json({
        error: 'Owner password has not been claimed yet.',
      });
      return;
    }

    const password =
      typeof req.body?.password === 'string' ? req.body.password : '';
    if (!password || password.length > 128) {
      res.status(400).json({ error: 'Password is required.' });
      return;
    }

    if (!verifyPasswordAgainstStored(password)) {
      res.status(401).json({ error: 'Incorrect owner password.' });
      return;
    }

    const token = issueOwnerToken();
    res.json({ token });
  });

  app.post('/api/owner/logout', (req, res) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      revokedTokens.add(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // Record sanitized storefront activity for owner telemetry
  app.post('/api/activity', (req, res) => {
    const rawType = req.body?.type;
    if (typeof rawType !== 'string' || !ALLOWED_ACTIVITY_TYPES.has(rawType as ActivityRecord['type'])) {
      res.status(400).json({ error: 'Invalid activity type.' });
      return;
    }

    const summary =
      typeof req.body?.summary === 'string' ? req.body.summary.trim().slice(0, 140) : '';
    const detail =
      typeof req.body?.detail === 'string' ? req.body.detail.trim().slice(0, 240) : '';
    const currency =
      typeof req.body?.currency === 'string' ? req.body.currency.trim().slice(0, 8) : undefined;
    const amountLabel =
      typeof req.body?.amountLabel === 'string'
        ? req.body.amountLabel.trim().slice(0, 32)
        : undefined;

    if (!summary) {
      res.status(400).json({ error: 'Activity summary is required.' });
      return;
    }

    const created = recordActivity({
      type: rawType as ActivityRecord['type'],
      summary,
      detail,
      currency,
      amountLabel,
    });
    res.status(201).json({ id: created.id });
  });

  // Protected Owner Activity Feed
  app.get('/api/owner/activity', requireOwnerAuth, (_req, res) => {
    const counts = {
      totalEvents: activityLog.length,
      productViews: activityLog.filter((a) => a.type === 'product_view').length,
      cartAdds: activityLog.filter((a) => a.type === 'cart_add').length,
      wishlistSaves: activityLog.filter((a) => a.type === 'wishlist_toggle').length,
      checkouts: activityLog.filter((a) => a.type === 'checkout_complete').length,
      contactClicks: activityLog.filter((a) => a.type === 'contact_click').length,
    };

    res.json({
      counts,
      events: activityLog,
    });
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WorldNest Market server running on port ${PORT}`);
  });
}

startServer();
