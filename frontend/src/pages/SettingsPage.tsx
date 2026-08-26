import { useState } from 'react';
import { useTheme } from '@/components/ThemeProvider';
import {
  User,
  Palette,
  Bell,
  Brain,
  Shield,
  Lock,
  CreditCard,
  ChevronRight,
} from 'lucide-react';

type SettingsSection =
  | 'profile'
  | 'appearance'
  | 'notifications'
  | 'ai'
  | 'privacy'
  | 'security'
  | 'account';

const SECTIONS: { key: SettingsSection; label: string; icon: React.ReactNode; description: string }[] = [
  { key: 'profile',       label: 'Profile',           icon: <User size={16} />,    description: 'Name, email, avatar' },
  { key: 'appearance',    label: 'Appearance',         icon: <Palette size={16} />, description: 'Theme and display' },
  { key: 'notifications', label: 'Notifications',      icon: <Bell size={16} />,    description: 'Alerts and updates' },
  { key: 'ai',            label: 'AI Preferences',     icon: <Brain size={16} />,   description: 'Response style and model' },
  { key: 'privacy',       label: 'Privacy & Data',     icon: <Shield size={16} />,  description: 'Data handling' },
  { key: 'security',      label: 'Security',           icon: <Lock size={16} />,    description: 'Password, 2FA' },
  { key: 'account',       label: 'Account',            icon: <CreditCard size={16} />, description: 'Plan and billing' },
];

function SettingRow({ label, description, control }: { label: string; description?: string; control: React.ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 24,
        padding: '16px 0',
        borderBottom: '1px solid var(--border)',
      }}
    >
      <div>
        <p style={{ fontSize: 14, fontWeight: 500, margin: '0 0 2px' }}>{label}</p>
        {description && <p style={{ fontSize: 12, color: 'var(--foreground-muted)', margin: 0 }}>{description}</p>}
      </div>
      {control}
    </div>
  );
}

function ToggleSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      style={{
        width: 40,
        height: 22,
        borderRadius: 999,
        border: 'none',
        background: checked ? 'var(--accent-1)' : 'var(--border-strong)',
        cursor: 'pointer',
        position: 'relative',
        transition: 'background 0.2s',
        flexShrink: 0,
        padding: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: 3,
          left: checked ? 21 : 3,
          width: 16,
          height: 16,
          borderRadius: '50%',
          background: 'white',
          boxShadow: '0 1px 4px rgba(0,0,0,0.2)',
          transition: 'left 0.2s',
        }}
      />
    </button>
  );
}

// Section content
function ProfileSection() {
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>Profile</h2>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 32 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: '50%',
            background: 'var(--accent-4)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 24,
            fontWeight: 700,
            color: 'var(--accent-1)',
            border: '2px solid var(--border)',
          }}
        >
          A
        </div>
        <div>
          <p style={{ fontSize: 15, fontWeight: 600, margin: '0 0 2px' }}>Amith</p>
          <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>amith@company.com</p>
        </div>
      </div>
      <SettingRow label="Display name" description="Shown throughout the application" control={
        <input defaultValue="Amith" style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'transparent', fontSize: 14, fontFamily: 'inherit', color: 'var(--foreground)', width: 200, transition: 'border-color 0.2s' }} />
      } />
      <SettingRow label="Email" description="Your account email address" control={
        <input defaultValue="amith@company.com" disabled style={{ padding: '7px 12px', borderRadius: 8, border: '1px solid var(--border)', background: 'var(--muted)', fontSize: 14, fontFamily: 'inherit', color: 'var(--foreground-muted)', width: 200 }} />
      } />
    </div>
  );
}

function AppearanceSection() {
  const [density, setDensity] = useState<'comfortable' | 'compact'>('comfortable');
  const { theme, setTheme } = useTheme();
  
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>Appearance</h2>
      <SettingRow label="Theme" description="Light mode is default" control={
        <div style={{ display: 'flex', gap: 6 }}>
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button 
              key={t} 
              onClick={() => setTheme(t)}
              style={{
                padding: '6px 14px', borderRadius: 8,
                border: `1px solid ${theme === t ? 'var(--accent-3)' : 'var(--border)'}`,
                background: theme === t ? 'var(--accent-4)' : 'transparent',
                color: theme === t ? 'var(--accent-1)' : 'var(--foreground-muted)',
                fontSize: 13, fontWeight: theme === t ? 600 : 400,
                cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize'
              }}
            >
              {t}
            </button>
          ))}
        </div>
      } />
      <SettingRow label="Density" description="Interface spacing" control={
        <div style={{ display: 'flex', gap: 6 }}>
          {(['comfortable', 'compact'] as const).map((d) => (
            <button key={d} onClick={() => setDensity(d)} style={{
              padding: '6px 14px', borderRadius: 8,
              border: `1px solid ${density === d ? 'var(--accent-3)' : 'var(--border)'}`,
              background: density === d ? 'var(--accent-4)' : 'transparent',
              color: density === d ? 'var(--accent-1)' : 'var(--foreground-muted)',
              fontSize: 13, fontWeight: density === d ? 600 : 400,
              cursor: 'pointer', fontFamily: 'inherit', textTransform: 'capitalize',
            }}>{d}</button>
          ))}
        </div>
      } />
    </div>
  );
}

