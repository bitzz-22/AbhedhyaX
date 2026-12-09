import React from 'react';
import { ArrowRight, Fingerprint, LockKeyhole, Network, ShieldCheck, Users } from 'lucide-react';

interface GuestPageProps { onLogin: () => void; }

export const GuestPage: React.FC<GuestPageProps> = ({ onLogin }) => {
  return <div className="min-h-screen bg-[#f4f7fb] text-slate-800">
    <header className="border-b border-slate-200 bg-white">
      <div className="abhedya-accent-rule" />
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">
        <div><p className="text-xs font-bold uppercase tracking-[0.3em] text-[#d97706]">Secure Operations Platform</p><h1 className="mt-1 text-2xl font-black tracking-tight text-[#102a43]">AbhedyaX</h1></div>
        <button onClick={onLogin} className="abhedya-btn-primary"><span>Sign in</span><ArrowRight className="ml-2 h-4 w-4" /></button>
      </div>
    </header>
    <main className="mx-auto max-w-7xl px-6 py-14">
      <section className="grid items-center gap-12 lg:grid-cols-[1.05fr_.95fr]">
        <div><p className="mb-4 inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#1f5f8b]"><ShieldCheck className="h-4 w-4" /> Trusted digital governance</p><h2 className="max-w-3xl text-4xl font-black leading-tight text-[#102a43] md:text-6xl">Protect every identity, permission, and mission asset.</h2><p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">AbhedyaX provides a unified security layer for decentralized identity, role-based access control, asset custody, and transparent auditability.</p><button onClick={onLogin} className="abhedya-btn-primary mt-8 px-6 py-3">Enter secure workspace <ArrowRight className="ml-2 h-4 w-4" /></button></div>
        <div className="relative min-h-[360px] overflow-hidden rounded-3xl bg-[#102a43] p-8 text-white shadow-xl"><div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border-[28px] border-[#d97706]/40" /><div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full border-[34px] border-[#1f5f8b]/70" /><div className="relative grid gap-4 sm:grid-cols-2"><InfoTile icon={<Fingerprint />} title="Decentralized identity" text="Verifiable personnel records and credentials." /><InfoTile icon={<LockKeyhole />} title="Policy-led access" text="Permissions follow the user's assigned role." /><InfoTile icon={<Network />} title="Asset custody" text="Traceable digital and physical asset records." /><InfoTile icon={<ShieldCheck />} title="Audit confidence" text="A clear trail for every sensitive action." /></div></div>
      </section>
      <section className="mt-20 grid gap-6 md:grid-cols-3"><InfoCard title="The challenge" text="Sensitive organizations need a single source of truth for who can access what, why they can access it, and what happened afterward." /><InfoCard title="The approach" text="AbhedyaX connects identity, authorization, custody, and verification into one focused operational workspace." /><InfoCard title="The outcome" text="Teams gain accountable workflows, faster verification, and a defensible record of security decisions." /></section>
      <section className="mt-20 rounded-2xl border border-slate-200 bg-white p-8"><h3 className="text-xl font-bold text-[#102a43]">Workspace roles</h3><p className="mt-3 max-w-2xl text-sm leading-6 text-slate-500">Every workspace session is scoped to the responsibilities of its assigned role.</p><div className="mt-6 grid gap-4 md:grid-cols-3"><RoleCard name="Administrator" text="Controls identities, access policies, asset records, and platform oversight." /><RoleCard name="Auditor" text="Verifies identities and assets, and reviews the security audit trail." /><RoleCard name="Operational user" text="Uses approved records and performs permitted verification tasks." /></div></section>
      <section className="mt-12 flex items-center gap-3 text-sm text-slate-500"><Users className="h-4 w-4 text-[#d97706]" /> Developed by Monish Monnat, Pratuyush Kulshreshtha, and Akshat Indurakhya.</section>
    </main>
    </div>;
};

const InfoTile = ({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) => <div className="rounded-2xl border border-white/10 bg-white/10 p-5 backdrop-blur"><div className="mb-4 text-[#f5b041]">{icon}</div><h3 className="font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-300">{text}</p></div>;
const InfoCard = ({ title, text }: { title: string; text: string }) => <article className="abhedya-card p-6"><p className="text-xs font-bold uppercase tracking-widest text-[#d97706]">{title}</p><p className="mt-3 leading-7 text-slate-600">{text}</p></article>;
const RoleCard = ({ name, text }: { name: string; text: string }) => <div className="rounded-xl bg-[#f4f7fb] p-5"><h4 className="font-bold text-[#102a43]">{name}</h4><p className="mt-2 text-sm leading-6 text-slate-600">{text}</p></div>;
