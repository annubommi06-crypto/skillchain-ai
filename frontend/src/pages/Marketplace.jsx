import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Search, 
  Compass, 
  Star, 
  MessageSquare, 
  Award,
  BookOpen,
  Filter,
  CheckCircle2,
  Brain,
  ArrowRight
} from 'lucide-react';

const Marketplace = () => {
  const { allUsers, user, sendExchangeRequest, aiRecs, loadingRecs } = useAuth();
  const location = useLocation();

  // Route URL queries parsing
  const queryParams = new URLSearchParams(location.search);
  const initialSearch = queryParams.get('search') || '';

  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [activeCategory, setActiveCategory] = useState('All');
  const [toggleMode, setToggleMode] = useState('teach'); // 'teach' | 'learn'
  const [selectedUser, setSelectedUser] = useState(null);
  const [teachSkill, setTeachSkill] = useState('');
  const [learnSkill, setLearnSkill] = useState('');
  const [requestSent, setRequestSent] = useState(false);

  useEffect(() => {
    setSearchTerm(queryParams.get('search') || '');
  }, [location.search]);

  // Categories dictionary mapping to key skills
  const categories = {
    'All': [],
    'Tech & Coding': ['React', 'Python', 'Node.js', 'Machine Learning', 'CSS', 'JavaScript'],
    'Design & Art': ['UI/UX Design', 'Figma', 'Prototyping', 'User Research', 'Oil Painting', 'Photo Editing', 'Photography'],
    'Languages': ['Spanish', 'Russian', 'English', 'Public Speaking'],
    'Finance & Growth': ['Financial Modeling', 'Business Strategy', 'Excel Macros', 'SEO', 'Digital Marketing', 'Copywriting']
  };

  // Filter listings
  const filteredUsers = allUsers.filter(otherUser => {
    // Exclude currently logged in user
    if (otherUser._id === user?._id) return false;

    // Search query matching
    const matchesSearch = 
      otherUser.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      otherUser.bio.toLowerCase().includes(searchTerm.toLowerCase()) ||
      otherUser.skillsTeach.some(s => s.toLowerCase().includes(searchTerm.toLowerCase())) ||
      otherUser.skillsLearn.some(s => s.toLowerCase().includes(searchTerm.toLowerCase()));

    if (!matchesSearch) return false;

    // Category matching
    if (activeCategory !== 'All') {
      const categorySkills = categories[activeCategory];
      const matchTeach = otherUser.skillsTeach.some(s => 
        categorySkills.some(cs => cs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(cs.toLowerCase()))
      );
      const matchLearn = otherUser.skillsLearn.some(s => 
        categorySkills.some(cs => cs.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(cs.toLowerCase()))
      );
      if (!matchTeach && !matchLearn) return false;
    }

    return true;
  });

  const handleOpenExchangeModal = (otherUser) => {
    setSelectedUser(otherUser);
    
    // Autofill suggested barter items
    const suggestedTeach = user?.skillsTeach.find(s => 
      otherUser.skillsLearn.some(wanted => wanted.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(wanted.toLowerCase()))
    ) || user?.skillsTeach[0] || '';

    const suggestedLearn = otherUser.skillsTeach.find(s => 
      user?.skillsLearn.some(wanted => wanted.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(wanted.toLowerCase()))
    ) || otherUser.skillsTeach[0] || '';

    setTeachSkill(suggestedTeach);
    setLearnSkill(suggestedLearn);
    setRequestSent(false);
  };

  const handleSendRequest = async () => {
    if (!teachSkill || !learnSkill) return;
    const result = await sendExchangeRequest(selectedUser._id, teachSkill, learnSkill);
    if (result.success) {
      setRequestSent(true);
      setTimeout(() => {
        setSelectedUser(null);
        setRequestSent(false);
      }, 2000);
    }
  };

  return (
    <div>
      {/* MARKETPLACE HEADER */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={24} style={{ color: 'var(--primary)' }} />
          Skill Barter Marketplace
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Browse available talents and propose zero-cash learning swaps.
        </p>
      </div>

      {/* AI RECOMMENDATION PICKS DECK */}
      <div className="card" style={{
        background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(139, 92, 246, 0.02) 100%)',
        border: '1px solid rgba(139, 92, 246, 0.2)',
        padding: '24px',
        marginBottom: '32px',
        boxShadow: 'var(--shadow-md)'
      }}>
        <h3 className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Brain size={18} style={{ color: 'var(--accent)' }} />
          AI Semantic Smart Picks
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: '4px 0 20px 0' }}>
          Deep learning comparisons matched these top mentors based on your profile learning targets:
        </p>

        {loadingRecs ? (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0', gap: '8px', alignItems: 'center', color: 'var(--text-muted)' }}>
            <div style={{ width: '20px', height: '20px', border: '2px solid var(--border-color)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
            <span style={{ fontSize: '0.8rem' }}>Recalculating vectors...</span>
          </div>
        ) : (
          <div>
            {(!aiRecs.mentors || aiRecs.mentors.length === 0) ? (
              <div style={{ padding: '8px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                No semantic matches found. Expand desired learning skills in your profile!
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
                {aiRecs.mentors.slice(0, 3).map((match) => (
                  <div key={match.userId} style={{
                    padding: '16px',
                    background: 'var(--background)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius-md)',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '12px'
                  }}>
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <img 
                            src={match.profilePhoto} 
                            alt={match.name} 
                            style={{ width: '28px', height: '28px', borderRadius: '50%', objectFit: 'cover' }} 
                          />
                          <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{match.name}</span>
                        </div>
                        <span className="badge badge-accepted" style={{ fontSize: '0.65rem', padding: '2px 8px', textTransform: 'none' }}>
                          {match.score}% Match
                        </span>
                      </div>

                      {/* AI Explanation Card */}
                      <p style={{
                        padding: '8px',
                        background: 'var(--bg-card)',
                        border: '1px solid var(--border-color)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: '0.7rem',
                        color: 'var(--text-muted)',
                        lineHeight: 1.4,
                        borderLeft: '3px solid var(--accent)'
                      }}>
                        {match.explanation}
                      </p>
                    </div>

                    <button 
                      className="btn btn-primary" 
                      style={{ padding: '6px 12px', fontSize: '0.75rem', width: '100%', gap: '4px' }}
                      onClick={() => handleOpenExchangeModal({
                        _id: match.userId,
                        name: match.name,
                        profilePhoto: match.profilePhoto,
                        bio: match.bio,
                        skillsTeach: match.skillsTeach,
                        skillsLearn: match.skillsLearn
                      })}
                    >
                      Propose Barter <ArrowRight size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* FILTERS & SEARCH ROW */}
      <div className="card" style={{ padding: '20px', marginBottom: '32px' }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'space-between' }}>
          
          {/* SEARCH */}
          <div className="search-bar-container" style={{ width: '100%', maxWidth: '360px', background: 'var(--bg-card)' }}>
            <Search size={16} style={{ color: 'var(--text-muted)' }} />
            <input 
              type="text" 
              placeholder="Search skill title or bio..." 
              className="search-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {/* TOGGLE offered vs wanted */}
          <div style={{
            display: 'flex',
            background: 'var(--background)',
            padding: '4px',
            borderRadius: 'var(--radius-md)',
            border: '1px solid var(--border-color)'
          }}>
            <button 
              className={`btn ${toggleMode === 'teach' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 16px', fontSize: '0.8rem', border: 'none', boxShadow: 'none' }}
              onClick={() => setToggleMode('teach')}
            >
              Browse Skills Offered
            </button>
            <button 
              className={`btn ${toggleMode === 'learn' ? 'btn-primary' : 'btn-secondary'}`}
              style={{ padding: '6px 16px', fontSize: '0.8rem', border: 'none', boxShadow: 'none' }}
              onClick={() => setToggleMode('learn')}
            >
              Browse Skills Wanted
            </button>
          </div>
        </div>

        {/* CATEGORIES PILLS */}
        <div style={{
          display: 'flex',
          gap: '10px',
          overflowX: 'auto',
          marginTop: '20px',
          paddingBottom: '4px'
        }}>
          {Object.keys(categories).map(cat => (
            <button
              key={cat}
              className={`btn ${activeCategory === cat ? 'btn-primary' : 'btn-secondary'}`}
              style={{
                padding: '6px 16px',
                fontSize: '0.8rem',
                borderRadius: 'var(--radius-xl)',
                whiteSpace: 'nowrap'
              }}
              onClick={() => setActiveCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* USER LISTINGS GRID */}
      {filteredUsers.length === 0 ? (
        <div className="card" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
          No active skill barter partners match your search parameters. Try expanding filters!
        </div>
      ) : (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: '30px'
        }}>
          {filteredUsers.map((otherUser) => (
            <div key={otherUser._id} className="card" style={{
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%'
            }}>
              <div>
                {/* Header widget */}
                <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '16px' }}>
                  <img 
                    src={otherUser.profilePhoto} 
                    alt={otherUser.name} 
                    style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }}
                  />
                  <div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1rem', fontWeight: 650 }}>{otherUser.name}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--warning)', fontWeight: 600, fontSize: '0.75rem' }}>
                      <Star size={12} fill="var(--warning)" />
                      <span>{otherUser.rating.toFixed(1)}</span>
                    </div>
                  </div>
                </div>

                <p style={{
                  color: 'var(--text-muted)',
                  fontSize: '0.825rem',
                  lineHeight: 1.5,
                  marginBottom: '16px',
                  display: '-webkit-box',
                  WebkitLineClamp: 3,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden'
                }}>
                  {otherUser.bio}
                </p>

                {/* Skills columns */}
                <div style={{ marginBottom: '12px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>TEACHES:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {otherUser.skillsTeach.map(s => (
                      <span key={s} className="badge badge-teach" style={{ fontSize: '0.675rem', padding: '2px 8px' }}>{s}</span>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '4px' }}>WANTS TO LEARN:</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {otherUser.skillsLearn.map(s => (
                      <span key={s} className="badge badge-learn" style={{ fontSize: '0.675rem', padding: '2px 8px' }}>{s}</span>
                    ))}
                  </div>
                </div>
              </div>

              <button 
                className="btn btn-primary" 
                style={{ width: '100%', padding: '10px' }}
                onClick={() => handleOpenExchangeModal(otherUser)}
              >
                Propose Barter
              </button>
            </div>
          ))}
        </div>
      )}

      {/* BARTER PROPOSAL MODAL */}
      {selectedUser && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Initiate Exchange request</h3>
              <button 
                style={{ cursor: 'pointer', fontSize: '1.25rem', color: 'var(--text-muted)' }} 
                onClick={() => setSelectedUser(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {requestSent ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--secondary-light)', color: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                    <CheckCircle2 size={24} />
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>Proposal Sent Successfully!</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '4px' }}>
                    We've registered your proposal. You'll be updated on status adjustments.
                  </p>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', background: 'var(--background)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                    <img 
                      src={selectedUser.profilePhoto} 
                      alt={selectedUser.name} 
                      style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{selectedUser.name}</div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{selectedUser.bio.substring(0, 100)}...</p>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Skill You Offer to Teach them</label>
                    <select 
                      className="form-control"
                      value={teachSkill}
                      onChange={(e) => setTeachSkill(e.target.value)}
                    >
                      <option value="">Select a skill...</option>
                      {user?.skillsTeach.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Skill You Want them to Teach You</label>
                    <select 
                      className="form-control"
                      value={learnSkill}
                      onChange={(e) => setLearnSkill(e.target.value)}
                    >
                      <option value="">Select a skill...</option>
                      {selectedUser.skillsTeach.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
            {!requestSent && (
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelectedUser(null)}>Cancel</button>
                <button 
                  className="btn btn-primary" 
                  disabled={!teachSkill || !learnSkill}
                  onClick={handleSendRequest}
                >
                  Send Proposal
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Marketplace;
