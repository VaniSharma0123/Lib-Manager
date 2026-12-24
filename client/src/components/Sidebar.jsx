import {
  LayoutDashboard, BookOpen, Users, LibraryBig, Tags, ArrowLeftRight,
  Settings, LogOut, UserRound, ChevronDown
} from 'lucide-react';
import { useState } from 'react';

const primaryItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'authors', label: 'Authors', icon: LibraryBig },
  { id: 'genres', label: 'Genres', icon: Tags },
  { id: 'borrowals', label: 'Borrowals', icon: ArrowLeftRight },
  { id: 'users', label: 'Users', icon: Users }
];

export default function Sidebar({ active, onNavigate, role, currentUser, onLogout, onViewProfile }) {
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const initials = currentUser?.name
    ?.split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase() || 'AM';
  const items = role === 'member'
    ? primaryItems.filter((item) => ['dashboard', 'books', 'authors', 'genres', 'borrowals'].includes(item.id))
    : primaryItems;
  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brand-mark"><LibraryBig size={21} strokeWidth={2.2} /></div>
        <span>Lib-Manager</span>
      </div>
      <nav className="nav-list" aria-label="Main navigation">
        {items.map(({ id, label, icon: Icon }) => (
          <button key={id} className={`nav-item ${active === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
            <Icon size={19} />
            <span>{label}</span>
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <button className={`nav-item ${active === 'settings' ? 'active' : ''}`} onClick={() => onNavigate('settings')}><Settings size={19} /><span>Settings</span></button>
        <button className="nav-item" onClick={onLogout}><LogOut size={19} /><span>Log out</span></button>
        <div className="profile">
          <div className="avatar">{initials}</div>
          <div><strong>{currentUser?.name || 'Alex Morgan'}</strong><small>{role === 'librarian' ? 'Librarian' : 'Member'}{currentUser?.isDemo ? ' (Demo)' : ''}</small></div>
          <button className="profile-more" aria-label="Profile menu" aria-expanded={profileMenuOpen} onClick={() => setProfileMenuOpen((open) => !open)}><ChevronDown size={16} /></button>
          {profileMenuOpen && <div className="profile-menu">
            <button onClick={() => { setProfileMenuOpen(false); onViewProfile(); }}><UserRound size={15} /> View profile</button>
            <button onClick={() => { setProfileMenuOpen(false); onNavigate('settings'); }}><Settings size={15} /> Settings</button>
            <button onClick={() => { setProfileMenuOpen(false); onLogout(); }}><LogOut size={15} /> Log out</button>
          </div>}
        </div>
      </div>
    </aside>
  );
}
