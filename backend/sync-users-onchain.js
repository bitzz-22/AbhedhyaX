import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { ethers } from 'ethers';
import { listUsers, provisionUserIdentity, saveIdentityBlockchainData } from './authStore.js';

dotenv.config();

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const deployment = JSON.parse(fs.readFileSync(path.join(backendDir, '..', 'src', 'contracts', 'deployed-contracts.json'), 'utf8'));
const adminKey = process.env.IDENTITY_ADMIN_PRIVATE_KEY || process.env.PRIVATE_KEY;
if (!adminKey) throw new Error('Set IDENTITY_ADMIN_PRIVATE_KEY or PRIVATE_KEY before running this command.');

const provider = new ethers.JsonRpcProvider(process.env.LOCAL_RPC_URL || process.env.AMOY_RPC_URL || 'http://127.0.0.1:8545');
const admin = new ethers.Wallet(adminKey, provider);
const registry = new ethers.Contract(deployment.contracts.IdentityRegistry, [
  'function getIdentity(address) view returns (tuple(string did,string fullName,string department,string offchainHash,bytes32 role,bool isVerified,bool isActive,uint256 registeredAt,uint256 updatedAt))',
  'function registerIdentity(address,string,string,string,bytes32)',
  'function setIdentityRole(address,bytes32)',
], admin);

const roleHash = (role) => role === 'UNASSIGNED' ? ethers.ZeroHash : ethers.keccak256(ethers.toUtf8Bytes(`${role}_ROLE`));

for (const listedUser of listUsers()) {
  let user = listedUser;
  if (!user.wallet_address) {
    const provisioned = provisionUserIdentity(user.username);
    user = { ...user, wallet_address: provisioned.walletAddress, email: provisioned.email, display_name: provisioned.displayName };
  }
  const wallet = user.wallet_address;
  if (!ethers.isAddress(wallet)) { console.log(`SKIP ${user.username}: invalid wallet ${wallet}`); continue; }
  const integrityHash = user.integrity_hash || crypto.createHash('sha256').update(JSON.stringify({ username: user.username, email: user.email, displayName: user.display_name, walletAddress: wallet, role: user.role })).digest('hex');
  let identity;
  try { identity = await registry.getIdentity(wallet); } catch { identity = null; }
  if (!identity || !identity.did) {
    const tx = await registry.registerIdentity(wallet, user.display_name, 'General organization', integrityHash, roleHash(user.role));
    const receipt = await tx.wait();
    saveIdentityBlockchainData(user.username, integrityHash, receipt.hash);
    console.log(`REGISTERED ${user.username} ${wallet} ${receipt.hash}`);
  } else {
    const tx = await registry.setIdentityRole(wallet, roleHash(user.role));
    const receipt = await tx.wait();
    saveIdentityBlockchainData(user.username, identity.offchainHash || integrityHash, receipt.hash);
    console.log(`SYNCED ${user.username} ${wallet} ${receipt.hash}`);
  }
}
