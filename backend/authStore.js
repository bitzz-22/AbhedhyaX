import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'url';
import { Wallet } from 'ethers';

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const storageDir = process.env.AUTH_STORAGE_DIR || path.join(backendDir, 'storage');
fs.mkdirSync(storageDir, { recursive: true });
const dbPath = process.env.AUTH_DB_PATH || path.join(storageDir, 'auth.sqlite');
const db = new DatabaseSync(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    username TEXT PRIMARY KEY,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('ADMIN', 'AUDITOR', 'USER')),
    display_name TEXT NOT NULL,
    email TEXT,
    wallet_address TEXT,
    wallet_ciphertext TEXT,
    identity_status TEXT NOT NULL DEFAULT 'PENDING_DID',
    integrity_hash TEXT,
    did_tx_hash TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    username TEXT NOT NULL REFERENCES users(username),
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL
  );
`);

for (const column of ['email', 'wallet_address', 'wallet_ciphertext', 'integrity_hash', 'did_tx_hash']) {
  try { db.exec(`ALTER TABLE users ADD COLUMN ${column} TEXT`); } catch { /* Existing database already has the column. */ }
}
try { db.exec("ALTER TABLE users ADD COLUMN identity_status TEXT NOT NULL DEFAULT 'PENDING_DID'"); } catch { /* Existing database already has the column. */ }

// Give legacy accounts unique placeholder emails until their real address is
// supplied. These are intentionally non-routable test addresses.
for (const legacyUser of db.prepare("SELECT username FROM users WHERE email IS NULL OR email = ''").all()) {
  db.prepare('UPDATE users SET email=? WHERE username=?').run(`${legacyUser.username}.${crypto.randomBytes(5).toString('hex')}@legacy.abhedyax.invalid`, legacyUser.username);
}

const walletKeyPath = path.join(storageDir, 'wallet.key');
const getWalletEncryptionKey = () => {
  if (process.env.WALLET_ENCRYPTION_KEY) return Buffer.from(process.env.WALLET_ENCRYPTION_KEY, 'hex');
  if (fs.existsSync(walletKeyPath)) return Buffer.from(fs.readFileSync(walletKeyPath, 'utf8').trim(), 'hex');
  const key = crypto.randomBytes(32);
  fs.writeFileSync(walletKeyPath, key.toString('hex'), { flag: 'wx' });
  return key;
};

const encryptPrivateKey = (privateKey) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getWalletEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(privateKey, 'utf8'), cipher.final()]);
  return `${iv.toString('hex')}:${cipher.getAuthTag().toString('hex')}:${encrypted.toString('hex')}`;
};

const decryptPrivateKey = (payload) => {
  const [ivHex, tagHex, encryptedHex] = payload.split(':');
  const decipher = crypto.createDecipheriv('aes-256-gcm', getWalletEncryptionKey(), Buffer.from(ivHex, 'hex'));
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  return Buffer.concat([decipher.update(Buffer.from(encryptedHex, 'hex')), decipher.final()]).toString('utf8');
};

const hashPassword = (password, salt = crypto.randomBytes(16).toString('hex')) => ({
  salt,
  hash: crypto.scryptSync(password, salt, 64).toString('hex'),
});

const safeEqual = (left, right) => {
  const a = Buffer.from(left, 'hex');
  const b = Buffer.from(right, 'hex');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
};

export function upsertUser({ username, password, role, displayName, email }) {
  if (!username || !password || !['ADMIN', 'AUDITOR', 'USER'].includes(role)) {
    throw new Error('username, password, and a valid role are required');
  }
  const credentials = hashPassword(password);
  db.prepare(`INSERT INTO users (username, password_salt, password_hash, role, display_name, email, identity_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(username) DO UPDATE SET password_salt=excluded.password_salt, password_hash=excluded.password_hash,
    role=excluded.role, display_name=excluded.display_name, email=COALESCE(users.email, excluded.email), identity_status='ACTIVE', active=1`).run(
    username.trim().toLowerCase(), credentials.salt, credentials.hash, role, displayName || username, email || `${username.trim().toLowerCase()}+legacy@abhedyax.invalid`, 'ACTIVE', new Date().toISOString(),
  );
}

export function login(username, password) {
  const user = db.prepare('SELECT username, password_salt, password_hash, role, display_name, email, wallet_address, identity_status, integrity_hash, did_tx_hash FROM users WHERE username = ? AND active = 1').get(username.trim().toLowerCase());
  if (!user) return null;
  const attempt = hashPassword(password, user.password_salt).hash;
  if (!safeEqual(attempt, user.password_hash)) return null;
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, username, expires_at, created_at) VALUES (?, ?, ?, ?)').run(tokenHash, user.username, expiresAt, new Date().toISOString());
  return { token: rawToken, username: user.username, role: user.role, displayName: user.display_name, email: user.email, walletAddress: user.wallet_address, identityStatus: user.identity_status, integrityHash: user.integrity_hash, didTxHash: user.did_tx_hash, expiresAt };
}

export function registerUser({ username, password, displayName, email }) {
  const normalizedUsername = username?.trim().toLowerCase();
  if (!normalizedUsername || !password || password.length < 8 || !email) throw new Error('Username, email, and a password of at least 8 characters are required');
  const existing = db.prepare('SELECT username FROM users WHERE username = ?').get(normalizedUsername);
  if (existing) throw new Error('Username is already registered');
  const credentials = hashPassword(password);
  db.prepare(`INSERT INTO users (username, password_salt, password_hash, role, display_name, email, identity_status, created_at)
    VALUES (?, ?, ?, 'USER', ?, ?, 'PENDING_DID', ?)`).run(
    normalizedUsername, credentials.salt, credentials.hash, displayName?.trim() || normalizedUsername, email.trim().toLowerCase(),
    new Date().toISOString(),
  );
  return { username: normalizedUsername, role: 'USER', displayName: displayName?.trim() || normalizedUsername, email: email.trim().toLowerCase(), walletAddress: null, identityStatus: 'PENDING_DID' };
}

export function getSession(rawToken) {
  if (!rawToken) return null;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const session = db.prepare(`SELECT s.username, s.expires_at, u.role, u.display_name, u.email, u.wallet_address, u.identity_status, u.integrity_hash, u.did_tx_hash FROM sessions s JOIN users u ON u.username=s.username WHERE s.token_hash=? AND u.active=1`).get(tokenHash);
  if (!session || new Date(session.expires_at) <= new Date()) return null;
  return { username: session.username, role: session.role, displayName: session.display_name, email: session.email, walletAddress: session.wallet_address, identityStatus: session.identity_status, integrityHash: session.integrity_hash, didTxHash: session.did_tx_hash, expiresAt: session.expires_at };
}

export function listPendingUsers() {
  return db.prepare("SELECT username, display_name, role, wallet_address, identity_status, created_at FROM users WHERE role='USER' AND active=1 AND identity_status='PENDING_DID' ORDER BY created_at ASC").all();
}

export function listUsers() {
  return db.prepare("SELECT username, display_name, role, email, wallet_address, identity_status, integrity_hash, did_tx_hash, created_at FROM users WHERE active=1 ORDER BY created_at ASC").all();
}

export function provisionUserIdentity(username, walletAddress = null) {
  const normalized = username?.trim().toLowerCase();
  const user = db.prepare("SELECT username, role, display_name, email, identity_status FROM users WHERE username=? AND active=1").get(normalized);
  if (!user) throw new Error('Account not found');
  const email = user.email || `${normalized}.${crypto.randomBytes(5).toString('hex')}@legacy.abhedyax.invalid`;
  if (!user.email) db.prepare('UPDATE users SET email=? WHERE username=?').run(email, normalized);
  if (walletAddress && !/^0x[a-fA-F0-9]{40}$/.test(walletAddress)) throw new Error('Invalid wallet address');
  const wallet = walletAddress ? null : Wallet.createRandom();
  const address = walletAddress || wallet.address;
  db.prepare("UPDATE users SET wallet_address=?, wallet_ciphertext=?, identity_status='ACTIVE' WHERE username=?").run(address, wallet ? encryptPrivateKey(wallet.privateKey) : null, normalized);
  return { username: normalized, role: user.role, email, displayName: user.display_name, walletAddress: address, identityStatus: 'ACTIVE', managedWallet: Boolean(wallet) };
}

export function saveIdentityBlockchainData(username, integrityHash, didTxHash) {
  db.prepare('UPDATE users SET integrity_hash=?, did_tx_hash=? WHERE username=? AND active=1').run(integrityHash, didTxHash || null, username.trim().toLowerCase());
}

export function getManagedWallet(username) {
  const user = db.prepare('SELECT username, role, wallet_address, wallet_ciphertext FROM users WHERE username = ? AND active = 1').get(username);
  if (!user || !user.wallet_ciphertext) return null;
  return { username: user.username, role: user.role, address: user.wallet_address, privateKey: decryptPrivateKey(user.wallet_ciphertext) };
}

export function deleteSession(rawToken) {
  if (!rawToken) return;
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function provisionFromEnvironment() {
  if (process.env.AUTH_BOOTSTRAP_USERNAME && process.env.AUTH_BOOTSTRAP_PASSWORD && process.env.AUTH_BOOTSTRAP_ROLE) {
    upsertUser({ username: process.env.AUTH_BOOTSTRAP_USERNAME, password: process.env.AUTH_BOOTSTRAP_PASSWORD, role: process.env.AUTH_BOOTSTRAP_ROLE, displayName: process.env.AUTH_BOOTSTRAP_DISPLAY_NAME });
    console.log(`[Auth] Bootstrapped ${process.env.AUTH_BOOTSTRAP_ROLE} account from environment.`);
  }
}