function NotificationsSection() {
  const [state, setState] = useState({ email: true, activity: false, updates: true });
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>Notifications</h2>
      <SettingRow label="Email notifications" description="Receive summaries and alerts via email" control={
        <ToggleSwitch checked={state.email} onChange={(v) => setState((s) => ({ ...s, email: v }))} />
      } />
      <SettingRow label="Activity digest" description="Weekly summary of knowledge base activity" control={
        <ToggleSwitch checked={state.activity} onChange={(v) => setState((s) => ({ ...s, activity: v }))} />
      } />
      <SettingRow label="Product updates" description="New features and improvements" control={
        <ToggleSwitch checked={state.updates} onChange={(v) => setState((s) => ({ ...s, updates: v }))} />
      } />
    </div>
  );
}

function AISection() {
  const [state, setState] = useState({ verbose: false, citations: true });
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>AI Preferences</h2>
      <SettingRow label="Verbose responses" description="Longer, more detailed answers" control={
        <ToggleSwitch checked={state.verbose} onChange={(v) => setState((s) => ({ ...s, verbose: v }))} />
      } />
      <SettingRow label="Always show citations" description="Display source references in every response" control={
        <ToggleSwitch checked={state.citations} onChange={(v) => setState((s) => ({ ...s, citations: v }))} />
      } />
    </div>
  );
}

function PrivacySection() {
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>Privacy & Data</h2>
      <div style={{ padding: '20px 24px', borderRadius: 12, border: '1px solid transparent', background: 'var(--muted)', marginBottom: 24 }}>
        <p style={{ fontSize: 13, color: 'var(--foreground)', margin: '0 0 8px', fontWeight: 500 }}>
          Your data stays within your organisation
        </p>
        <p style={{ fontSize: 13, color: 'var(--foreground-muted)', margin: 0 }}>
          Documents you upload are processed and stored securely. They are only accessible to members of your workspace.
        </p>
      </div>
      <SettingRow label="Delete all conversations" description="Permanently removes your chat history" control={
        <button style={{ padding: '7px 16px', borderRadius: 8, border: '1px solid var(--border)', background: 'none', cursor: 'pointer', fontSize: 13, color: 'var(--destructive)', fontFamily: 'inherit', fontWeight: 500 }}>
          Delete
        </button>
      } />
    </div>
  );
}

function PlaceholderSection({ title }: { title: string }) {
  return (
    <div>
      <h2 style={{ fontSize: 18, fontWeight: 700, margin: '0 0 24px', letterSpacing: '-0.02em' }}>{title}</h2>
      <div style={{ padding: '40px', borderRadius: 12, border: 'none', background: 'var(--muted)', textAlign: 'center', color: 'var(--foreground-muted)', fontSize: 14 }}>
        Coming soon
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [activeSection, setActiveSection] = useState<SettingsSection>('profile');

  const renderContent = () => {
    switch (activeSection) {
      case 'profile':       return <ProfileSection />;
      case 'appearance':    return <AppearanceSection />;
      case 'notifications': return <NotificationsSection />;
      case 'ai':            return <AISection />;
      case 'privacy':       return <PrivacySection />;
      case 'security':      return <PlaceholderSection title="Security" />;
      case 'account':       return <PlaceholderSection title="Account" />;
    }
  };

  return (
    <div style={{ height: '100%', overflowY: 'auto' }}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '48px 24px' }}>
        <h1 style={{ fontSize: 26, fontWeight: 700, margin: '0 0 36px', letterSpacing: '-0.025em' }}>Settings</h1>

        <div style={{ display: 'grid', gridTemplateColumns: '220px 1fr', gap: 32 }}>
          {/* Sidebar */}
          <nav aria-label="Settings sections">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              {SECTIONS.map((s) => {
                const isActive = activeSection === s.key;
                return (
                  <button
                    key={s.key}
                    onClick={() => setActiveSection(s.key)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '10px 12px',
                      borderRadius: 10,
                      border: 'none',
                      background: isActive ? 'var(--accent-4)' : 'transparent',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'inherit',
                      transition: 'all 0.12s',
                    }}
                    onMouseEnter={(e) => { if (!isActive) e.currentTarget.style.background = 'var(--muted)'; }}
                    onMouseLeave={(e) => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: isActive ? 'var(--accent-1)' : 'var(--foreground-muted)' }}>{s.icon}</span>
                      <span style={{ fontSize: 14, fontWeight: isActive ? 600 : 400, color: isActive ? 'var(--accent-1)' : 'var(--foreground)' }}>
                        {s.label}
                      </span>
                    </div>
                    {isActive && <ChevronRight size={14} color="var(--accent-2)" />}
                  </button>
                );
              })}
            </div>
          </nav>

          {/* Content */}
          <div
            style={{
              padding: '0 12px',
            }}
          >
            {renderContent()}
          </div>
        </div>
      </div>
    </div>
  );
}
