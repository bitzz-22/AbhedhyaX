import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getManagedWallet } from './authStore.js';

const backendDir = path.dirname(fileURLToPath(import.meta.url));
const deploymentPath = path.join(backendDir, '..', 'src', 'contracts', 'deployed-contracts.json');
const deployment = JSON.parse(fs.readFileSync(deploymentPath, 'utf8'));
const provider = new ethers.JsonRpcProvider(process.env.LOCAL_RPC_URL || 'http://127.0.0.1:8545');
const auditAbi = ['function recordEvent(string category,string action,address subject,string resourceId,string details,bool success) returns (uint256)'];

export async function relayUserAudit(username, { action, resourceId, details }) {
  const managedWallet = getManagedWallet(username);
  if (!managedWallet || managedWallet.role !== 'USER') throw new Error('Only registered USER accounts can use the user relayer');
  const wallet = new ethers.Wallet(managedWallet.privateKey, provider);
  const contract = new ethers.Contract(deployment.contracts.AbhedyaXAuditLogger, auditAbi, wallet);
  const tx = await contract.recordEvent('USER_ACTION', action, managedWallet.address, resourceId, details, true);
  const receipt = await tx.wait();
  return { txHash: receipt.hash, walletAddress: managedWallet.address };
}
