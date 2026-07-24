import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  Bot,
  FileText,
  Inbox,
  LayoutTemplate,
  LogOut,
  Menu,
  Package,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';

const navigationItems = [
  { to: '/', label: 'Dashboard', icon: BarChart3 },
  { to: '/emails', label: 'Emails', icon: Inbox },
  { to: '/orders', label: 'Orders', icon: Package },
  { to: '/chat', label: 'AI Chat', icon: Bot },
  { to: '/knowledge', label: 'Knowledge Base', icon: FileText },
  { to: '/templates', label: 'Prompt Templates', icon: LayoutTemplate },
  { to: '/settings', label: 'Settings', icon: Settings },
];

type LayoutProps = {
  children: ReactNode;
};

export function Layout({ children }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();

  function signOut() {
    localStorage.clear();
    navigate('/login');
  }

  return (
    <div className="shell">
      <aside className={isSidebarOpen ? 'sidebar open' : 'sidebar'}>
        <div className="brand">
          <span>
            <Sparkles size={19} />
          </span>
          MailPilot <b>AI</b>
          <button className="close" onClick={() => setIsSidebarOpen(false)}>
            <X />
          </button>
        </div>

        <nav>
          {navigationItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setIsSidebarOpen(false)}
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="status">
            <i />
            Local AI online
          </div>
          <button className="logout" onClick={signOut}>
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      <main>
        <header>
          <button className="menu" onClick={() => setIsSidebarOpen(true)}>
            <Menu />
          </button>
          <div>
            <small>AI EMAIL AUTOMATION</small>
            <strong>Good to see you</strong>
          </div>
          <div className="avatar">DU</div>
        </header>

        <div className="content">{children}</div>
      </main>
    </div>
  );
}

type PageTitleProps = {
  title: string;
  subtitle: string;
  action?: ReactNode;
};

export function PageTitle({ title, subtitle, action }: PageTitleProps) {
  return (
    <div className="page-title">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action}
    </div>
  );
}

export function Loading() {
  return (
    <div className="loading">
      <Sparkles /> Loading workspace…
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="empty">{children}</div>;
}
