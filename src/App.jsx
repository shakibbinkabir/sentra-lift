import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  LayoutDashboard, Cpu, CreditCard, ScrollText, Radio, Settings,
  Menu, X, ChevronRight, ChevronLeft, ChevronDown, Search, Plus,
  Filter, ArrowUpDown, Trash2, Pencil, MoreVertical, Check, CheckCircle2,
  XCircle, ShieldCheck, Shield, ArrowLeft, ArrowRight, Wifi, Cable,
  Key, Lock, Unlock, Bell, Clock, User, LogOut, Eye, EyeOff,
  Building2, Layers, Activity, Zap, AlertTriangle, CircleCheck,
  CircleX, TrendingUp, TrendingDown, RefreshCw, Download, Upload,
  Copy, ExternalLink, HelpCircle, ChevronsUpDown, Server, Signal,
  Mail, Lock as LockIcon, AtSign, UserPlus, Building, Hash,
  PowerOff, RotateCcw, Terminal, BookOpen, Info, Github
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, LineChart, Line
} from 'recharts';

// ============================================================================
// FONT LOADING & GLOBAL STYLES (injected once on mount)
// ============================================================================
const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Geist:wght@300..800&family=Geist+Mono:wght@300..600&display=swap');
    :root {
      --bg: #09090B;
      --surface: #131316;
      --elevated: #1A1A1E;
      --border: #27272A;
      --border-strong: #3F3F46;
      --text: #FAFAFA;
      --text-dim: #A1A1AA;
      --text-muted: #71717A;
      --accent: #BEF264;
      --accent-bright: #D9F99D;
      --accent-dim: rgba(190, 242, 100, 0.1);
      --accent-border: rgba(190, 242, 100, 0.3);
      --success: #4ADE80;
      --danger: #FB7185;
      --danger-dim: rgba(251, 113, 133, 0.1);
      --warning: #FBBF24;
      --info: #7DD3FC;
    }
    .font-sans { font-family: 'Geist', -apple-system, BlinkMacSystemFont, sans-serif; }
    .font-mono { font-family: 'Geist Mono', 'JetBrains Mono', ui-monospace, monospace; }
    body, html, #root { background: var(--bg); color: var(--text); font-family: 'Geist', sans-serif; -webkit-font-smoothing: antialiased; }
    * { box-sizing: border-box; }

    /* Custom scrollbar */
    ::-webkit-scrollbar { width: 10px; height: 10px; }
    ::-webkit-scrollbar-track { background: transparent; }
    ::-webkit-scrollbar-thumb { background: var(--border); border-radius: 6px; border: 2px solid var(--bg); }
    ::-webkit-scrollbar-thumb:hover { background: var(--border-strong); }

    /* Grid background pattern for auth pages */
    .grid-bg {
      background-image:
        linear-gradient(var(--border) 1px, transparent 1px),
        linear-gradient(90deg, var(--border) 1px, transparent 1px);
      background-size: 48px 48px;
      background-position: -1px -1px;
    }
    .grid-bg-fade {
      mask-image: radial-gradient(ellipse 90% 80% at 50% 40%, black 20%, transparent 70%);
      -webkit-mask-image: radial-gradient(ellipse 90% 80% at 50% 40%, black 20%, transparent 70%);
    }

    /* Pulse animation for live indicators */
    @keyframes pulse-dot {
      0%, 100% { opacity: 1; transform: scale(1); }
      50% { opacity: 0.5; transform: scale(1.2); }
    }
    .pulse-dot { animation: pulse-dot 2s ease-in-out infinite; }

    @keyframes pulse-ring {
      0% { transform: scale(0.95); opacity: 0.8; }
      100% { transform: scale(1.8); opacity: 0; }
    }
    .pulse-ring { animation: pulse-ring 2s ease-out infinite; }

    /* Subtle fade-in */
    @keyframes fade-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
    .fade-up { animation: fade-up 0.4s cubic-bezier(0.16, 1, 0.3, 1) both; }
    .fade-up-delay-1 { animation-delay: 0.05s; }
    .fade-up-delay-2 { animation-delay: 0.1s; }
    .fade-up-delay-3 { animation-delay: 0.15s; }
    .fade-up-delay-4 { animation-delay: 0.2s; }

    /* Focus ring consistent across inputs */
    .focus-ring:focus {
      outline: none;
      border-color: var(--accent-border);
      box-shadow: 0 0 0 3px var(--accent-dim);
    }

    /* Tab indicator slide */
    .tab-active::after {
      content: '';
      position: absolute;
      bottom: -1px; left: 0; right: 0;
      height: 2px;
      background: var(--accent);
    }

    /* Mobile: viewport safe area */
    .safe-bottom { padding-bottom: max(1rem, env(safe-area-inset-bottom)); }
  `}</style>
);

// ============================================================================
// MOCK DATA
// ============================================================================
const MOCK_USER = {
  name: 'Tanvir Ahmed',
  email: 'tanvir@lyceum.edu.bd',
  org: 'Lyceum International School',
  role: 'System Administrator',
  avatar: 'TA',
};

const seedDevices = () => [
  {
    id: 'lyceum-lift-1',
    label: 'Main Block — Lift 1',
    status: 'online',
    netMode: 'Ethernet',
    ip: '192.168.1.47',
    mac: 'DE:AD:BE:EF:00:01',
    firmware: 'v2.4',
    uptime: 1823456,
    freeHeap: 214868,
    cardsRead: 247,
    granted: 241,
    denied: 6,
    noiseEdges: 142,
    mqtt: true,
    floors: 8,
    location: 'Building A, Ground Floor',
  },
  {
    id: 'lyceum-lift-2',
    label: 'Main Block — Lift 2',
    status: 'online',
    netMode: 'Ethernet',
    ip: '192.168.1.48',
    mac: 'DE:AD:BE:EF:00:02',
    firmware: 'v2.4',
    uptime: 1750402,
    freeHeap: 211200,
    cardsRead: 198,
    granted: 196,
    denied: 2,
    noiseEdges: 89,
    mqtt: true,
    floors: 8,
    location: 'Building A, Ground Floor',
  },
  {
    id: 'admin-block-1',
    label: 'Admin Block — Lift',
    status: 'online',
    netMode: 'WiFi-AP',
    ip: '192.168.4.1',
    mac: 'DE:AD:BE:EF:00:03',
    firmware: 'v2.4',
    uptime: 423180,
    freeHeap: 213872,
    cardsRead: 58,
    granted: 58,
    denied: 0,
    noiseEdges: 6859,
    mqtt: false,
    floors: 6,
    location: 'Building B, Ground Floor',
  },
  {
    id: 'annex-lift-1',
    label: 'Annex — Service Lift',
    status: 'offline',
    netMode: 'Offline',
    ip: '—',
    mac: 'DE:AD:BE:EF:00:04',
    firmware: 'v2.3',
    uptime: 0,
    freeHeap: 0,
    cardsRead: 0,
    granted: 0,
    denied: 0,
    noiseEdges: 0,
    mqtt: false,
    floors: 4,
    location: 'Building C, Basement',
    lastSeen: '2h 14m ago',
  },
];

const FIRST_NAMES = [
  'Ayesha', 'Farhan', 'Nadia', 'Ibrahim', 'Sumaiya', 'Rafi', 'Zara', 'Arif',
  'Tasnim', 'Omar', 'Rumi', 'Samir', 'Humaira', 'Junaid', 'Rabia', 'Tariq',
  'Nusrat', 'Kamal', 'Sanjida', 'Mehedi', 'Laila', 'Hasan', 'Anika', 'Faisal',
];
const LAST_NAMES = [
  'Rahman', 'Ahmed', 'Khan', 'Hossain', 'Islam', 'Chowdhury', 'Haque',
  'Siddique', 'Karim', 'Begum', 'Uddin', 'Akhter', 'Rashid', 'Khatun',
];

const randomPick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const seedCards = () => {
  const cards = [
    { uid: 3431734, name: 'Admin', floors: [1, 2, 4, 6, 8], isAdmin: true, lastUsed: Date.now() - 120_000 },
    { uid: 7823451, name: 'Mr. Hafiz Rahman', floors: [1, 2, 3, 4, 5, 6, 7, 8], isAdmin: true, lastUsed: Date.now() - 3_600_000 },
    { uid: 5546213, name: 'Ms. Taslima Akhter', floors: [1, 2, 3, 4], isAdmin: false, lastUsed: Date.now() - 720_000 },
  ];
  for (let i = 0; i < 20; i++) {
    const fn = randomPick(FIRST_NAMES);
    const ln = randomPick(LAST_NAMES);
    const name = `${fn} ${ln}`;
    const fset = new Set();
    const n = 1 + Math.floor(Math.random() * 4);
    while (fset.size < n) fset.add(1 + Math.floor(Math.random() * 8));
    const floors = [...fset].sort((a, b) => a - b);
    cards.push({
      uid: 1000000 + Math.floor(Math.random() * 9000000),
      name,
      floors,
      isAdmin: false,
      lastUsed: Date.now() - Math.floor(Math.random() * 86400_000 * 7),
    });
  }
  return cards;
};

const EVENT_KINDS = ['granted', 'granted', 'granted', 'granted', 'denied', 'admin_on'];
const seedEvents = (cards, devices) => {
  const out = [];
  const now = Date.now();
  for (let i = 0; i < 150; i++) {
    const card = randomPick(cards);
    const device = randomPick(devices.filter((d) => d.status === 'online'));
    const kind = randomPick(EVENT_KINDS);
    out.push({
      id: `evt-${i}`,
      ts: now - Math.floor(Math.random() * 86400_000 * 3),
      kind,
      uid: card.uid,
      name: card.name,
      device: device.id,
      deviceLabel: device.label,
      floor: randomPick(card.floors),
    });
  }
  return out.sort((a, b) => b.ts - a.ts);
};

// ============================================================================
// UTILITIES
// ============================================================================
const fmtUptime = (ms) => {
  if (!ms) return '—';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (d > 0) return `${d}d ${h}h ${m}m`;
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
};

const fmtRelative = (ts) => {
  const diff = Date.now() - ts;
  const s = Math.floor(diff / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  return `${d}d ago`;
};

const fmtTime = (ts) => {
  const d = new Date(ts);
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

const fmtDateTime = (ts) => {
  const d = new Date(ts);
  return `${d.toLocaleDateString('en-GB')} ${d.toLocaleTimeString('en-GB')}`;
};

const fmtNumber = (n) => n.toLocaleString('en-US');

// ============================================================================
// REUSABLE COMPONENTS
// ============================================================================
const StatusDot = ({ status }) => {
  const color = status === 'online' ? 'var(--accent)'
    : status === 'offline' ? 'var(--danger)' : 'var(--text-muted)';
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: 10, height: 10 }}>
      {status === 'online' && (
        <span className="absolute inset-0 rounded-full pulse-ring" style={{ background: color, opacity: 0.6 }} />
      )}
      <span className="relative rounded-full" style={{ width: 8, height: 8, background: color }} />
    </div>
  );
};

const Badge = ({ children, tone = 'default', className = '' }) => {
  const toneStyles = {
    default: { bg: 'rgba(255,255,255,0.04)', fg: 'var(--text-dim)', border: 'var(--border)' },
    accent: { bg: 'var(--accent-dim)', fg: 'var(--accent-bright)', border: 'var(--accent-border)' },
    success: { bg: 'rgba(74,222,128,0.08)', fg: 'var(--success)', border: 'rgba(74,222,128,0.25)' },
    danger: { bg: 'var(--danger-dim)', fg: 'var(--danger)', border: 'rgba(251,113,133,0.25)' },
    warning: { bg: 'rgba(251,191,36,0.08)', fg: 'var(--warning)', border: 'rgba(251,191,36,0.25)' },
    info: { bg: 'rgba(125,211,252,0.08)', fg: 'var(--info)', border: 'rgba(125,211,252,0.25)' },
  };
  const s = toneStyles[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-medium rounded-md border ${className}`}
      style={{ background: s.bg, color: s.fg, borderColor: s.border }}
    >
      {children}
    </span>
  );
};

