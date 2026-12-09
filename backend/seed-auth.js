import { upsertUser } from './authStore.js';

const [username, password, role, ...displayNameParts] = process.argv.slice(2);
if (!username || !password || !role) {
  console.error('Usage: node seed-auth.js <username> <password> <ADMIN|AUDITOR|USER> [display name]');
  process.exit(1);
}
upsertUser({ username, password, role: role.toUpperCase(), displayName: displayNameParts.join(' ') || username });
console.log(`Created or updated ${role.toUpperCase()} account: ${username}`);
