import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Repeat, Mail, Lock, User, ArrowRight, AlertCircle, Plus, X } from 'lucide-react';

const Signup = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [teachInput, setTeachInput] = useState('');
  const [learnInput, setLearnInput] = useState('');
  const [skillsTeach, setSkillsTeach] = useState(['React', 'Figma']);
  const [skillsLearn, setSkillsLearn] = useState(['Python', 'Spanish']);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddTeach = (e) => {
    e.preventDefault();
    if (teachInput.trim() && !skillsTeach.includes(teachInput.trim())) {
      setSkillsTeach([...skillsTeach, teachInput.trim()]);
      setTeachInput('');
    }
  };

  const handleRemoveTeach = (skillToRemove) => {
    setSkillsTeach(skillsTeach.filter(s => s !== skillToRemove));
  };

  const handleAddLearn = (e) => {
    e.preventDefault();
    if (learnInput.trim() && !skillsLearn.includes(learnInput.trim())) {
      setSkillsLearn([...skillsLearn, learnInput.trim()]);
      setLearnInput('');
    }
  };

  const handleRemoveLearn = (skillToRemove) => {
    setSkillsLearn(skillsLearn.filter(s => s !== skillToRemove));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email || !password) {
      return setError('Please fill in all account credentials.');
    }
    if (skillsTeach.length === 0 || skillsLearn.length === 0) {
      return setError('Please add at least one skill to teach and one skill to learn.');
    }
    setError('');
    setLoading(true);

    const result = await signup(name, email, password, skillsTeach, skillsLearn);
    setLoading(false);

    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error || 'Registration failed. Please try again.');
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--gradient-hero)',
      padding: '40px 20px'
    }}>
      <div className="card" style={{
        width: '540px',
        padding: '40px',
        boxShadow: 'var(--shadow-lg)',
        border: '1px solid var(--border-color)'
      }}>
        {/* LOGO */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          marginBottom: '28px',
          textAlign: 'center'
        }}>
          <div className="logo-icon" style={{ width: '48px', height: '48px', marginBottom: '12px' }}>
            <Repeat size={24} />
          </div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1.5rem', marginBottom: '4px' }}>Create Your Account</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Join the global skill bartering ecosystem</p>
        </div>

        {error && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            background: 'rgba(239, 68, 68, 0.1)',
            color: 'var(--error)',
            padding: '12px',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.85rem',
            marginBottom: '20px'
          }}>
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {/* Section 1: Credentials */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Full Name</label>
              <div style={{ position: 'relative' }}>
                <User size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                <input 
                  type="text" 
                  placeholder="John Doe" 
                  className="form-control"
                  style={{ paddingLeft: '40px' }}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Email Address</label>
              <div style={{ position: 'relative' }}>
                <Mail size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
                <input 
                  type="email" 
                  placeholder="john@example.com" 
                  className="form-control"
                  style={{ paddingLeft: '40px' }}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="form-group" style={{ marginBottom: '24px' }}>
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '14px', top: '14px', color: 'var(--text-muted)' }} />
              <input 
                type="password" 
                placeholder="Minimum 6 characters" 
                className="form-control"
                style={{ paddingLeft: '40px' }}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>
          </div>

          {/* Section 2: Skills teaching */}
          <div className="form-group" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '20px' }}>
            <label className="form-label">What Skills Can You Teach?</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input 
                type="text" 
                placeholder="e.g. Photoshop, French, Python..." 
                className="form-control"
                value={teachInput}
                onChange={(e) => setTeachInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddTeach(e)}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddTeach} style={{ padding: '10px' }}>
                <Plus size={20} />
              </button>
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {skillsTeach.map(s => (
                <span key={s} className="badge badge-teach" style={{ gap: '4px', textTransform: 'none', padding: '6px 10px', fontSize: '0.8rem' }}>
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveTeach(s)} />
                </span>
              ))}
            </div>
          </div>

          {/* Section 3: Skills learning */}
          <div className="form-group" style={{ marginBottom: '32px' }}>
            <label className="form-label">What Skills Do You Want to Learn?</label>
            <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
              <input 
                type="text" 
                placeholder="e.g. Figma, SEO, Acoustic Guitar..." 
                className="form-control"
                value={learnInput}
                onChange={(e) => setLearnInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleAddLearn(e)}
              />
              <button type="button" className="btn btn-secondary" onClick={handleAddLearn} style={{ padding: '10px' }}>
                <Plus size={20} />
              </button>
            </div>
            
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {skillsLearn.map(s => (
                <span key={s} className="badge badge-learn" style={{ gap: '4px', textTransform: 'none', padding: '6px 10px', fontSize: '0.8rem' }}>
                  {s}
                  <X size={12} style={{ cursor: 'pointer' }} onClick={() => handleRemoveLearn(s)} />
                </span>
              ))}
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            style={{ width: '100%', padding: '12px', marginBottom: '24px' }}
            disabled={loading}
          >
            {loading ? 'Creating Account...' : 'Complete Sign Up'} <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ textAlign: 'center', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: 'var(--primary)', fontWeight: 600 }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
};

export default Signup;