const Button = ({ children, variant = 'primary', size = 'md', className = '', ...props }) => {
  const base = 'inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed select-none';
  const sizes = {
    sm: 'h-8 px-3 text-sm',
    md: 'h-10 px-4 text-sm',
    lg: 'h-11 px-5 text-sm',
    icon: 'h-9 w-9 text-sm',
  };
  const variants = {
    primary: { style: { background: 'var(--accent)', color: '#0A0A0B' }, hover: 'hover:brightness-110' },
    secondary: { style: { background: 'var(--elevated)', color: 'var(--text)', border: '1px solid var(--border-strong)' }, hover: 'hover:border-[var(--text-muted)]' },
    ghost: { style: { color: 'var(--text-dim)' }, hover: 'hover:bg-[var(--elevated)] hover:text-[var(--text)]' },
    outline: { style: { border: '1px solid var(--border-strong)', color: 'var(--text)' }, hover: 'hover:border-[var(--text-muted)]' },
    danger: { style: { background: 'rgba(251,113,133,0.12)', color: 'var(--danger)', border: '1px solid rgba(251,113,133,0.3)' }, hover: 'hover:bg-[rgba(251,113,133,0.2)]' },
  };
  const v = variants[variant];
  return (
    <button
      {...props}
      className={`${base} ${sizes[size]} ${v.hover} ${className}`}
      style={{ ...v.style, ...(props.style || {}) }}
    >
      {children}
    </button>
  );
};

const Input = ({ icon: Icon, className = '', ...props }) => (
  <div className="relative w-full">
    {Icon && (
      <Icon size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
    )}
    <input
      {...props}
      className={`focus-ring w-full h-10 ${Icon ? 'pl-9' : 'pl-3'} pr-3 rounded-lg text-sm transition-all placeholder:text-[var(--text-muted)] ${className}`}
      style={{
        background: 'var(--surface)',
        color: 'var(--text)',
        border: '1px solid var(--border)',
        fontFamily: 'inherit',
      }}
    />
  </div>
);

const Card = ({ children, className = '', style = {}, ...props }) => (
  <div
    {...props}
    className={`rounded-xl ${className}`}
    style={{ background: 'var(--surface)', border: '1px solid var(--border)', ...style }}
  >
    {children}
  </div>
);

const Toggle = ({ checked, onChange, label, description }) => (
  <div className="flex items-start justify-between gap-4">
    <div className="flex-1 min-w-0">
      {label && <div className="text-sm font-medium">{label}</div>}
      {description && <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{description}</div>}
    </div>
    <button
      onClick={() => onChange(!checked)}
      className="relative shrink-0 rounded-full transition-colors"
      style={{
        width: 36, height: 20,
        background: checked ? 'var(--accent)' : 'var(--border-strong)',
      }}
    >
      <span
        className="absolute top-0.5 rounded-full bg-white transition-all"
        style={{ width: 16, height: 16, left: checked ? 18 : 2 }}
      />
    </button>
  </div>
);

const Modal = ({ open, onClose, children, title, footer, size = 'md' }) => {
  useEffect(() => {
    if (!open) return;
    const handler = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4" style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)' }} onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${widths[size]} rounded-t-2xl sm:rounded-2xl overflow-hidden fade-up`}
        style={{ background: 'var(--surface)', border: '1px solid var(--border)', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}
      >
        {title && (
          <div className="flex items-center justify-between p-5 border-b" style={{ borderColor: 'var(--border)' }}>
            <h3 className="text-base font-semibold">{title}</h3>
            <button onClick={onClose} className="p-1 rounded hover:bg-[var(--elevated)]" style={{ color: 'var(--text-muted)' }}>
              <X size={18} />
            </button>
          </div>
        )}
        <div className="flex-1 overflow-y-auto">{children}</div>
        {footer && <div className="p-4 border-t flex items-center justify-end gap-2" style={{ borderColor: 'var(--border)' }}>{footer}</div>}
      </div>
    </div>
  );
};

// ============================================================================
// LOGO / BRANDING
// ============================================================================
const Logo = ({ size = 28 }) => (
  <div className="flex items-center gap-2.5">
    <div className="relative flex items-center justify-center rounded-md" style={{
      width: size, height: size,
      background: 'linear-gradient(135deg, var(--accent) 0%, var(--accent-bright) 100%)',
    }}>
      <div className="absolute inset-1 rounded-sm" style={{ background: 'var(--bg)' }} />
      <div className="relative rounded-sm" style={{ width: size * 0.45, height: size * 0.45, background: 'var(--accent)' }} />
    </div>
    <div className="leading-none">
      <div className="text-base font-bold tracking-tight">SENTRA</div>
      <div className="text-[9px] uppercase tracking-[0.18em] font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>Access Control</div>
    </div>
  </div>
);

// ============================================================================
// AUTH PAGES
// ============================================================================
const AuthShell = ({ children, title, subtitle, footer }) => (
  <div className="min-h-screen flex flex-col relative" style={{ background: 'var(--bg)' }}>
    <div className="absolute inset-0 grid-bg grid-bg-fade opacity-40" />
    <div className="absolute top-0 left-0 right-0 h-64" style={{
      background: 'radial-gradient(ellipse 60% 100% at 50% 0%, var(--accent-dim) 0%, transparent 60%)',
    }} />

    <div className="relative flex-1 flex flex-col px-5 py-8 sm:py-12">
      <div className="flex items-center justify-between">
        <Logo />
        <div className="flex items-center gap-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
          <span className="hidden sm:inline">v2.4.0</span>
          <span className="w-1 h-1 rounded-full hidden sm:inline" style={{ background: 'var(--text-muted)' }} />
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: 'var(--success)' }} />
            <span>All systems operational</span>
          </div>
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center py-10">
        <div className="w-full max-w-sm fade-up">
          <div className="mb-8">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-2 text-sm" style={{ color: 'var(--text-dim)' }}>{subtitle}</p>}
          </div>
          {children}
        </div>
      </div>

      {footer && (
        <div className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          {footer}
        </div>
      )}
    </div>
  </div>
);

const SignInPage = ({ onAuth, onNav }) => {
  const [email, setEmail] = useState('tanvir@lyceum.edu.bd');
  const [password, setPassword] = useState('••••••••');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = () => {
    setLoading(true);
    setTimeout(() => onAuth(), 700);
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your operator console"
      footer={<>&copy; {new Date().getFullYear()} SENTRA · <a href="#" className="hover:text-[var(--text-dim)]">Privacy</a> · <a href="#" className="hover:text-[var(--text-dim)]">Terms</a></>}
    >
      <div className="space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Email</label>
          <Input icon={AtSign} type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@org.com" />
        </div>
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--text-dim)' }}>Password</label>
            <button onClick={() => onNav('forgot')} className="text-xs hover:text-[var(--text)]" style={{ color: 'var(--text-muted)' }}>
              Forgot?
            </button>
          </div>
          <div className="relative">
            <Input icon={LockIcon} type={showPass ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} className="pr-10" />
            <button
              onClick={() => setShowPass(!showPass)}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
              style={{ color: 'var(--text-muted)' }}
            >
              {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between text-xs">
          <label className="flex items-center gap-2 cursor-pointer select-none" style={{ color: 'var(--text-dim)' }}>
            <input type="checkbox" defaultChecked className="accent-[var(--accent)]" />
            Remember this device
          </label>
        </div>
        <Button onClick={handleSubmit} disabled={loading} className="w-full" size="lg">
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <>Sign in <ArrowRight size={14} /></>}
        </Button>

        <div className="relative py-2">
          <div className="absolute inset-0 flex items-center"><div className="w-full border-t" style={{ borderColor: 'var(--border)' }} /></div>
          <div className="relative flex justify-center">
            <span className="px-3 text-xs" style={{ background: 'var(--bg)', color: 'var(--text-muted)' }}>or</span>
          </div>
        </div>
        <Button variant="outline" className="w-full" size="lg">
          <Key size={14} /> Use single sign-on
        </Button>
        <p className="text-center text-xs pt-3" style={{ color: 'var(--text-muted)' }}>
          Don't have an account?{' '}
          <button onClick={() => onNav('signup')} className="font-medium hover:underline" style={{ color: 'var(--accent-bright)' }}>
            Sign up
          </button>
        </p>
      </div>
    </AuthShell>
  );
};

