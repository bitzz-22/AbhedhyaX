import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../hooks/useWeb3';
import { getStoredSession } from '../mockAuth';
import {
  Users,
  UserPlus,
  CheckCircle,
  AlertCircle,
  Shield,
  Copy,
  Check,
  Search,
  ExternalLink,
  Lock,
  RefreshCw,
  FileText,
} from 'lucide-react';
import { contractService } from '../services/contractService';
import { api } from '../services/api';
import { Identity, Role } from '../types';
import { ethers } from 'ethers';

export const IdentityPage: React.FC<{ dashboardRole?: Role }> = ({ dashboardRole }) => {
  const { account, role, identity: currentIdentity, signer, provider, isConnected, refreshState } = useWeb3();
  const effectiveRole = dashboardRole || role;
  const [databaseIdentity, setDatabaseIdentity] = useState<Identity | null>(null);
  const displayedIdentity = databaseIdentity || currentIdentity;

  const [identities, setIdentities] = useState<Identity[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'SUSPENDED'>('ALL');

  // Form State
  const [formAddress, setFormAddress] = useState('');
  const [formName, setFormName] = useState('');
  const [formDept, setFormDept] = useState('Avionics & Radar Systems - AbhedyaX');
  const [formRole, setFormRole] = useState<Role>('USER');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [txSuccessMsg, setTxSuccessMsg] = useState<string | null>(null);
  const [txErrorMsg, setTxErrorMsg] = useState<string | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Selected identity for DID Document modal
  const [selectedIdentity, setSelectedIdentity] = useState<Identity | null>(null);
  const [accountUsers, setAccountUsers] = useState<any[]>([]);
  const [accountSearch, setAccountSearch] = useState('');
  const [accountStatus, setAccountStatus] = useState<'ALL' | 'PENDING_DID' | 'ACTIVE'>('ALL');
  const [showPendingAccounts, setShowPendingAccounts] = useState(false);
  const [provisioningUser, setProvisioningUser] = useState<string | null>(null);
  const [emailToast, setEmailToast] = useState<string | null>(null);

  const loadPendingUsers = async () => {
    const token = window.localStorage.getItem('abhedyax.sessionToken');
    if (effectiveRole !== 'ADMIN' || !token) return;
    try { const all = await api.getUsers(token); setAccountUsers(all.users || []); } catch (err) { console.warn('Failed to load account users:', err); }
  };

  const provisionPendingUser = async (username: string) => {
    const token = window.localStorage.getItem('abhedyax.sessionToken');
    if (!token) return;
    try { setProvisioningUser(username); const result = await api.provisionUser(token, username); await loadPendingUsers(); const account = result.account || {}; const email = result.email || account.email || accountUsers.find((user) => user.username === username)?.email || 'the user'; setEmailToast(`Email sent to ${email}`); window.setTimeout(() => setEmailToast(null), 5000); } catch (err: any) { alert(err.message || 'Identity provisioning failed'); } finally { setProvisioningUser(null); }
  };

  const loadIdentities = async () => {
    try {
      setIsLoading(true);
      let accounts: any[] = [];
      const token = window.localStorage.getItem('abhedyax.sessionToken');
      // The authenticated SQLite session is authoritative for a user's own
      // identity. Never use the currently connected MetaMask account here.
      if (token) {
        try {
          const session = await api.getCurrentSession(token);
          const wallet = session.walletAddress || '';
          const dbIdentity = {
            did: wallet ? `did:abhedyax:${wallet.toLowerCase()}` : 'DID pending administrator provisioning',
            wallet: wallet || `account:${session.username}`,
            fullName: session.displayName || session.username,
            department: 'AbhedyaX Security Systems',
            offchainHash: session.integrityHash || 'Integrity hash pending on-chain registration',
            role: session.role,
            isVerified: session.identityStatus === 'ACTIVE',
            isActive: session.identityStatus === 'ACTIVE',
            registeredAt: Date.now(),
            updatedAt: Date.now(),
            accountUsername: session.username,
            identityStatus: session.identityStatus,
          } as Identity;
          setDatabaseIdentity(dbIdentity);
          if (effectiveRole === 'USER') {
            setIdentities([dbIdentity]);
            return;
          }
        } catch (err) { console.warn('Failed to load authenticated SQLite identity:', err); }
      }
      if (effectiveRole === 'ADMIN' && token) {
        try { accounts = (await api.getUsers(token)).users || []; setAccountUsers(accounts); } catch (err) { console.warn('Failed to load account users:', err); }
      }
      const data = provider ? await contractService.getAllIdentities(provider) : [];
      const onChainWallets = new Set(data.map((item) => item.wallet.toLowerCase()));
      const accountRows = accounts.filter((user) => !user.wallet_address || !onChainWallets.has(user.wallet_address.toLowerCase())).map((user) => ({
        did: user.identity_status === 'ACTIVE' && user.wallet_address ? `did:abhedyax:${user.wallet_address.toLowerCase()}` : 'DID pending administrator provisioning',
        wallet: user.wallet_address || `account:${user.username}`,
        fullName: user.display_name,
        department: 'Pending identity provisioning',
        offchainHash: user.integrity_hash || 'Integrity hash pending on-chain registration',
        role: user.role,
        isVerified: false,
        isActive: true,
        registeredAt: new Date(user.created_at).getTime(),
        updatedAt: new Date(user.created_at).getTime(),
        identityStatus: user.identity_status,
        accountUsername: user.username,
      } as any));
      const combined = [...data, ...accountRows];
      // The user workspace is scoped to the signed-in person's own identity.
      const sessionWallet = getStoredSession()?.walletAddress || '';
      // A user session is authoritative. Never fall back to the currently
      // connected wallet, which may belong to the administrator account.
      const ownWallet = (effectiveRole === 'USER'
        ? sessionWallet
        : account || currentIdentity?.wallet || sessionWallet).toLowerCase();
      setIdentities(effectiveRole === 'USER'
        ? (ownWallet ? combined.filter((item) => item.wallet.toLowerCase() === ownWallet) : [])
        : effectiveRole === 'ADMIN' ? combined : []);
    } catch (err: any) {
      console.warn('Error loading identities:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadIdentities();
    loadPendingUsers();
  }, [provider, effectiveRole, account, currentIdentity?.wallet]);

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const handleRegisterIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!signer) {
      setTxErrorMsg('Please connect an authorized Admin wallet.');
      return;
    }

    if (!ethers.isAddress(formAddress)) {
      setTxErrorMsg('Invalid Ethereum wallet address format.');
      return;
    }

    if (!formName.trim()) {
      setTxErrorMsg('Full Name / Designation is required.');
      return;
    }

    try {
      setIsSubmitting(true);
      setTxErrorMsg(null);
      setTxSuccessMsg(null);

      // Generate offchain cryptographic dossier hash
      const dossierPayload = JSON.stringify({
        wallet: formAddress.toLowerCase(),
        name: formName,
        department: formDept,
        registeredAt: new Date().toISOString(),
      });
      const offchainHash = ethers.keccak256(ethers.toUtf8Bytes(dossierPayload));

      const { txHash } = await contractService.registerIdentity(
        formAddress,
        formName,
        formDept,
        offchainHash,
        formRole,
        signer
      );

      // Log event to backend audit ledger
      await api.logAudit({
        category: 'IDENTITY',
        action: 'IDENTITY_REGISTERED',
        operator: account || '',
        subject: formAddress,
        resourceId: `did:abhedyax:${formAddress.toLowerCase()}`,
        details: `Personnel ${formName} registered under ${formDept} with initial role ${formRole}`,
        txHash,
        success: true,
      });

      setTxSuccessMsg(`Identity successfully registered on-chain! Tx: ${txHash.substring(0, 10)}...`);
      setFormAddress('');
      setFormName('');

      await loadIdentities();
      await refreshState();
    } catch (err: any) {
      console.error('Registration failed:', err);
      if (err.message && err.message.includes('Identity already registered')) {
        setTxErrorMsg('This wallet address already has a registered identity in the DID Registry.');
      } else if (err.code === 4001 || (err.message && err.message.includes('rejected'))) {
        setTxErrorMsg('Transaction rejected in MetaMask.');
      } else {
        setTxErrorMsg(err.reason || err.message || 'Identity registration transaction failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleStatus = async (userAddress: string, currentStatus: boolean) => {
    if (!signer || effectiveRole !== 'ADMIN') {
      alert('Only ADMIN can suspend or reactivate identities.');
      return;
    }

    try {
      setIsSubmitting(true);
      const newStatus = !currentStatus;
      const { txHash } = await contractService.setIdentityActiveStatus(userAddress, newStatus, signer);

      await api.logAudit({
        category: 'IDENTITY',
        action: newStatus ? 'IDENTITY_REACTIVATED' : 'IDENTITY_SUSPENDED',
        operator: account || '',
        subject: userAddress,
        resourceId: `did:abhedyax:${userAddress.toLowerCase()}`,
        details: `Identity active status changed to ${newStatus}`,
        txHash,
        success: true,
      });

      await loadIdentities();
    } catch (err: any) {
      alert(err.reason || err.message || 'Failed to update identity status');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAttestIdentity = async (userAddress: string) => {
    if (!signer || (effectiveRole !== 'AUDITOR' && effectiveRole !== 'ADMIN')) {
      alert('Only AUDITOR or ADMIN can attest cryptographic identity credentials.');
      return;
    }

    try {
      setIsSubmitting(true);
      const { txHash } = await contractService.attestIdentity(
        userAddress,
        'Audited and verified against AbhedyaX Personnel Credential Standards',
        signer
      );

      await api.logAudit({
        category: 'IDENTITY',
        action: 'IDENTITY_ATTESTED',
        operator: account || '',
        subject: userAddress,
        resourceId: `did:abhedyax:${userAddress.toLowerCase()}`,
        details: 'Auditor attestation confirmed on-chain',
        txHash,
        success: true,
      });

      await loadIdentities();
      alert('Identity attestation verified successfully on-chain!');
    } catch (err: any) {
      alert(err.reason || err.message || 'Attestation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredIdentities = identities.filter((item) => {
    const matchesSearch =
      item.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.wallet.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.did.toLowerCase().includes(searchQuery.toLowerCase());

    if (statusFilter === 'ACTIVE') return matchesSearch && item.isActive;
    if (statusFilter === 'SUSPENDED') return matchesSearch && !item.isActive;
    return matchesSearch;
  });

  return (
    <div className="space-y-8 py-4">
      {emailToast && <div className="fixed right-6 top-6 z-[60] rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800 shadow-xl">{emailToast}</div>}
      
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900">Decentralized Identity (DID) Registry</h2>
            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-sky-50 text-blue-800 border border-sky-200">
              did:abhedyax
            </span>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Verifiable digital identities for AbhedyaX Security Systems personnel. Off-chain cryptographic hashes guarantee privacy while preserving on-chain integrity.
          </p>
        </div>

        {effectiveRole === 'ADMIN' && <div className="flex justify-end"><button onClick={() => setShowPendingAccounts(true)} className="abhedya-btn-secondary text-xs">Pending accounts ({accountUsers.filter((user) => user.identity_status !== 'ACTIVE').length})</button></div>}
        {showPendingAccounts && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-6"><div className="max-h-[80vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><h3 className="text-lg font-bold text-slate-900">Account and identity provisioning</h3><p className="mt-1 text-xs text-slate-500">Pending accounts remain blocked until an administrator creates their DID.</p></div><button onClick={() => setShowPendingAccounts(false)} className="text-2xl text-slate-400">×</button></div><div className="mb-4 grid gap-3 md:grid-cols-[1fr_180px]"><input value={accountSearch} onChange={(e) => setAccountSearch(e.target.value)} placeholder="Search name or username" className="abhedya-input" /><select value={accountStatus} onChange={(e) => setAccountStatus(e.target.value as typeof accountStatus)} className="abhedya-input"><option value="ALL">All pending</option><option value="PENDING_DID">Pending review</option></select></div><div className="space-y-3">{accountUsers.filter((user) => { const query = accountSearch.toLowerCase(); return user.identity_status !== 'ACTIVE' && (!query || user.username.toLowerCase().includes(query) || user.display_name.toLowerCase().includes(query)) && (accountStatus === 'ALL' || user.identity_status === accountStatus); }).map((user) => <div key={user.username} className="flex items-center justify-between rounded-xl border border-slate-200 p-4"><div><p className="text-sm font-bold text-slate-900">{user.display_name} <span className="font-normal text-slate-400">@{user.username}</span></p><p className="mt-1 text-xs text-slate-500">{user.role} · Pending review · {user.email}</p></div><button onClick={async () => { await provisionPendingUser(user.username); }} disabled={provisioningUser === user.username} className="abhedya-btn-primary text-xs">{provisioningUser === user.username ? 'Provisioning…' : 'Create DID'}</button></div>)}</div><div className="mt-6 flex justify-end"><button onClick={() => setShowPendingAccounts(false)} className="abhedya-btn-secondary text-xs">Close</button></div></div></div>}
        {/*{role !== 'USER' && <button
          onClick={loadIdentities}
          disabled={isLoading}
          className="abhedya-btn-secondary text-xs flex items-center space-x-1.5 self-start"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          {/*<span>Refresh Directory</span>}
        </button>}*/}
      </div>

      {/* User's Own Identity Card (if registered) */}
      {displayedIdentity && (
        <div className="abhedya-card p-5 border-blue-200 bg-blue-50/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start space-x-3">
              <div className="w-10 h-10 rounded-full bg-blue-900 flex items-center justify-center text-white font-bold text-sm">
                {displayedIdentity.fullName.charAt(0)}
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold text-slate-900 text-sm">{displayedIdentity.fullName}</span>
                  <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-100 text-blue-800 rounded">
                    {displayedIdentity.role}
                  </span>
                  {displayedIdentity.isVerified && (
                    <span className="flex items-center space-x-1 text-[10px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      <CheckCircle className="w-3 h-3 text-emerald-600" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600 mt-0.5">{displayedIdentity.department}</p>
                <div className="flex items-center space-x-2 mt-1 text-xs font-mono text-slate-500">
                  <span className="truncate max-w-[280px]">{displayedIdentity.did}</span>
                  <button
                    onClick={() => copyToClipboard(displayedIdentity.did)}
                    className="hover:text-slate-800"
                    title="Copy DID"
                  >
                    {copiedText === displayedIdentity.did ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            <button
              onClick={() => setSelectedIdentity(displayedIdentity)}
              className="abhedya-btn-secondary text-xs flex items-center space-x-1.5 self-start sm:self-center"
            >
              <FileText className="w-3.5 h-3.5 text-blue-700" />
              <span>Inspect W3C DID Document</span>
            </button>
          </div>
        </div>
      )}

      {/* Admin Registration Form */}
      {effectiveRole === 'ADMIN' ? (
        <div className="abhedya-card p-6 border-slate-200">
          <div className="flex items-center space-x-2 mb-4">
            <UserPlus className="w-4 h-4 text-blue-700" />
            <h3 className="text-sm font-bold text-slate-900">Provision New Personnel Identity</h3>
            <span className="text-[10px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded border border-red-200">
              Admin Clearance
            </span>
          </div>

          {txSuccessMsg && (
            <div className="mb-4 p-3 rounded-md bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center space-x-2">
              <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
              <span>{txSuccessMsg}</span>
            </div>
          )}

          {txErrorMsg && (
            <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-200 text-xs text-red-800 flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
              <span>{txErrorMsg}</span>
            </div>
          )}

          <form onSubmit={handleRegisterIdentity} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Wallet Address (EVM / Polygon) *
              </label>
              <input
                type="text"
                placeholder="0x..."
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                required
                className="abhedya-input font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Cryptographically binds this wallet to the generated DID.
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Full Name / Designation *
              </label>
              <input
                type="text"
                placeholder="e.g. Cdr. Sunita Verma"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
                className="abhedya-input"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Department / Division *
              </label>
              <select
                value={formDept}
                onChange={(e) => setFormDept(e.target.value)}
                className="abhedya-input"
              >
                <option value="Avionics & Radar Systems - AbhedyaX">Avionics & Radar Systems - AbhedyaX</option>
                <option value="Strategic Electronic Defense - AbhedyaX HQ">Strategic Electronic Defense - AbhedyaX HQ</option>
                <option value="Naval Operations & Tactical Warfare - AbhedyaX">Naval Operations & Tactical Warfare - AbhedyaX</option>
                <option value="Quality Assurance & Cryptographic Audit - AbhedyaX">Quality Assurance & Cryptographic Audit - AbhedyaX</option>
                <option value="Unmanned Systems & Drone Defense - AbhedyaX">Unmanned Systems & Drone Defense - AbhedyaX</option>
                <option value="Cyber Security & Communication Networks - AbhedyaX">Cyber Security & Communication Networks - AbhedyaX</option>
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Assigned RBAC Role *
              </label>
              <select
                value={formRole}
                onChange={(e) => setFormRole(e.target.value as Role)}
                className="abhedya-input"
              >
                <option value="USER">USER (Standard Verified Personnel)</option>
                <option value="ADMIN">ADMIN (Asset & Custody Custodian)</option>
                <option value="AUDITOR">AUDITOR (Independent Inspector)</option>
              </select>
            </div>

            <div className="md:col-span-2 pt-2 flex justify-end">
              <button
                type="submit"
                disabled={isSubmitting}
                className="abhedya-btn-primary flex items-center space-x-2"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Confirming On-Chain...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Register Identity On Blockchain</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="hidden p-3.5 bg-slate-50 border border-slate-200 rounded-md text-xs text-slate-600 items-center justify-between">
          {/*<div className="flex items-center space-x-2">
            <Shield className="w-4 h-4 text-slate-500" />
            <span>
              Identity registration is restricted to the <strong>ADMIN</strong> role. Connect an Admin wallet to register new personnel.
            </span>
          </div>*/}
          {/*<span className="font-semibold text-slate-500 uppercase text-[10px]">Read-Only Mode</span>*/}
        </div>
      )}

      {/* Directory of Registered Identities */}
      {effectiveRole !== 'USER' && <div className="abhedya-card border-slate-200 overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Search by Name, Wallet, DID, or Department..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-blue-800"
            />
          </div>

          <div className="flex items-center space-x-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="text-xs bg-white border border-slate-200 rounded-md px-2.5 py-1.5 text-slate-700"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="SUSPENDED">Suspended Only</option>
            </select>
          </div>
        </div>

        {/* Identities Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold">
              <tr>
                <th className="py-3 px-4">Personnel & DID</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Integrity Hash</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredIdentities.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                    {isLoading ? 'Loading on-chain DID directory...' : 'No registered identities found matching query.'}
                  </td>
                </tr>
              ) : (
                filteredIdentities.map((item) => (
                  <tr key={item.wallet} className="hover:bg-slate-50/50 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{item.fullName}</div>
                      <div className="flex items-center space-x-1.5 text-[11px] font-mono text-slate-500 mt-0.5">
                        <span className="truncate max-w-[150px]">{item.did}</span>
                        <button
                          onClick={() => copyToClipboard(item.wallet)}
                          title="Copy Wallet"
                          className="hover:text-slate-800"
                        >
                          {copiedText === item.wallet ? (
                            <Check className="w-3 h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                        </button>
                      </div>
                    </td>

                    <td className="py-3 px-4 text-slate-600 max-w-[200px] truncate">
                      {item.department}
                    </td>

                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {item.role}
                      </span>
                    </td>

                    <td className="py-3 px-4 font-mono text-[10px] text-slate-400 truncate max-w-[120px]">
                      {item.offchainHash.substring(0, 14)}...
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center space-x-1">
                        {(item as any).identityStatus === 'PENDING_DID' ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">Pending review</span>
                        ) : item.isActive ? (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Active
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-red-50 text-red-700 border border-red-200">
                            Suspended
                          </span>
                        )}
                        {item.isVerified && (
                          <span title="Verified by Auditor">
                            <CheckCircle className="w-3.5 h-3.5 text-sky-600 inline ml-1" />
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="py-3 px-4 text-right space-x-2">
                      {(item as any).identityStatus === 'PENDING_DID' && (item as any).accountUsername ? <button onClick={() => provisionPendingUser((item as any).accountUsername)} disabled={provisioningUser === (item as any).accountUsername} className="text-blue-700 hover:text-blue-900 font-medium">{provisioningUser === (item as any).accountUsername ? 'Provisioning…' : 'Create DID'}</button> : <button
                        onClick={() => setSelectedIdentity(item)}
                        className="text-blue-700 hover:text-blue-900 font-medium"
                      >
                        DID Doc
                      </button>}

                      {effectiveRole === 'ADMIN' && (
                        <button
                          onClick={() => handleToggleStatus(item.wallet, item.isActive)}
                          disabled={isSubmitting}
                          className={`font-medium ${item.isActive ? 'text-red-600 hover:text-red-800' : 'text-emerald-600 hover:text-emerald-800'}`}
                        >
                          {item.isActive ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>}

      {/* DID Document Inspection Modal */}
      {selectedIdentity && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="abhedya-card w-full max-w-2xl bg-white p-6 shadow-modal max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center space-x-2">
                <FileText className="w-5 h-5 text-blue-700" />
                <h3 className="text-base font-bold text-slate-900">
                  W3C Decentralized Identifier (DID) Document
                </h3>
              </div>
              <button
                onClick={() => setSelectedIdentity(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <p className="text-slate-600">
                Cryptographic DID document for <strong>{selectedIdentity.fullName}</strong> conforming to W3C Decentralized Identifier v1.0 specifications:
              </p>

              <pre className="p-4 bg-slate-900 text-sky-300 rounded-md font-mono text-[11px] overflow-x-auto leading-relaxed">
{JSON.stringify(
  {
    "@context": [
      "https://www.w3.org/ns/did/v1",
      "https://abhedyax.bel.in/security/v1"
    ],
    "id": selectedIdentity.did,
    "controller": selectedIdentity.wallet,
    "verificationMethod": [
      {
        "id": `${selectedIdentity.did}#key-1`,
        "type": "EcdsaSecp256k1RecoveryMethod2020",
        "controller": selectedIdentity.did,
        "blockchainAccountId": `eip155:80002:${selectedIdentity.wallet}`
      }
    ],
    "authentication": [
      `${selectedIdentity.did}#key-1`
    ],
    "service": [
      {
        "id": `${selectedIdentity.did}#registry`,
        "type": "AbhedyaXIdentityService",
        "serviceEndpoint": "https://abhedyax.bel.in/api"
      }
    ],
    "abhedyaxClaims": {
      "fullName": selectedIdentity.fullName,
      "department": selectedIdentity.department,
      "assignedRole": selectedIdentity.role,
      "offchainDossierHash": selectedIdentity.offchainHash,
      "isVerified": selectedIdentity.isVerified,
      "isActive": selectedIdentity.isActive,
      "registeredTimestamp": selectedIdentity.registeredAt,
    }
  },
  null,
  2
)}
              </pre>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setSelectedIdentity(null)}
                  className="abhedya-btn-primary text-xs"
                >
                  Close Document
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
