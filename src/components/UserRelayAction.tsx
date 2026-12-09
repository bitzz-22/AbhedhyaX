import React, { useState } from 'react';
import { CheckCircle2, Loader2, Radio } from 'lucide-react';
import { SESSION_STORAGE_KEY } from '../mockAuth';
import { api } from '../services/api';

export const UserRelayAction: React.FC = () => {
  const [status, setStatus] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const recordActivity = async () => {
    const token = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!token) { setStatus('Your session has expired. Please sign in again.'); return; }
    setIsSubmitting(true); setStatus('');
    try {
      const result = await api.relayUserAudit(token, { action: 'USER_SESSION_ACKNOWLEDGED', resourceId: 'USER_WORKSPACE', details: 'User acknowledged an authenticated workspace session through the backend relayer.' });
      setStatus(`Recorded on-chain: ${result.txHash.slice(0, 12)}…`);
    } catch (error: any) { setStatus(error.message || 'Could not record activity.'); } finally { setIsSubmitting(false); }
  };
  return <div className="mt-6 rounded-2xl border border-blue-100 bg-blue-50/60 p-5"><div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between"><div className="flex items-start gap-3"><Radio className="mt-0.5 h-5 w-5 text-[#1f5f8b]" /><div><h3 className="font-bold text-[#102a43]">Backend-relayed activity</h3><p className="mt-1 text-sm text-slate-600">Record a signed workspace acknowledgement without connecting MetaMask.</p></div></div><button onClick={recordActivity} disabled={isSubmitting} className="abhedya-btn-primary whitespace-nowrap">{isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Recording…</> : 'Record activity'}</button></div>{status && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-[#1f5f8b]"><CheckCircle2 className="h-4 w-4" />{status}</p>}</div>;
};
