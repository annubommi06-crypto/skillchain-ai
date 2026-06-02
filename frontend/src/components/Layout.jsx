import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { 
  LayoutDashboard, 
  Compass, 
  Users, 
  Repeat, 
  Settings, 
  User, 
  LogOut, 
  Search, 
  Bell, 
  Sun, 
  Moon, 
  Menu,
  CheckCircle,
  HelpCircle,
  BarChart3
} from 'lucide-react';

const Layout = ({ children }) => {
  const { user, logout, notifications, markNotificationsRead } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [showNotifications, setShowNotifications] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Skill Marketplace', path: '/marketplace', icon: Compass },
    { name: 'Community Network', path: '/community', icon: Users },
    { name: 'My Exchanges', path: '/exchanges', icon: Repeat },
    { name: 'Analytics', path: '/analytics', icon: BarChart3 },
    { name: 'Profile', path: '/profile', icon: User },
    { name: 'Settings', path: '/settings', icon: Settings },
  ];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/marketplace?search=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  const handleNotificationClick = () => {
    setShowNotifications(!showNotifications);
    if (!showNotifications) {
      markNotificationsRead();
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  if (!user) {
    return <div className="auth-layout-fallback">{children}</div>;
  }

  return (
    <div className="app-container">
      {/* SIDEBAR NAVIGATION */}
      <aside className="app-sidebar">
        <div className="sidebar-header">
          <div className="logo-icon">
            <Repeat size={18} />
          </div>
          <span className="logo-text">SkillChain AI</span>
        </div>
        
        <nav className="sidebar-menu">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link 
                key={item.name} 
                to={item.path} 
                className={`menu-item ${isActive ? 'active' : ''}`}
              >
                <Icon size={20} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-profile-widget" onClick={() => navigate('/profile')}>
            <img 
              src={user.profilePhoto} 
              alt={user.name} 
              className="profile-widget-avatar" 
            />
            <div className="profile-widget-info">
              <div className="profile-widget-name">{user.name}</div>
              <div className="profile-widget-email">{user.email}</div>
            </div>
          </div>
          
          <button 
            className="menu-item" 
            onClick={logout} 
            style={{ width: '100%', marginTop: '8px', border: 'none', background: 'none', cursor: 'pointer' }}
          >
            <LogOut size={20} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* MAIN WORKSPACE */}
      <div className="app-content">
        {/* TOP NAVBAR */}
        <header className="app-header">
          <form className="search-bar-container" onSubmit={handleSearchSubmit}>
            <Search size={18} className="search-icon" style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search skills, users, bio..." 
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </form>

          <div className="header-actions">
            {/* Theme Toggle Button */}
            <button className="icon-btn" onClick={toggleTheme} title="Toggle Theme">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Notifications panel toggle */}
            <div style={{ position: 'relative' }}>
              <button className="icon-btn" onClick={handleNotificationClick} title="Notifications">
                <Bell size={20} />
                {unreadCount > 0 && <span className="badge-dot"></span>}
              </button>

              {showNotifications && (
                <div className="notifications-dropdown" style={{
                  position: 'absolute',
                  top: '50px',
                  right: '0',
                  width: '320px',
                  background: 'var(--bg-card)',
                  border: '1px solid var(--border-color)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: '150',
                  padding: '16px',
                  maxHeight: '400px',
                  overflowY: 'auto'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                    <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>Notifications</h4>
                    {unreadCount > 0 && <span style={{ fontSize: '0.75rem', background: 'var(--primary-light)', color: 'var(--primary)', padding: '2px 8px', borderRadius: '10px', fontWeight: 600 }}>{unreadCount} new</span>}
                  </div>
                  {notifications.length === 0 ? (
                    <div style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.875rem' }}>No notifications yet.</div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {notifications.map(n => (
                        <div key={n.id} style={{ display: 'flex', gap: '10px', fontSize: '0.85rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px', opacity: n.read ? 0.7 : 1 }}>
                          <CheckCircle size={14} style={{ color: n.read ? 'var(--text-muted)' : 'var(--secondary)', flexShrink: 0, marginTop: '2px' }} />
                          <div>
                            <p style={{ color: 'var(--text-main)' }}>{n.message}</p>
                            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Just now</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Quick Helper Info */}
            <div style={{
              display: 'flex',
              alignItems: 'center',
              background: 'var(--primary-light)',
              padding: '6px 12px',
              borderRadius: 'var(--radius-xl)',
              gap: '6px',
              fontSize: '0.75rem',
              color: 'var(--primary)',
              fontWeight: 600
            }}>
              <span style={{ width: '6px', height: '6px', background: 'var(--secondary)', borderRadius: '50%' }}></span>
              MongoDB Core Online
            </div>
          </div>
        </header>

        {/* Dynamic page components content */}
        <main className="page-wrapper">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
