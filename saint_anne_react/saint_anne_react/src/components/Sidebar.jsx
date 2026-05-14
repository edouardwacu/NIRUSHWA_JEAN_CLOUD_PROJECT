import { useAuth } from '../hooks/useAuth';

const navItems = [
  { key: 'dashboard', label: 'Dashboard', group: 'Overview',
    icon: <><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></> },
  { key: 'products',  label: 'Products',  group: 'Inventory',
    icon: <><path d="M20.59 13.41l-7.17 7.17a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></> },
  { key: 'stockin',   label: 'Stock In',  group: 'Inventory',
    icon: <><polyline points="8 17 12 21 16 17"/><line x1="12" y1="12" x2="12" y2="21"/><path d="M20.88 18.09A5 5 0 0018 9h-1.26A8 8 0 103 16.29"/></> },
  { key: 'stockout',  label: 'Stock Out', group: 'Inventory',
    icon: <><polyline points="8 7 12 3 16 7"/><line x1="12" y1="21" x2="12" y2="3"/><path d="M20.88 18.09A5 5 0 0018 9h-1.26A8 8 0 103 16.29"/></> },
  { key: 'reports',   label: 'Reports',   group: 'Analytics',
    icon: <><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></> },
];

export default function Sidebar({ page, setPage }) {
  const { user, logout } = useAuth();
  const name = user?.full_name || 'User';
  const initials = name.split(' ').map(w => w[0]).join('').substring(0, 2).toUpperCase();

  const groups = [...new Set(navItems.map(n => n.group))];

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon">
          <svg viewBox="0 0 24 24"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
        </div>
        <div className="sidebar-brand-text">
          <strong>Saint Anne</strong>
          <span>Stock System</span>
        </div>
      </div>

      {groups.map(group => (
        <div className="nav-section" key={group}>
          <div className="nav-label">{group}</div>
          {navItems.filter(n => n.group === group).map(n => (
            <button
              key={n.key}
              className={`nav-item${page === n.key ? ' active' : ''}`}
              onClick={() => setPage(n.key)}
            >
              <svg viewBox="0 0 24 24" strokeLinecap="round" strokeLinejoin="round">{n.icon}</svg>
              {n.label}
            </button>
          ))}
        </div>
      ))}

      <div className="sidebar-user">
        <div className="user-avatar">{initials}</div>
        <div className="user-info">
          <strong>{name}</strong>
          <span>Kitchen Chief</span>
        </div>
        <button className="logout-btn" onClick={logout} title="Logout">
          <svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
        </button>
      </div>
    </aside>
  );
}