const SignUpPage = ({ onAuth, onNav }) => {
  const [loading, setLoading] = useState(false);
  const handleSubmit = () => {
    setLoading(true);
    setTimeout(() => onAuth(), 700);
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start managing elevator access in under a minute"
      footer={<>Already have an account? <button onClick={() => onNav('signin')} className="hover:text-[var(--accent-bright)]">Sign in</button></>}
    >
      <div className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>First name</label>
            <Input type="text" placeholder="Ayesha" defaultValue="Tanvir" />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Last name</label>
            <Input type="text" placeholder="Rahman" defaultValue="Ahmed" />
          </div>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Work email</label>
          <Input icon={AtSign} type="email" placeholder="you@org.com" defaultValue="tanvir@lyceum.edu.bd" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Organization</label>
          <Input icon={Building} type="text" placeholder="Lyceum International School" defaultValue="Lyceum International School" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Password</label>
          <Input icon={LockIcon} type="password" placeholder="At least 10 characters" defaultValue="••••••••••" />
          <div className="mt-2 flex gap-1">
            <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--accent)' }} />
            <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--accent)' }} />
            <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--accent)' }} />
            <div className="flex-1 h-1 rounded-full" style={{ background: 'var(--border)' }} />
          </div>
          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>Strong password</p>
        </div>
        <label className="flex items-start gap-2 text-xs pt-2 cursor-pointer select-none" style={{ color: 'var(--text-dim)' }}>
          <input type="checkbox" defaultChecked className="mt-0.5 accent-[var(--accent)]" />
          <span>I agree to the <a href="#" className="underline">Terms</a> and acknowledge the <a href="#" className="underline">Privacy Policy</a>.</span>
        </label>
        <Button onClick={handleSubmit} disabled={loading} className="w-full" size="lg">
          {loading ? <RefreshCw size={14} className="animate-spin" /> : <>Create account <ArrowRight size={14} /></>}
        </Button>
      </div>
    </AuthShell>
  );
};

const ForgotPage = ({ onNav }) => {
  const [sent, setSent] = useState(false);
  return (
    <AuthShell
      title={sent ? 'Check your email' : 'Reset your password'}
      subtitle={sent ? 'We sent a reset link. It expires in 30 minutes.' : "Enter your email and we'll send you a reset link."}
      footer={<button onClick={() => onNav('signin')} className="hover:text-[var(--accent-bright)]">← Back to sign in</button>}
    >
      {sent ? (
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-lg shrink-0" style={{ background: 'var(--accent-dim)' }}>
              <Mail size={18} style={{ color: 'var(--accent)' }} />
            </div>
            <div className="flex-1 text-sm">
              <p>Reset link sent to <strong className="font-mono">tanvir@lyceum.edu.bd</strong></p>
              <button onClick={() => setSent(false)} className="mt-3 text-xs underline" style={{ color: 'var(--text-dim)' }}>
                Didn't receive it? Try again
              </button>
            </div>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Email</label>
            <Input icon={AtSign} type="email" placeholder="you@org.com" defaultValue="tanvir@lyceum.edu.bd" />
          </div>
          <Button onClick={() => setSent(true)} className="w-full" size="lg">
            Send reset link
          </Button>
        </div>
      )}
    </AuthShell>
  );
};

// ============================================================================
// SIDEBAR / NAVIGATION
// ============================================================================
const NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'devices', label: 'Devices', icon: Cpu },
  { id: 'cards', label: 'Cards', icon: CreditCard },
  { id: 'events', label: 'Events', icon: ScrollText },
  { id: 'live', label: 'Live Control', icon: Radio, badge: 'LIVE' },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const Sidebar = ({ current, onNav, onSignOut, user, collapsed, onToggle }) => (
  <aside
    className="hidden md:flex flex-col border-r transition-all"
    style={{
      background: 'var(--surface)', borderColor: 'var(--border)',
      width: collapsed ? 68 : 240, height: '100vh', position: 'sticky', top: 0,
    }}
  >
    <div className={`h-16 flex items-center border-b ${collapsed ? 'justify-center' : 'px-5 justify-between'}`} style={{ borderColor: 'var(--border)' }}>
      {collapsed ? (
        <div className="w-8 h-8 rounded-md flex items-center justify-center relative" style={{ background: 'linear-gradient(135deg, var(--accent), var(--accent-bright))' }}>
          <div className="absolute inset-1 rounded-sm" style={{ background: 'var(--bg)' }} />
          <div className="relative w-3 h-3 rounded-sm" style={{ background: 'var(--accent)' }} />
        </div>
      ) : <Logo />}
    </div>

    <nav className="flex-1 p-3 space-y-1">
      {NAV.map((item) => {
        const active = current === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNav(item.id)}
            className={`w-full h-10 flex items-center rounded-lg text-sm font-medium transition-all ${collapsed ? 'justify-center' : 'gap-3 px-3'}`}
            style={{
              background: active ? 'var(--accent-dim)' : 'transparent',
              color: active ? 'var(--accent-bright)' : 'var(--text-dim)',
              border: active ? '1px solid var(--accent-border)' : '1px solid transparent',
            }}
            onMouseEnter={(e) => { if (!active) e.currentTarget.style.background = 'var(--elevated)'; }}
            onMouseLeave={(e) => { if (!active) e.currentTarget.style.background = 'transparent'; }}
            title={collapsed ? item.label : undefined}
          >
            <item.icon size={17} className="shrink-0" />
            {!collapsed && (
              <>
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && <Badge tone="danger" className="!text-[9px] !px-1.5">{item.badge}</Badge>}
              </>
            )}
          </button>
        );
      })}
    </nav>

    <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
      <button onClick={onToggle} className="w-full h-8 flex items-center justify-center rounded-md text-xs" style={{ color: 'var(--text-muted)' }}>
        {collapsed ? <ChevronRight size={14} /> : <><ChevronLeft size={14} className="mr-1" /> Collapse</>}
      </button>
    </div>

    <div className="p-3 border-t" style={{ borderColor: 'var(--border)' }}>
      <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-3'}`}>
        <div className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0" style={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)' }}>
          {user.avatar}
        </div>
        {!collapsed && (
          <>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium truncate">{user.name}</div>
              <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.role}</div>
            </div>
            <button onClick={onSignOut} className="p-1.5 rounded hover:bg-[var(--elevated)]" style={{ color: 'var(--text-muted)' }} title="Sign out">
              <LogOut size={14} />
            </button>
          </>
        )}
      </div>
    </div>
  </aside>
);

const MobileBottomNav = ({ current, onNav }) => {
  const items = NAV.slice(0, 5);
  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex items-stretch safe-bottom px-1 pt-1"
      style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', backdropFilter: 'blur(20px)' }}
    >
      {items.map((item) => {
        const active = current === item.id;
        return (
          <button
            key={item.id}
            onClick={() => onNav(item.id)}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 rounded-lg"
            style={{ color: active ? 'var(--accent-bright)' : 'var(--text-muted)' }}
          >
            <div className="relative">
              <item.icon size={20} />
              {item.badge && <span className="absolute -top-1 -right-1.5 w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: 'var(--danger)' }} />}
            </div>
            <span className="text-[10px] font-medium">{item.label.split(' ')[0]}</span>
          </button>
        );
      })}
    </nav>
  );
};

const MobileTopBar = ({ user, title, onMenu, onSignOut }) => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="md:hidden sticky top-0 z-30 h-14 flex items-center justify-between px-4 border-b" style={{ background: 'var(--bg)', borderColor: 'var(--border)' }}>
        <div className="flex items-center gap-3 min-w-0">
          <Logo size={24} />
        </div>
        <div className="flex items-center gap-1">
          <button className="w-9 h-9 rounded-lg flex items-center justify-center relative" style={{ color: 'var(--text-dim)' }}>
            <Bell size={18} />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--danger)' }} />
          </button>
          <button onClick={() => setOpen(true)} className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold" style={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)' }}>
            {user.avatar}
          </button>
        </div>
      </div>

      {open && (
        <div className="md:hidden fixed inset-0 z-50 flex items-start justify-end" style={{ background: 'rgba(0,0,0,0.7)' }} onClick={() => setOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-72 h-full p-4 fade-up" style={{ background: 'var(--surface)', borderLeft: '1px solid var(--border)' }}>
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-semibold" style={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)' }}>
                  {user.avatar}
                </div>
                <div className="min-w-0">
                  <div className="font-medium truncate">{user.name}</div>
                  <div className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.email}</div>
                </div>
              </div>
              <button onClick={() => setOpen(false)} style={{ color: 'var(--text-muted)' }}>
                <X size={20} />
              </button>
            </div>
            <Button variant="outline" className="w-full" onClick={() => { setOpen(false); onSignOut(); }}>
              <LogOut size={14} /> Sign out
            </Button>
          </div>
        </div>
      )}
    </>
  );
};

