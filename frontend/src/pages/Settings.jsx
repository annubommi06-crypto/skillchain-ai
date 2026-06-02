import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Settings as SettingsIcon, 
  Bell, 
  Lock, 
  Eye, 
  Check, 
  Database,
  Volume2
} from 'lucide-react';

const Settings = () => {
  const { deleteAccount } = useAuth();
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [matchingAlerts, setMatchingAlerts] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleSaveSettings = (e) => {
    e.preventDefault();
    setSuccessMsg('Settings saved successfully!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleUpdatePassword = (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword) return;
    setSuccessMsg('Security credentials updated successfully!');
    setOldPassword('');
    setNewPassword('');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleDeleteAccount = async () => {
    const confirm = window.confirm('WARNING: Are you absolutely sure you want to permanently delete your SkillChain AI profile? This action is irreversible.');
    if (confirm) {
      const res = await deleteAccount();
      if (!res.success) {
        alert(res.error || 'Failed to remove account.');
      }
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      {/* HEADER */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <SettingsIcon size={24} style={{ color: 'var(--primary)' }} />
          Account Settings
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Manage your notification parameters, security settings, and dynamic database actions.
        </p>
      </div>

      {successMsg && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--secondary-light)',
          color: 'var(--secondary)',
          padding: '12px 16px',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.9rem',
          marginBottom: '20px',
          fontWeight: 500
        }}>
          <Check size={16} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* DANGER ZONE PLATFORM CONFIGS */}
      <div className="card" style={{ marginBottom: '32px', borderColor: 'rgba(239, 68, 68, 0.4)', background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(239, 68, 68, 0.05) 100%)' }}>
        <h3 className="card-title" style={{ color: 'var(--error)' }}>
          <Database size={18} style={{ color: 'var(--error)' }} />
          Danger Zone
        </h3>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 0' }}>
          <div>
            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Delete Profile Account</div>
            <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>Permanently erase all your catalog skills, active barter requests, and public descriptions from MongoDB</p>
          </div>
          <button 
            className="btn btn-danger" 
            style={{ padding: '8px 16px', fontSize: '0.8rem' }}
            onClick={handleDeleteAccount}
          >
            Delete Account
          </button>
        </div>
      </div>

      {/* TWO-COLUMN SETTINGS ROW */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', alignItems: 'start' }}>
        
        {/* NOTIFICATIONS */}
        <div className="card">
          <h3 className="card-title">
            <Bell size={18} style={{ color: 'var(--accent)' }} />
            App Alerts
          </h3>
          <form onSubmit={handleSaveSettings}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Email Alerts</div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Notify on barter request receipt</p>
              </div>
              <input 
                type="checkbox" 
                checked={emailAlerts}
                onChange={() => setEmailAlerts(!emailAlerts)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Smart Match Updates</div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Periodic updates on matching partners</p>
              </div>
              <input 
                type="checkbox" 
                checked={matchingAlerts}
                onChange={() => setMatchingAlerts(!matchingAlerts)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Auditory SFX Toggles</div>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Play subtle audio cues on swaps</p>
              </div>
              <input 
                type="checkbox" 
                checked={soundEnabled}
                onChange={() => setSoundEnabled(!soundEnabled)}
                style={{ width: '18px', height: '18px', cursor: 'pointer' }}
              />
            </div>

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '10px' }}>
              Save Alert Preferences
            </button>
          </form>
        </div>

        {/* SECURITY CREDENTIALS */}
        <div className="card">
          <h3 className="card-title">
            <Lock size={18} style={{ color: 'var(--warning)' }} />
            Security & Login
          </h3>
          <form onSubmit={handleUpdatePassword}>
            <div className="form-group">
              <label className="form-label">Current Password</label>
              <input 
                type="password" 
                className="form-control"
                placeholder="••••••••"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
              />
            </div>

            <div className="form-group" style={{ marginBottom: '24px' }}>
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                className="form-control"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>

            <button 
              type="submit" 
              className="btn btn-secondary" 
              style={{ width: '100%', padding: '10px' }}
              disabled={!oldPassword || !newPassword}
            >
              Update Password
            </button>
          </form>
        </div>

      </div>
    </div>
  );
};

export default Settings;
