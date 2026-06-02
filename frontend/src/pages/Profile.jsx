import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  User as UserIcon, 
  Mail, 
  FileText, 
  Plus, 
  X, 
  Check, 
  Edit2, 
  Camera,
  Star
} from 'lucide-react';

const Profile = () => {
  const { user, updateProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [profilePhoto, setProfilePhoto] = useState(user?.profilePhoto || '');
  const [teachInput, setTeachInput] = useState('');
  const [learnInput, setLearnInput] = useState('');
  const [skillsTeach, setSkillsTeach] = useState(user?.skillsTeach || []);
  const [skillsLearn, setSkillsLearn] = useState(user?.skillsLearn || []);
  const [isEditing, setIsEditing] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  if (!user) return null;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    
    const result = await updateProfile({
      name,
      bio,
      profilePhoto,
      skillsTeach,
      skillsLearn
    });

    if (result.success) {
      setIsEditing(false);
      setStatusMessage('Profile updated successfully!');
      setTimeout(() => setStatusMessage(''), 3000);
    } else {
      setStatusMessage('Failed to save profile updates.');
    }
  };

  const handleAddTeach = (e) => {
    e.preventDefault();
    if (teachInput.trim() && !skillsTeach.includes(teachInput.trim())) {
      const updated = [...skillsTeach, teachInput.trim()];
      setSkillsTeach(updated);
      setTeachInput('');
      if (!isEditing) {
        updateProfile({ skillsTeach: updated });
      }
    }
  };

  const handleRemoveTeach = (skill) => {
    const updated = skillsTeach.filter(s => s !== skill);
    setSkillsTeach(updated);
    if (!isEditing) {
      updateProfile({ skillsTeach: updated });
    }
  };

  const handleAddLearn = (e) => {
    e.preventDefault();
    if (learnInput.trim() && !skillsLearn.includes(learnInput.trim())) {
      const updated = [...skillsLearn, learnInput.trim()];
      setSkillsLearn(updated);
      setLearnInput('');
      if (!isEditing) {
        updateProfile({ skillsLearn: updated });
      }
    }
  };

  const handleRemoveLearn = (skill) => {
    const updated = skillsLearn.filter(s => s !== skill);
    setSkillsLearn(updated);
    if (!isEditing) {
      updateProfile({ skillsLearn: updated });
    }
  };

  return (
    <div style={{ maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '24px' }}>My Learning Profile</h1>

      {statusMessage && (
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
          <span>{statusMessage}</span>
        </div>
      )}

      {/* CORE INFO CARD */}
      <div className="card" style={{ padding: '32px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '20px' }}>
          
          <div style={{ display: 'flex', gap: '24px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative' }}>
              <img 
                src={profilePhoto} 
                alt={user.name} 
                style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover', border: '3px solid var(--border-color)' }} 
              />
              {isEditing && (
                <button 
                  style={{
                    position: 'absolute',
                    bottom: '0',
                    right: '0',
                    width: '32px',
                    height: '32px',
                    borderRadius: '50%',
                    background: 'var(--primary)',
                    color: 'white',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    border: '2px solid var(--bg-card)',
                    cursor: 'pointer'
                  }}
                  onClick={() => {
                    const url = prompt('Enter a new profile image URL:', profilePhoto);
                    if (url) setProfilePhoto(url);
                  }}
                  type="button"
                >
                  <Camera size={14} />
                </button>
              )}
            </div>

            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '4px' }}>{user.name}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '8px' }}>
                <Mail size={14} />
                <span>{user.email}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--warning)', fontWeight: 600, fontSize: '0.85rem' }}>
                <Star size={14} fill="var(--warning)" />
                <span>⭐ {user.rating.toFixed(1)} Community rating</span>
              </div>
            </div>
          </div>

          {!isEditing && (
            <button className="btn btn-secondary" onClick={() => setIsEditing(true)}>
              <Edit2 size={16} /> Edit Profile
            </button>
          )}
        </div>

        {/* BIO EDITOR */}
        <div style={{ marginTop: '24px', borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          {isEditing ? (
            <form onSubmit={handleSaveProfile}>
              <div className="form-group">
                <label className="form-label">Full Name</label>
                <input 
                  type="text" 
                  className="form-control"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label className="form-label">About Me (Bio)</label>
                <textarea 
                  className="form-control"
                  rows={4}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end', marginTop: '16px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => {
                  setName(user.name);
                  setBio(user.bio);
                  setProfilePhoto(user.profilePhoto);
                  setIsEditing(false);
                }}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Changes</button>
              </div>
            </form>
          ) : (
            <div>
              <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, marginBottom: '8px' }}>About Me</h4>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: 1.6 }}>{user.bio}</p>
            </div>
          )}
        </div>
      </div>

      {/* SKILL MANAGEMENT ROW */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', alignItems: 'start' }}>
        {/* MANAGE TEACH */}
        <div className="card">
          <h3 className="card-title">Skills I Can Teach</h3>
          <form onSubmit={handleAddTeach} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input 
              type="text" 
              placeholder="Add skill to teach..." 
              className="form-control"
              value={teachInput}
              onChange={(e) => setTeachInput(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary" style={{ padding: '10px' }}>
              <Plus size={18} />
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {skillsTeach.length === 0 ? (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No teach tags. Add some above.</span>
            ) : (
              skillsTeach.map(s => (
                <span key={s} className="badge badge-teach" style={{ textTransform: 'none', padding: '6px 10px', fontSize: '0.8rem', gap: '6px' }}>
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveTeach(s)} />
                </span>
              ))
            )}
          </div>
        </div>

        {/* MANAGE LEARN */}
        <div className="card">
          <h3 className="card-title">Skills I Want to Learn</h3>
          <form onSubmit={handleAddLearn} style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input 
              type="text" 
              placeholder="Add skill to learn..." 
              className="form-control"
              value={learnInput}
              onChange={(e) => setLearnInput(e.target.value)}
            />
            <button type="submit" className="btn btn-secondary" style={{ padding: '10px' }}>
              <Plus size={18} />
            </button>
          </form>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {skillsLearn.length === 0 ? (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>No learn tags. Add some above.</span>
            ) : (
              skillsLearn.map(s => (
                <span key={s} className="badge badge-learn" style={{ textTransform: 'none', padding: '6px 10px', fontSize: '0.8rem', gap: '6px' }}>
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveLearn(s)} />
                </span>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