// ============================================================================
// PAGE: OVERVIEW
// ============================================================================
const PageHeader = ({ title, subtitle, action }) => (
  <div className="flex items-start justify-between gap-4 mb-6 fade-up">
    <div className="min-w-0">
      <h1 className="text-xl sm:text-2xl font-semibold tracking-tight">{title}</h1>
      {subtitle && <p className="text-sm mt-1" style={{ color: 'var(--text-dim)' }}>{subtitle}</p>}
    </div>
    {action}
  </div>
);

const StatCard = ({ icon: Icon, label, value, delta, tone = 'default', subLabel, chart }) => (
  <Card className="p-4 sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          {Icon && <Icon size={14} style={{ color: 'var(--text-muted)' }} />}
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>{label}</span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <div className="text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
          {delta !== undefined && (
            <span className="text-xs font-medium flex items-center gap-0.5" style={{
              color: delta >= 0 ? 'var(--success)' : 'var(--danger)',
            }}>
              {delta >= 0 ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
              {Math.abs(delta)}%
            </span>
          )}
        </div>
        {subLabel && <div className="text-xs mt-1" style={{ color: 'var(--text-muted)' }}>{subLabel}</div>}
      </div>
      {chart && <div className="w-20 h-10 shrink-0">{chart}</div>}
    </div>
  </Card>
);

const MiniSparkline = ({ data, color = 'var(--accent)' }) => (
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <defs>
        <linearGradient id={`sg-${color}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.4} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <Area type="monotone" dataKey="v" stroke={color} strokeWidth={1.5} fill={`url(#sg-${color})`} isAnimationActive={false} />
    </AreaChart>
  </ResponsiveContainer>
);

const EventRow = ({ event, compact = false }) => {
  const conf = {
    granted: { icon: CheckCircle2, tone: 'success', label: 'GRANTED' },
    denied: { icon: XCircle, tone: 'danger', label: 'DENIED' },
    admin_on: { icon: ShieldCheck, tone: 'info', label: 'ADMIN ON' },
    admin_off: { icon: Shield, tone: 'info', label: 'ADMIN OFF' },
  }[event.kind] || { icon: Info, tone: 'default', label: event.kind.toUpperCase() };

  return (
    <div className={`flex items-center gap-3 ${compact ? 'py-2.5' : 'p-3'} border-b last:border-0`} style={{ borderColor: 'var(--border)' }}>
      <div className="shrink-0">
        <Badge tone={conf.tone} className="!h-6 !w-6 !p-0 flex items-center justify-center"><conf.icon size={12} /></Badge>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap">
          <span className="font-medium text-sm truncate">{event.name}</span>
          <span className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{event.uid}</span>
        </div>
        <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
          {event.deviceLabel} · Floor {event.floor} · <span className="font-mono">{conf.label}</span>
        </div>
      </div>
      <div className="text-xs font-mono shrink-0" style={{ color: 'var(--text-muted)' }}>
        {fmtRelative(event.ts)}
      </div>
    </div>
  );
};

const OverviewPage = ({ devices, cards, events, onNav }) => {
  const stats = useMemo(() => {
    const today = events.filter((e) => Date.now() - e.ts < 86400_000);
    const totalGranted = today.filter((e) => e.kind === 'granted').length;
    const totalDenied = today.filter((e) => e.kind === 'denied').length;
    const online = devices.filter((d) => d.status === 'online').length;
    return {
      totalCards: cards.length,
      granted: totalGranted,
      denied: totalDenied,
      online,
      totalDevices: devices.length,
    };
  }, [events, cards, devices]);

  const activityData = useMemo(() => {
    const buckets = new Array(24).fill(0).map(() => ({ v: 0 }));
    events.forEach((e) => {
      const hrs = Math.floor((Date.now() - e.ts) / 3600_000);
      if (hrs < 24) buckets[23 - hrs].v++;
    });
    return buckets;
  }, [events]);

  const floorUsage = useMemo(() => {
    const agg = new Array(8).fill(0).map((_, i) => ({ floor: `F${i + 1}`, count: 0 }));
    events.forEach((e) => { if (e.floor >= 1 && e.floor <= 8) agg[e.floor - 1].count++; });
    return agg;
  }, [events]);

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader
        title={`Good ${new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 18 ? 'afternoon' : 'evening'}, Tanvir`}
        subtitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}
        action={<Button variant="primary" size="md" onClick={() => onNav('live')}><Radio size={14} />Live console</Button>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="fade-up fade-up-delay-1"><StatCard icon={CreditCard} label="Registered cards" value={stats.totalCards} delta={8} subLabel="+2 this week" chart={<MiniSparkline data={activityData.slice(-12)} color="var(--accent)" />} /></div>
        <div className="fade-up fade-up-delay-2"><StatCard icon={CheckCircle2} label="Access granted (24h)" value={fmtNumber(stats.granted)} delta={12} subLabel={`${stats.denied} denied`} chart={<MiniSparkline data={activityData} color="var(--success)" />} /></div>
        <div className="fade-up fade-up-delay-3"><StatCard icon={Cpu} label="Devices online" value={`${stats.online}/${stats.totalDevices}`} subLabel="1 device offline" /></div>
        <div className="fade-up fade-up-delay-4"><StatCard icon={Activity} label="System health" value="98.4%" delta={1} subLabel="30-day uptime" /></div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2 p-4 sm:p-5 fade-up">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-medium">Access events — last 24h</h3>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>Aggregated across all devices</p>
            </div>
            <Badge tone="accent">LIVE</Badge>
          </div>
          <div className="h-48 -mx-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <defs>
                  <linearGradient id="g-events" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.3} />
                    <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="i" hide />
                <YAxis hide />
                <Tooltip
                  cursor={{ stroke: 'var(--border-strong)' }}
                  contentStyle={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)', borderRadius: 8, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="v" stroke="var(--accent)" strokeWidth={2} fill="url(#g-events)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4 sm:p-5 fade-up fade-up-delay-1">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Floor usage</h3>
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Today</span>
          </div>
          <div className="space-y-2">
            {floorUsage.map((f, i) => {
              const max = Math.max(...floorUsage.map((x) => x.count));
              const pct = max > 0 ? (f.count / max) * 100 : 0;
              return (
                <div key={i} className="flex items-center gap-2 text-xs">
                  <span className="font-mono w-8 shrink-0" style={{ color: 'var(--text-muted)' }}>{f.floor}</span>
                  <div className="flex-1 h-5 rounded" style={{ background: 'var(--elevated)' }}>
                    <div className="h-full rounded transition-all" style={{ width: `${pct}%`, background: 'var(--accent)' }} />
                  </div>
                  <span className="font-mono tabular-nums w-10 text-right">{f.count}</span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="fade-up">
          <div className="p-4 sm:p-5 pb-2 flex items-center justify-between">
            <h3 className="font-medium">Recent activity</h3>
            <button onClick={() => onNav('events')} className="text-xs hover:text-[var(--accent-bright)]" style={{ color: 'var(--text-dim)' }}>
              View all →
            </button>
          </div>
          <div className="px-2 pb-2">
            {events.slice(0, 6).map((e) => <EventRow key={e.id} event={e} compact />)}
          </div>
        </Card>

        <Card className="fade-up fade-up-delay-1">
          <div className="p-4 sm:p-5 pb-2 flex items-center justify-between">
            <h3 className="font-medium">Device status</h3>
            <button onClick={() => onNav('devices')} className="text-xs hover:text-[var(--accent-bright)]" style={{ color: 'var(--text-dim)' }}>
              Manage →
            </button>
          </div>
          <div>
            {devices.map((d) => (
              <button
                key={d.id}
                onClick={() => onNav('devices', d.id)}
                className="w-full flex items-center gap-3 p-3 border-b last:border-0 hover:bg-[var(--elevated)] transition-colors text-left"
                style={{ borderColor: 'var(--border)' }}
              >
                <StatusDot status={d.status} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">{d.label}</div>
                  <div className="text-xs font-mono truncate" style={{ color: 'var(--text-muted)' }}>{d.id} · {d.ip}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                    {d.status === 'online' ? fmtUptime(d.uptime) : d.lastSeen || '—'}
                  </div>
                  <Badge tone={d.netMode === 'Ethernet' ? 'success' : d.netMode === 'WiFi-AP' ? 'info' : 'danger'} className="mt-1">
                    {d.netMode === 'Ethernet' ? <Cable size={10} /> : d.netMode === 'WiFi-AP' ? <Wifi size={10} /> : <PowerOff size={10} />}
                    {d.netMode}
                  </Badge>
                </div>
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

// ============================================================================
// PAGE: DEVICES
// ============================================================================
const DevicesPage = ({ devices, selectedId, onSelect, onNav }) => {
  if (selectedId) {
    const device = devices.find((d) => d.id === selectedId);
    if (device) return <DeviceDetailPage device={device} onBack={() => onSelect(null)} onNav={onNav} />;
  }

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader
        title="Devices"
        subtitle={`${devices.filter((d) => d.status === 'online').length} of ${devices.length} controllers online`}
        action={<Button variant="secondary" size="md"><Plus size={14} />Add device</Button>}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {devices.map((d, i) => (
          <Card key={d.id} className={`p-5 cursor-pointer hover:border-[var(--border-strong)] transition-all fade-up fade-up-delay-${Math.min(i + 1, 4)}`} onClick={() => onSelect(d.id)}>
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-2.5 min-w-0">
                <StatusDot status={d.status} />
                <div className="min-w-0">
                  <div className="font-medium text-sm truncate">{d.label}</div>
                  <div className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--text-muted)' }}>{d.id}</div>
                </div>
              </div>
              <button className="p-1 rounded hover:bg-[var(--elevated)]" style={{ color: 'var(--text-muted)' }} onClick={(e) => e.stopPropagation()}>
                <MoreVertical size={14} />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Network</span>
                <Badge tone={d.netMode === 'Ethernet' ? 'success' : d.netMode === 'WiFi-AP' ? 'info' : 'danger'}>
                  {d.netMode === 'Ethernet' ? <Cable size={10} /> : d.netMode === 'WiFi-AP' ? <Wifi size={10} /> : <PowerOff size={10} />}
                  {d.netMode}
                </Badge>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>IP address</span>
                <span className="font-mono">{d.ip}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Firmware</span>
                <span className="font-mono">{d.firmware}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span style={{ color: 'var(--text-muted)' }}>Uptime</span>
                <span className="font-mono">{d.status === 'online' ? fmtUptime(d.uptime) : d.lastSeen || 'offline'}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-3" style={{ borderColor: 'var(--border)' }}>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Reads</div>
                <div className="font-mono text-sm font-medium mt-0.5">{fmtNumber(d.cardsRead)}</div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Granted</div>
                <div className="font-mono text-sm font-medium mt-0.5" style={{ color: 'var(--success)' }}>{fmtNumber(d.granted)}</div>
              </div>
              <div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Denied</div>
                <div className="font-mono text-sm font-medium mt-0.5" style={{ color: 'var(--danger)' }}>{fmtNumber(d.denied)}</div>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

const DeviceDetailPage = ({ device, onBack, onNav }) => {
  const [floors, setFloors] = useState(new Array(device.floors).fill(false));
  const [confirmReboot, setConfirmReboot] = useState(false);

  const toggleFloor = (i) => {
    const next = [...floors];
    next[i] = !next[i];
    setFloors(next);
    if (next[i]) {
      setTimeout(() => {
        setFloors((curr) => {
          const c = [...curr];
          c[i] = false;
          return c;
        });
      }, 60000);
    }
  };

  return (
    <div className="max-w-7xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-2 text-sm mb-4 fade-up" style={{ color: 'var(--text-dim)' }}>
        <ArrowLeft size={14} /> All devices
      </button>

      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6 fade-up">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2.5 rounded-xl shrink-0" style={{ background: 'var(--elevated)', border: '1px solid var(--border)' }}>
            <Cpu size={20} style={{ color: 'var(--accent-bright)' }} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-semibold tracking-tight truncate">{device.label}</h1>
              <StatusDot status={device.status} />
            </div>
            <div className="flex items-center gap-3 text-xs mt-1" style={{ color: 'var(--text-muted)' }}>
              <span className="font-mono">{device.id}</span>
              <span>·</span>
              <span>{device.location}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="md"><Pencil size={14} />Edit</Button>
          <Button variant="danger" size="md" onClick={() => setConfirmReboot(true)}><RotateCcw size={14} />Reboot</Button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <StatCard icon={CreditCard} label="Cards read" value={fmtNumber(device.cardsRead)} />
        <StatCard icon={CheckCircle2} label="Granted" value={fmtNumber(device.granted)} />
        <StatCard icon={XCircle} label="Denied" value={fmtNumber(device.denied)} />
        <StatCard icon={Activity} label="Free heap" value={`${Math.round(device.freeHeap / 1024)}KB`} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <Card className="lg:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium">Floor control</h3>
            <Badge tone="info"><Clock size={10} />60s unlock window</Badge>
          </div>
          <div className="grid grid-cols-4 sm:grid-cols-4 gap-2.5">
            {floors.map((unlocked, i) => (
              <button
                key={i}
                onClick={() => device.status === 'online' && toggleFloor(i)}
                disabled={device.status !== 'online'}
                className="aspect-square rounded-xl flex flex-col items-center justify-center gap-1 transition-all"
                style={{
                  background: unlocked ? 'var(--accent-dim)' : 'var(--elevated)',
                  border: `1px solid ${unlocked ? 'var(--accent-border)' : 'var(--border)'}`,
                  color: unlocked ? 'var(--accent-bright)' : 'var(--text-dim)',
                  opacity: device.status !== 'online' ? 0.4 : 1,
                  cursor: device.status !== 'online' ? 'not-allowed' : 'pointer',
                }}
              >
                {unlocked ? <Unlock size={18} /> : <Lock size={18} />}
                <span className="font-mono text-xs font-semibold">F{i + 1}</span>
              </button>
            ))}
          </div>
          <p className="text-xs mt-3" style={{ color: 'var(--text-muted)' }}>
            Click a floor to open its relay. Auto-closes after 60 seconds.
          </p>
        </Card>

        <Card className="p-5">
          <h3 className="font-medium mb-4">Network</h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between items-center">
              <span style={{ color: 'var(--text-muted)' }}>Mode</span>
              <Badge tone={device.netMode === 'Ethernet' ? 'success' : 'info'}>
                {device.netMode === 'Ethernet' ? <Cable size={10} /> : <Wifi size={10} />}{device.netMode}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>IP address</span>
              <span className="font-mono">{device.ip}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>MAC</span>
              <span className="font-mono text-xs">{device.mac}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>MQTT</span>
              <Badge tone={device.mqtt ? 'success' : 'default'}>
                {device.mqtt ? <CheckCircle2 size={10} /> : <CircleX size={10} />}
                {device.mqtt ? 'Connected' : 'Disabled'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Firmware</span>
              <span className="font-mono">{device.firmware}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: 'var(--text-muted)' }}>Noise edges</span>
              <span className="font-mono">{fmtNumber(device.noiseEdges)}</span>
            </div>
          </div>
        </Card>
      </div>

      <Modal
        open={confirmReboot}
        onClose={() => setConfirmReboot(false)}
        title="Reboot device?"
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmReboot(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => setConfirmReboot(false)}>Reboot now</Button>
          </>
        }
      >
        <div className="p-5 text-sm" style={{ color: 'var(--text-dim)' }}>
          This will reboot <strong className="text-[var(--text)] font-mono">{device.id}</strong>. The device will be unavailable for about 15 seconds. Any in-progress floor sessions will be cancelled.
        </div>
      </Modal>
    </div>
  );
};

// ============================================================================
// PAGE: CARDS
// ============================================================================
const CardsPage = ({ cards, setCards }) => {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState(null);
  const [adding, setAdding] = useState(false);

  const filtered = useMemo(() => {
    return cards.filter((c) => {
      if (filter === 'admin' && !c.isAdmin) return false;
      if (filter === 'user' && c.isAdmin) return false;
      if (!query) return true;
      const q = query.toLowerCase();
      return c.name.toLowerCase().includes(q) || String(c.uid).includes(q);
    });
  }, [cards, query, filter]);

  const handleDelete = (uid) => {
    setCards(cards.filter((c) => c.uid !== uid));
  };

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader
        title="Cards"
        subtitle={`${cards.length} registered · ${cards.filter((c) => c.isAdmin).length} with admin privileges`}
        action={
          <div className="flex gap-2">
            <Button variant="outline" size="md" className="hidden sm:inline-flex"><Download size={14} />Export</Button>
            <Button variant="primary" size="md" onClick={() => setAdding(true)}><Plus size={14} />Add card</Button>
          </div>
        }
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4 fade-up">
        <Input icon={Search} placeholder="Search name or UID..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="flex items-center gap-1 p-1 rounded-lg shrink-0" style={{ background: 'var(--surface)', border: '1px solid var(--border)' }}>
          {[{ id: 'all', label: 'All' }, { id: 'admin', label: 'Admins' }, { id: 'user', label: 'Users' }].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className="px-3 h-8 rounded text-xs font-medium transition-colors"
              style={{
                background: filter === t.id ? 'var(--elevated)' : 'transparent',
                color: filter === t.id ? 'var(--text)' : 'var(--text-muted)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop table */}
      <Card className="hidden md:block overflow-hidden fade-up fade-up-delay-1">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead style={{ background: 'var(--elevated)' }}>
              <tr className="text-left">
                <th className="px-5 py-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>CARD UID</th>
                <th className="px-5 py-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>NAME</th>
                <th className="px-5 py-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>FLOORS</th>
                <th className="px-5 py-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>ADMIN</th>
                <th className="px-5 py-3 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>LAST USED</th>
                <th className="px-5 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c, i) => (
                <tr key={c.uid} className="border-t hover:bg-[var(--elevated)] cursor-pointer" style={{ borderColor: 'var(--border)' }} onClick={() => setEditing(c)}>
                  <td className="px-5 py-3"><span className="font-mono text-xs">{c.uid}</span></td>
                  <td className="px-5 py-3 font-medium">{c.name}</td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1 flex-wrap">
                      {c.floors.map((f) => (
                        <span key={f} className="font-mono text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--elevated)', color: 'var(--text-dim)' }}>F{f}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    {c.isAdmin ? <Badge tone="accent"><ShieldCheck size={10} />ADMIN</Badge> : <span className="text-xs" style={{ color: 'var(--text-muted)' }}>—</span>}
                  </td>
                  <td className="px-5 py-3 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{fmtRelative(c.lastUsed)}</td>
                  <td className="px-5 py-3">
                    <button onClick={(e) => { e.stopPropagation(); handleDelete(c.uid); }} className="p-1 rounded hover:bg-[var(--surface)]" style={{ color: 'var(--text-muted)' }}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Mobile list */}
      <div className="md:hidden space-y-2 fade-up fade-up-delay-1">
        {filtered.map((c) => (
          <Card key={c.uid} className="p-4" onClick={() => setEditing(c)}>
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-medium truncate">{c.name}</span>
                  {c.isAdmin && <Badge tone="accent"><ShieldCheck size={10} /></Badge>}
                </div>
                <div className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{c.uid}</div>
                <div className="flex items-center gap-1 flex-wrap mt-2">
                  {c.floors.map((f) => (
                    <span key={f} className="font-mono text-[10px] px-1.5 py-0.5 rounded" style={{ background: 'var(--elevated)', color: 'var(--text-dim)' }}>F{f}</span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <span className="text-xs font-mono" style={{ color: 'var(--text-muted)' }}>{fmtRelative(c.lastUsed)}</span>
                <button onClick={(e) => { e.stopPropagation(); handleDelete(c.uid); }} className="p-1.5 rounded" style={{ color: 'var(--danger)', background: 'var(--danger-dim)' }}>
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      <CardEditModal
        open={!!editing || adding}
        card={editing}
        onClose={() => { setEditing(null); setAdding(false); }}
        onSave={(updated) => {
          if (editing) {
            setCards(cards.map((c) => c.uid === editing.uid ? { ...c, ...updated } : c));
          } else {
            setCards([{ ...updated, lastUsed: Date.now() }, ...cards]);
          }
          setEditing(null);
          setAdding(false);
        }}
      />
    </div>
  );
};

const CardEditModal = ({ open, card, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [uid, setUid] = useState('');
  const [floors, setFloors] = useState([]);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    if (card) {
      setName(card.name);
      setUid(String(card.uid));
      setFloors(card.floors);
      setIsAdmin(card.isAdmin);
    } else {
      setName(''); setUid(''); setFloors([]); setIsAdmin(false);
    }
  }, [card, open]);

  const toggleFloor = (n) => {
    setFloors(floors.includes(n) ? floors.filter((f) => f !== n) : [...floors, n].sort((a, b) => a - b));
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={card ? 'Edit card' : 'Add card'}
      size="md"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave({ name, uid: parseInt(uid), floors, isAdmin })}>
            {card ? 'Save changes' : 'Create card'}
          </Button>
        </>
      }
    >
      <div className="p-5 space-y-4">
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Card UID (decimal)</label>
          <Input type="number" value={uid} onChange={(e) => setUid(e.target.value)} placeholder="e.g. 3431734" className="font-mono" />
          <p className="text-xs mt-1.5" style={{ color: 'var(--text-muted)' }}>Swipe a card at any device to find its UID in the event log.</p>
        </div>
        <div>
          <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--text-dim)' }}>Cardholder name</label>
          <Input icon={User} type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
        </div>
        <div>
          <label className="block text-xs font-medium mb-2" style={{ color: 'var(--text-dim)' }}>Allowed floors</label>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((f) => {
              const on = floors.includes(f);
              return (
                <button
                  key={f}
                  onClick={() => toggleFloor(f)}
                  className="h-11 rounded-lg font-mono font-medium text-sm transition-all"
                  style={{
                    background: on ? 'var(--accent-dim)' : 'var(--elevated)',
                    border: `1px solid ${on ? 'var(--accent-border)' : 'var(--border)'}`,
                    color: on ? 'var(--accent-bright)' : 'var(--text-dim)',
                  }}
                >
                  F{f}
                </button>
              );
            })}
          </div>
        </div>
        <div className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
          <Toggle
            checked={isAdmin}
            onChange={setIsAdmin}
            label="Admin privileges"
            description="Swiping this card also toggles device admin mode for 60 seconds."
          />
        </div>
      </div>
    </Modal>
  );
};

// ============================================================================
// PAGE: EVENTS
// ============================================================================
const EventsPage = ({ events, devices }) => {
  const [filter, setFilter] = useState('all');
  const [device, setDevice] = useState('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    return events.filter((e) => {
      if (filter !== 'all' && e.kind !== filter) return false;
      if (device !== 'all' && e.device !== device) return false;
      if (query && !(e.name.toLowerCase().includes(query.toLowerCase()) || String(e.uid).includes(query))) return false;
      return true;
    });
  }, [events, filter, device, query]);

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader
        title="Event log"
        subtitle={`${filtered.length} events · ${events.length} total`}
        action={<Button variant="outline" size="md" className="hidden sm:inline-flex"><Download size={14} />Export CSV</Button>}
      />

      <div className="flex flex-col sm:flex-row gap-3 mb-4 fade-up">
        <Input icon={Search} placeholder="Search name or UID..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="flex gap-2 shrink-0 overflow-x-auto">
          {[{ id: 'all', label: 'All events' }, { id: 'granted', label: 'Granted' }, { id: 'denied', label: 'Denied' }, { id: 'admin_on', label: 'Admin' }].map((t) => (
            <button
              key={t.id}
              onClick={() => setFilter(t.id)}
              className="px-3 h-10 rounded-lg text-xs font-medium whitespace-nowrap transition-colors"
              style={{
                background: filter === t.id ? 'var(--elevated)' : 'var(--surface)',
                border: `1px solid ${filter === t.id ? 'var(--border-strong)' : 'var(--border)'}`,
                color: filter === t.id ? 'var(--text)' : 'var(--text-dim)',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <Card className="overflow-hidden fade-up fade-up-delay-1">
        <div className="hidden sm:grid grid-cols-[auto_1fr_1fr_auto_auto] gap-4 px-5 py-3 text-xs font-medium border-b" style={{ background: 'var(--elevated)', borderColor: 'var(--border)', color: 'var(--text-muted)' }}>
          <span className="w-6">STATUS</span>
          <span>CARDHOLDER</span>
          <span>DEVICE</span>
          <span>FLOOR</span>
          <span className="w-28">TIME</span>
        </div>
        <div className="max-h-[70vh] overflow-y-auto">
          {filtered.length === 0 ? (
            <div className="p-12 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No events match these filters.
            </div>
          ) : (
            filtered.slice(0, 100).map((e) => {
              const conf = {
                granted: { tone: 'success', label: 'GRANTED', icon: CheckCircle2 },
                denied: { tone: 'danger', label: 'DENIED', icon: XCircle },
                admin_on: { tone: 'info', label: 'ADMIN', icon: ShieldCheck },
                admin_off: { tone: 'info', label: 'ADMIN', icon: Shield },
              }[e.kind] || { tone: 'default', label: e.kind, icon: Info };

              return (
                <div key={e.id} className="border-b last:border-0 hover:bg-[var(--elevated)] transition-colors" style={{ borderColor: 'var(--border)' }}>
                  {/* Desktop */}
                  <div className="hidden sm:grid grid-cols-[auto_1fr_1fr_auto_auto] gap-4 items-center px-5 py-3 text-sm">
                    <Badge tone={conf.tone} className="!w-6 !h-6 !p-0 flex items-center justify-center"><conf.icon size={12} /></Badge>
                    <div className="min-w-0">
                      <div className="font-medium truncate">{e.name}</div>
                      <div className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{e.uid}</div>
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm truncate">{e.deviceLabel}</div>
                      <div className="font-mono text-xs" style={{ color: 'var(--text-muted)' }}>{e.device}</div>
                    </div>
                    <span className="font-mono text-xs">F{e.floor}</span>
                    <div className="text-xs font-mono text-right whitespace-nowrap" style={{ color: 'var(--text-muted)' }}>
                      {fmtRelative(e.ts)}
                    </div>
                  </div>
                  {/* Mobile */}
                  <div className="sm:hidden p-4 flex items-start gap-3">
                    <Badge tone={conf.tone} className="!w-6 !h-6 !p-0 flex items-center justify-center shrink-0"><conf.icon size={12} /></Badge>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2">
                        <span className="font-medium text-sm truncate">{e.name}</span>
                      </div>
                      <div className="text-xs mt-0.5 truncate" style={{ color: 'var(--text-muted)' }}>
                        {e.deviceLabel} · F{e.floor}
                      </div>
                      <div className="text-xs font-mono mt-1" style={{ color: 'var(--text-muted)' }}>
                        {e.uid} · {fmtRelative(e.ts)}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </Card>
    </div>
  );
};

// ============================================================================
// PAGE: LIVE CONTROL
// ============================================================================
const LivePage = ({ devices, events }) => {
  const [selectedDevice, setSelectedDevice] = useState(devices.find((d) => d.status === 'online')?.id || devices[0].id);
  const [pulsingFloor, setPulsingFloor] = useState(null);
  const device = devices.find((d) => d.id === selectedDevice);

  return (
    <div className="max-w-7xl mx-auto">
      <PageHeader
        title="Live control"
        subtitle="Real-time device monitoring and manual floor unlock"
        action={<Badge tone="accent"><span className="w-1.5 h-1.5 rounded-full pulse-dot" style={{ background: 'var(--accent)' }} />LIVE</Badge>}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card className="p-5 fade-up">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium">Active device</h3>
              <div className="relative">
                <select
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                  className="appearance-none h-9 pl-3 pr-8 text-sm rounded-lg cursor-pointer focus-ring"
                  style={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)', color: 'var(--text)' }}
                >
                  {devices.map((d) => (
                    <option key={d.id} value={d.id} disabled={d.status !== 'online'}>
                      {d.label} {d.status !== 'online' ? '(offline)' : ''}
                    </option>
                  ))}
                </select>
                <ChevronDown size={14} className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              </div>
            </div>

            {device && (
              <>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-5 pb-5 border-b" style={{ borderColor: 'var(--border)' }}>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Status</div><div className="flex items-center gap-1.5 mt-1"><StatusDot status={device.status} /><span className="font-medium text-sm capitalize">{device.status}</span></div></div>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Mode</div><div className="font-mono text-sm mt-1">{device.netMode}</div></div>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>IP</div><div className="font-mono text-sm mt-1">{device.ip}</div></div>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Uptime</div><div className="font-mono text-sm mt-1">{fmtUptime(device.uptime)}</div></div>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>FW</div><div className="font-mono text-sm mt-1">{device.firmware}</div></div>
                  <div><div className="text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>Heap</div><div className="font-mono text-sm mt-1">{Math.round(device.freeHeap / 1024)}KB</div></div>
                </div>

                <h4 className="text-sm font-medium mb-3">Floor controls</h4>
                <div className="grid grid-cols-4 gap-2.5">
                  {new Array(device.floors).fill(0).map((_, i) => {
                    const active = pulsingFloor === i;
                    return (
                      <button
                        key={i}
                        onClick={() => {
                          setPulsingFloor(i);
                          setTimeout(() => setPulsingFloor(null), 2000);
                        }}
                        disabled={device.status !== 'online'}
                        className="relative aspect-square rounded-xl flex flex-col items-center justify-center gap-1.5 transition-all overflow-hidden"
                        style={{
                          background: active ? 'var(--accent-dim)' : 'var(--elevated)',
                          border: `1px solid ${active ? 'var(--accent-border)' : 'var(--border)'}`,
                          color: active ? 'var(--accent-bright)' : 'var(--text-dim)',
                          opacity: device.status !== 'online' ? 0.4 : 1,
                        }}
                      >
                        {active && <div className="absolute inset-0 rounded-xl pulse-ring" style={{ background: 'var(--accent)', opacity: 0.15 }} />}
                        <span className="relative font-mono font-bold text-lg">{i + 1}</span>
                        <span className="relative text-[10px] uppercase tracking-wider">{active ? 'Open' : 'Floor'}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Card>

          <Card className="p-5 fade-up fade-up-delay-1">
            <h3 className="font-medium mb-4">Terminal output</h3>
            <div className="font-mono text-xs rounded-lg p-4 h-64 overflow-y-auto" style={{ background: 'var(--bg)', border: '1px solid var(--border)', color: 'var(--text-dim)' }}>
              <div>[BOOT] Ready. Mode: {device?.netMode}. Awaiting cards.</div>
              <div>[NET] IP: {device?.ip}</div>
              <div>[DB] Cached {events.length} events in ring buffer</div>
              {events.slice(0, 12).map((e, i) => {
                const color = e.kind === 'granted' ? 'var(--success)' : e.kind === 'denied' ? 'var(--danger)' : 'var(--info)';
                return (
                  <div key={i} className="mt-0.5">
                    <span style={{ color: 'var(--text-muted)' }}>[{fmtTime(e.ts)}]</span>
                    <span style={{ color: 'var(--text-muted)' }}> [CARD] UID=</span>
                    <span style={{ color: 'var(--text)' }}>{e.uid}</span>
                    <span style={{ color: 'var(--text-muted)' }}> Name={e.name}</span>
                    <div className="pl-4" style={{ color }}>
                      → [ACCESS] {e.kind === 'granted' ? 'GRANTED' : e.kind === 'denied' ? 'DENIED' : 'ADMIN_TOGGLE'} floor={e.floor}
                    </div>
                  </div>
                );
              })}
              <div className="flex items-center gap-1 mt-1">
                <span style={{ color: 'var(--accent-bright)' }}>$</span>
                <span className="inline-block w-1.5 h-3.5 ml-1" style={{ background: 'var(--accent-bright)', animation: 'pulse-dot 1s infinite' }} />
              </div>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card className="p-5 fade-up fade-up-delay-1">
            <h3 className="font-medium mb-4">Live feed</h3>
            <div className="max-h-96 overflow-y-auto -mx-2">
              {events.slice(0, 10).map((e) => <EventRow key={e.id} event={e} compact />)}
            </div>
          </Card>

          <Card className="p-5 fade-up fade-up-delay-2">
            <h3 className="font-medium mb-3">System health</h3>
            <div className="space-y-3 text-sm">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>Devices online</span>
                  <span className="font-mono">{devices.filter(d => d.status === 'online').length}/{devices.length}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--elevated)' }}>
                  <div className="h-full rounded-full" style={{ width: `${devices.filter(d => d.status === 'online').length / devices.length * 100}%`, background: 'var(--success)' }} />
                </div>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs" style={{ color: 'var(--text-muted)' }}>MQTT connected</span>
                  <span className="font-mono">{devices.filter(d => d.mqtt).length}/{devices.length}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'var(--elevated)' }}>
                  <div className="h-full rounded-full" style={{ width: `${devices.filter(d => d.mqtt).length / devices.length * 100}%`, background: 'var(--info)' }} />
                </div>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// PAGE: SETTINGS
// ============================================================================
const SettingsPage = ({ user }) => {
  const [tab, setTab] = useState('profile');

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'security', label: 'Security', icon: Lock },
    { id: 'network', label: 'Network', icon: Wifi },
    { id: 'mqtt', label: 'MQTT', icon: Radio },
    { id: 'api', label: 'API keys', icon: Terminal },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <PageHeader title="Settings" subtitle="Manage your account and deployment configuration" />

      <div className="flex gap-1 mb-6 overflow-x-auto border-b -mx-5 px-5 fade-up" style={{ borderColor: 'var(--border)' }}>
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className="relative flex items-center gap-2 px-4 h-11 text-sm font-medium whitespace-nowrap transition-colors"
            style={{ color: tab === t.id ? 'var(--text)' : 'var(--text-muted)' }}
          >
            <t.icon size={14} />
            {t.label}
            {tab === t.id && <div className="absolute bottom-0 left-0 right-0 h-0.5" style={{ background: 'var(--accent)' }} />}
          </button>
        ))}
      </div>

      <div className="fade-up fade-up-delay-1">
        {tab === 'profile' && <ProfileSettings user={user} />}
        {tab === 'security' && <SecuritySettings />}
        {tab === 'network' && <NetworkSettings />}
        {tab === 'mqtt' && <MqttSettings />}
        {tab === 'api' && <ApiKeysSettings />}
      </div>
    </div>
  );
};

const SettingSection = ({ title, description, children, actions }) => (
  <Card className="mb-4">
    <div className="p-5 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
        <div>
          <h3 className="font-medium">{title}</h3>
          {description && <p className="text-sm mt-1" style={{ color: 'var(--text-dim)' }}>{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  </Card>
);

const SettingRow = ({ label, children, description }) => (
  <div className="grid sm:grid-cols-[200px_1fr] gap-2 sm:gap-5 py-4 border-b last:border-0" style={{ borderColor: 'var(--border)' }}>
    <div className="text-sm">
      <div className="font-medium">{label}</div>
      {description && <div className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{description}</div>}
    </div>
    <div>{children}</div>
  </div>
);

const ProfileSettings = ({ user }) => (
  <>
    <SettingSection title="Profile" description="How you appear across the SENTRA console.">
      <div className="flex items-center gap-4 pb-5 border-b" style={{ borderColor: 'var(--border)' }}>
        <div className="w-16 h-16 rounded-full flex items-center justify-center text-lg font-semibold" style={{ background: 'var(--elevated)', border: '1px solid var(--border-strong)' }}>
          {user.avatar}
        </div>
        <div>
          <div className="font-medium">{user.name}</div>
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{user.email}</div>
          <Button variant="outline" size="sm" className="mt-2"><Upload size={12} />Change photo</Button>
        </div>
      </div>
      <SettingRow label="Full name">
        <Input defaultValue={user.name} />
      </SettingRow>
      <SettingRow label="Email">
        <Input type="email" defaultValue={user.email} />
      </SettingRow>
      <SettingRow label="Organization">
        <Input defaultValue={user.org} />
      </SettingRow>
      <SettingRow label="Time zone">
        <Input defaultValue="Asia/Dhaka (UTC+06:00)" />
      </SettingRow>
      <div className="pt-5 flex justify-end gap-2">
        <Button variant="ghost">Cancel</Button>
        <Button variant="primary">Save changes</Button>
      </div>
    </SettingSection>
  </>
);

const SecuritySettings = () => (
  <>
    <SettingSection title="Password" description="Last changed 14 days ago.">
      <SettingRow label="Current password">
        <Input type="password" defaultValue="••••••••" />
      </SettingRow>
      <SettingRow label="New password">
        <Input type="password" placeholder="At least 10 characters" />
      </SettingRow>
      <SettingRow label="Confirm new password">
        <Input type="password" placeholder="Repeat new password" />
      </SettingRow>
      <div className="pt-5 flex justify-end gap-2">
        <Button variant="primary">Update password</Button>
      </div>
    </SettingSection>

    <SettingSection title="Two-factor authentication" description="Add an extra layer of security to your account.">
      <Toggle checked={true} onChange={() => {}} label="Authenticator app" description="Required to sign in. Active since March 2026." />
    </SettingSection>

    <SettingSection title="Sessions" description="Devices currently signed into your account.">
      <div className="space-y-2">
        {[
          { device: 'Chrome · macOS', loc: 'Dhaka, Bangladesh', ip: '103.220.xxx.xx', active: true, when: 'Active now' },
          { device: 'Safari · iPhone', loc: 'Dhaka, Bangladesh', ip: '103.220.xxx.xx', active: false, when: '2h ago' },
        ].map((s, i) => (
          <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--elevated)' }}>
            <div className="flex items-center gap-3">
              <StatusDot status={s.active ? 'online' : 'offline'} />
              <div>
                <div className="text-sm font-medium">{s.device} {s.active && <Badge tone="accent" className="ml-2">This device</Badge>}</div>
                <div className="text-xs font-mono mt-0.5" style={{ color: 'var(--text-muted)' }}>{s.loc} · {s.ip} · {s.when}</div>
              </div>
            </div>
            {!s.active && <button className="text-xs" style={{ color: 'var(--danger)' }}>Revoke</button>}
          </div>
        ))}
      </div>
    </SettingSection>
  </>
);

const NetworkSettings = () => (
  <>
    <SettingSection title="Ethernet" description="Primary network interface via the onboard W5500.">
      <SettingRow label="Connection mode">
        <div className="flex items-center gap-3">
          <select className="h-10 px-3 pr-8 text-sm rounded-lg focus-ring" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }} defaultValue="dhcp">
            <option value="dhcp">DHCP (automatic)</option>
            <option value="static">Static IP</option>
          </select>
        </div>
      </SettingRow>
      <SettingRow label="Fallback static IP" description="Used if DHCP does not respond within 5 seconds.">
        <div className="grid grid-cols-4 gap-2 max-w-md">
          {[192, 168, 1, 77].map((n, i) => <Input key={i} defaultValue={n} className="font-mono text-center" />)}
        </div>
      </SettingRow>
      <SettingRow label="Gateway">
        <div className="grid grid-cols-4 gap-2 max-w-md">
          {[192, 168, 1, 1].map((n, i) => <Input key={i} defaultValue={n} className="font-mono text-center" />)}
        </div>
      </SettingRow>
    </SettingSection>

    <SettingSection title="WiFi access point fallback" description="Device broadcasts its own WiFi when Ethernet is unavailable.">
      <SettingRow label="Enable fallback">
        <Toggle checked={true} onChange={() => {}} label="" />
      </SettingRow>
      <SettingRow label="SSID prefix">
        <Input defaultValue="SENTRA-" className="font-mono max-w-md" />
      </SettingRow>
      <SettingRow label="Password" description="Minimum 8 characters. Changes apply on next boot.">
        <Input type="password" defaultValue="sentra1234" className="font-mono max-w-md" />
      </SettingRow>
      <SettingRow label="Channel">
        <select className="h-10 px-3 pr-8 text-sm rounded-lg focus-ring" style={{ background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--text)' }} defaultValue="6">
          <option value="1">1</option><option value="6">6 (default)</option><option value="11">11</option>
        </select>
      </SettingRow>
    </SettingSection>
  </>
);

const MqttSettings = () => (
  <>
    <SettingSection
      title="MQTT broker"
      description="Remote telemetry and command bus. Leave host empty to disable."
      actions={<Badge tone="success"><CheckCircle2 size={10} />3 connected</Badge>}
    >
      <SettingRow label="Host">
        <Input defaultValue="mqtt.ratsbd.com" className="font-mono max-w-md" />
      </SettingRow>
      <SettingRow label="Port">
        <Input type="number" defaultValue="1883" className="font-mono max-w-[100px]" />
      </SettingRow>
      <SettingRow label="Username">
        <Input defaultValue="lyceum" className="font-mono max-w-md" />
      </SettingRow>
      <SettingRow label="Password">
        <Input type="password" defaultValue="••••••••••" className="font-mono max-w-md" />
      </SettingRow>
      <SettingRow label="Topic prefix" description="Topics derived: <prefix>/<device_id>/status, /event, /cmd/#">
        <Input defaultValue="sentra" className="font-mono max-w-md" />
      </SettingRow>
      <div className="pt-5 flex justify-end gap-2">
        <Button variant="outline"><RefreshCw size={14} />Test connection</Button>
        <Button variant="primary">Save</Button>
      </div>
    </SettingSection>
  </>
);

const ApiKeysSettings = () => (
  <SettingSection
    title="API keys"
    description="For programmatic access to the SENTRA REST API."
    actions={<Button variant="primary" size="sm"><Plus size={12} />Generate key</Button>}
  >
    <div className="space-y-2">
      {[
        { name: 'CI / deployment', key: 'sk_live_...4f7a', created: '2026-03-18', lastUsed: '2h ago' },
        { name: 'Grafana dashboard', key: 'sk_live_...9b2c', created: '2026-02-05', lastUsed: '5min ago' },
        { name: 'Mobile app', key: 'sk_live_...e810', created: '2026-01-12', lastUsed: '1d ago' },
      ].map((k, i) => (
        <div key={i} className="flex items-center justify-between p-3 rounded-lg" style={{ background: 'var(--elevated)' }}>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-medium truncate">{k.name}</div>
            <div className="font-mono text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>{k.key}</div>
          </div>
          <div className="flex items-center gap-3 ml-4 shrink-0">
            <div className="text-xs text-right hidden sm:block" style={{ color: 'var(--text-muted)' }}>
              <div>Created {k.created}</div>
              <div>Last used {k.lastUsed}</div>
            </div>
            <button className="p-2 rounded hover:bg-[var(--surface)]" style={{ color: 'var(--text-muted)' }}><Copy size={14} /></button>
            <button className="p-2 rounded hover:bg-[var(--surface)]" style={{ color: 'var(--danger)' }}><Trash2 size={14} /></button>
          </div>
        </div>
      ))}
    </div>
  </SettingSection>
);

// ============================================================================
// MAIN APP
// ============================================================================
export default function SentraDashboard() {
  const [authenticated, setAuthenticated] = useState(false);
  const [authPage, setAuthPage] = useState('signin');
  const [currentPage, setCurrentPage] = useState('overview');
  const [selectedDeviceId, setSelectedDeviceId] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [devices] = useState(() => seedDevices());
  const [cards, setCards] = useState(() => seedCards());
  const [events, setEvents] = useState(() => seedEvents(seedCards(), seedDevices()));

  // Simulate live events trickling in when signed in
  useEffect(() => {
    if (!authenticated) return;
    const id = setInterval(() => {
      const card = randomPick(cards);
      const device = randomPick(devices.filter((d) => d.status === 'online'));
      const kind = randomPick(EVENT_KINDS);
      const newEvent = {
        id: `evt-live-${Date.now()}`,
        ts: Date.now(),
        kind,
        uid: card.uid,
        name: card.name,
        device: device.id,
        deviceLabel: device.label,
        floor: randomPick(card.floors),
      };
      setEvents((prev) => [newEvent, ...prev].slice(0, 500));
    }, 9000);
    return () => clearInterval(id);
  }, [authenticated, cards, devices]);

  const handleNav = (page, subId) => {
    setCurrentPage(page);
    if (page === 'devices' && subId) setSelectedDeviceId(subId);
    else if (page !== 'devices') setSelectedDeviceId(null);
  };

  if (!authenticated) {
    return (
      <>
        <GlobalStyles />
        {authPage === 'signin' && <SignInPage onAuth={() => setAuthenticated(true)} onNav={setAuthPage} />}
        {authPage === 'signup' && <SignUpPage onAuth={() => setAuthenticated(true)} onNav={setAuthPage} />}
        {authPage === 'forgot' && <ForgotPage onNav={setAuthPage} />}
      </>
    );
  }

  const pageTitle = NAV.find((n) => n.id === currentPage)?.label || 'SENTRA';

  return (
    <>
      <GlobalStyles />
      <div className="flex" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        <Sidebar
          current={currentPage}
          onNav={handleNav}
          onSignOut={() => setAuthenticated(false)}
          user={MOCK_USER}
          collapsed={sidebarCollapsed}
          onToggle={() => setSidebarCollapsed(!sidebarCollapsed)}
        />
        <main className="flex-1 min-w-0 flex flex-col">
          <MobileTopBar user={MOCK_USER} title={pageTitle} onSignOut={() => setAuthenticated(false)} />

          {/* Desktop top bar */}
          <div className="hidden md:flex items-center justify-between h-16 px-6 border-b sticky top-0 z-20" style={{ background: 'rgba(9,9,11,0.8)', backdropFilter: 'blur(12px)', borderColor: 'var(--border)' }}>
            <div className="flex items-center gap-3">
              <h2 className="font-medium">{pageTitle}</h2>
              <div className="text-xs font-mono flex items-center gap-2" style={{ color: 'var(--text-muted)' }}>
                <span className="w-1 h-1 rounded-full" style={{ background: 'var(--text-muted)' }} />
                <span>{devices.filter(d => d.status === 'online').length} of {devices.length} devices online</span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button className="h-9 w-9 rounded-lg flex items-center justify-center relative hover:bg-[var(--elevated)]" style={{ color: 'var(--text-dim)' }}>
                <Bell size={16} />
                <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full" style={{ background: 'var(--danger)' }} />
              </button>
              <button className="h-9 w-9 rounded-lg flex items-center justify-center hover:bg-[var(--elevated)]" style={{ color: 'var(--text-dim)' }}>
                <HelpCircle size={16} />
              </button>
              <div className="h-6 w-px mx-1" style={{ background: 'var(--border)' }} />
              <div className="flex items-center gap-2 text-xs font-mono" style={{ color: 'var(--text-muted)' }}>
                <Clock size={12} />
                <LiveClock />
              </div>
            </div>
          </div>

          <div className="flex-1 p-4 sm:p-6 pb-24 md:pb-6">
            {currentPage === 'overview' && <OverviewPage devices={devices} cards={cards} events={events} onNav={handleNav} />}
            {currentPage === 'devices' && <DevicesPage devices={devices} selectedId={selectedDeviceId} onSelect={setSelectedDeviceId} onNav={handleNav} />}
            {currentPage === 'cards' && <CardsPage cards={cards} setCards={setCards} />}
            {currentPage === 'events' && <EventsPage events={events} devices={devices} />}
            {currentPage === 'live' && <LivePage devices={devices} events={events} />}
            {currentPage === 'settings' && <SettingsPage user={MOCK_USER} />}
          </div>
        </main>

        <MobileBottomNav current={currentPage} onNav={handleNav} />
      </div>
    </>
  );
}

const LiveClock = () => {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const i = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(i);
  }, []);
  return <span>{now.toLocaleTimeString('en-GB')}</span>;
};
