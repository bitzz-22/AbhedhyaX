import React, { useEffect, useState } from 'react';
import { Web3Provider } from './hooks/useWeb3';
import { GuestPage } from './pages/GuestPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { RoleDashboardPage, dashboardForPath } from './pages/RoleDashboardPage';
import { IdentityPage } from './pages/IdentityPage';
import { RoleManagementPage } from './pages/RoleManagementPage';
import { AssetManagementPage } from './pages/AssetManagementPage';
import { VerificationPage } from './pages/VerificationPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { Role } from './types';
import { getStoredRole, getStoredSession, rolePath } from './mockAuth';

const navigate = (path: string) => { window.history.pushState({}, '', path); window.dispatchEvent(new PopStateEvent('popstate')); };
const PendingAccess: React.FC<{ onNavigate: (path: string) => void }> = ({ onNavigate }) => <div className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-6"><div className="max-w-lg rounded-3xl bg-white p-8 text-center shadow-xl"><h1 className="text-2xl font-black text-[#102a43]">Pending review</h1><p className="mt-3 text-sm leading-6 text-slate-500">Your account is waiting for identity provisioning. Contact your administrator before trying to access workspace features.</p><button onClick={() => { window.localStorage.clear(); onNavigate('/'); }} className="abhedya-btn-primary mt-6">Sign out</button></div></div>;
const ProtectedAction: React.FC<{ role: Role; children: React.ReactNode; onNavigate: (path: string) => void }> = ({ role, children, onNavigate }) => { if (role === 'USER' && getStoredSession()?.identityStatus !== 'ACTIVE') return <PendingAccess onNavigate={onNavigate} />; return <div className="min-h-screen bg-[#f4f7fb]"><header className="border-b border-slate-200 bg-white"><div className="abhedya-accent-rule" /><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4"><button onClick={() => onNavigate(rolePath(role))} className="font-bold text-[#102a43]">← Back to dashboard</button><span className="text-xs font-bold uppercase tracking-widest text-[#1f5f8b]">{role} workspace</span></div></header><main className="mx-auto max-w-7xl px-6 py-8">{children}</main></div>; };
const ActionPage: React.FC<{ path: string; role: Role; onNavigate: (path: string) => void }> = ({ path, role, onNavigate }) => { if (role === 'USER' && getStoredSession()?.identityStatus !== 'ACTIVE') return <PendingAccess onNavigate={onNavigate} />; const page = path.split('/').pop(); const allowed: Record<Role, string[]> = { ADMIN: ['identity', 'roles', 'assets', 'verify', 'audit'], AUDITOR: ['verify', 'audit'], USER: ['identity', 'assets'], UNASSIGNED: [] }; if (!allowed[role]?.includes(page || '')) return null; return <ProtectedAction role={role} onNavigate={onNavigate}>{page === 'identity' && <IdentityPage dashboardRole={role} />}{page === 'roles' && <RoleManagementPage />}{page === 'assets' && <AssetManagementPage dashboardRole={role} onNavigate={() => onNavigate(rolePath(role))} />}{page === 'verify' && <VerificationPage />}{page === 'audit' && <AuditLogsPage />}</ProtectedAction>; };
export const App: React.FC = () => {
  const [path, setPath] = useState(() => window.location.pathname || '/');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const handler = () => setPath(window.location.pathname || '/');
    window.addEventListener('popstate', handler);
    setMounted(true);
    return () => window.removeEventListener('popstate', handler);
  }, []);

  if (!mounted) return null;

  const go = (next: string) => navigate(next);
  const normalizedPath = path.length > 1 ? path.replace(/\/+$/, '') : path;
  const routeRole = dashboardForPath(normalizedPath);
  const storedRole = getStoredRole();
  const activeRole = routeRole && storedRole === routeRole ? routeRole : null;
  const pending = storedRole === 'USER' && getStoredSession()?.identityStatus !== 'ACTIVE';
  const publicPath = ['/', '/login', '/register'].includes(normalizedPath);

  return <Web3Provider>
    {normalizedPath === '/' && <GuestPage onLogin={() => go('/login')} />}
    {normalizedPath === '/login' && <LoginPage onNavigate={go} />}
    {normalizedPath === '/register' && <RegisterPage onNavigate={go} />}
    {pending && !publicPath && <PendingAccess onNavigate={go} />}
    {!pending && activeRole && normalizedPath === `/${activeRole.toLowerCase()}` && <RoleDashboardPage role={activeRole as 'ADMIN' | 'AUDITOR' | 'USER'} onNavigate={go} />}
    {!pending && activeRole && normalizedPath !== `/${activeRole.toLowerCase()}` && <ActionPage path={normalizedPath} role={activeRole} onNavigate={go} />}
    {!pending && !activeRole && !publicPath && null}
  </Web3Provider>;
};
export default App;
