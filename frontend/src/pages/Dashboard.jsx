import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  Award, 
  ArrowRight, 
  Repeat, 
  Plus, 
  Search, 
  CheckCircle, 
  BookOpen, 
  Star, 
  Clock,
  TrendingUp,
  Brain,
  Sparkles
} from 'lucide-react';

const Dashboard = () => {
  const { user, exchanges, allUsers, sendExchangeRequest, aiRecs, loadingRecs } = useAuth();
  const navigate = useNavigate();
  const [selectedMatch, setSelectedMatch] = useState(null);
  const [teachSkill, setTeachSkill] = useState('');
  const [learnSkill, setLearnSkill] = useState('');
  const [requestSent, setRequestSent] = useState(false);
  const [activeTab, setActiveTab] = useState('mentors');

  if (!user) return null;

  // Compute stats
  const activeExchanges = exchanges.filter(ex => ex.status === 'accepted' || ex.status === 'pending');
  const completedExchanges = exchanges.filter(ex => ex.status === 'completed');

  // Find complementary quick matches
  // Matches are other users teaching what we want, OR wanting what we teach!
  const quickMatches = allUsers.filter(otherUser => {
    const teachesWhatIWant = otherUser.skillsTeach.some(skill => 
      user.skillsLearn.some(wanted => wanted.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(wanted.toLowerCase()))
    );
    const wantsWhatITeach = otherUser.skillsLearn.some(skill => 
      user.skillsTeach.some(offered => offered.toLowerCase().includes(skill.toLowerCase()) || skill.toLowerCase().includes(offered.toLowerCase()))
    );
    return teachesWhatIWant || wantsWhatITeach;
  }).slice(0, 3);

  const handleOpenBarterModal = (match) => {
    setSelectedMatch(match);
    // Suggest default matching skills
    const matchingTeach = user.skillsTeach.find(s => 
      match.skillsLearn.some(wanted => wanted.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(wanted.toLowerCase()))
    ) || user.skillsTeach[0] || '';

    const matchingLearn = match.skillsTeach.find(s => 
      user.skillsLearn.some(wanted => wanted.toLowerCase().includes(s.toLowerCase()) || s.toLowerCase().includes(wanted.toLowerCase()))
    ) || match.skillsTeach[0] || '';

    setTeachSkill(matchingTeach);
    setLearnSkill(matchingLearn);
    setRequestSent(false);
  };

  const handleSendRequest = async () => {
    if (!teachSkill || !learnSkill) return;
    const result = await sendExchangeRequest(selectedMatch._id, teachSkill, learnSkill);
    if (result.success) {
      setRequestSent(true);
      setTimeout(() => {
        setSelectedMatch(null);
        setRequestSent(false);
      }, 2000);
    }
  };

  return (
    <div>
      {/* WELCOME SECTION */}
      <div style={{
        background: 'var(--gradient-card)',
        border: '1px solid var(--border-color)',
        borderRadius: 'var(--radius-lg)',
        padding: '32px',
        marginBottom: '32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            Good afternoon, {user.name}! 📚
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem', maxWidth: '600px' }}>
            Ready to trade your knowledge today? You have matches in your neighborhood waiting to learn from you.
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/marketplace')}>
          Explore Marketplace <ArrowRight size={16} />
        </button>
      </div>

      {/* STATS GRID */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
        gap: '24px',
        marginBottom: '32px'
      }}>
        {/* STAT 1 */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justify: 'center', justifyContent: 'center' }}>
            <Repeat size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{activeExchanges.length}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Active Exchanges</div>
          </div>
        </div>

        {/* STAT 2 */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--secondary-light)', color: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{completedExchanges.length}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Exchanges Completed</div>
          </div>
        </div>

        {/* STAT 3 */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--accent-light)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Star size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{user.rating.toFixed(1)}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Community Rating</div>
          </div>
        </div>

        {/* STAT 4 */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>$0.00</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Total Money Spent</div>
          </div>
        </div>
      </div>

      {/* COMMUNITY ANALYTICS & AI PREVIEW WIDGET */}
      <div className="card" style={{
        padding: '24px',
        marginBottom: '32px',
        background: 'linear-gradient(135deg, var(--bg-sidebar) 0%, rgba(139, 92, 246, 0.03) 100%)',
        border: '1px solid var(--border-color)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.975rem', marginBottom: '2px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              Skill Gap & Heuristic AI Analytics Active
            </h4>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>
              Check demand surges, triangular matches, and customized learn recommendations based on local MongoDB registries.
            </p>
          </div>
        </div>
        <button 
          className="btn btn-secondary" 
          style={{ fontSize: '0.8rem', padding: '8px 16px', gap: '6px' }}
          onClick={() => navigate('/analytics')}
        >
          Open Analytics Panel <ArrowRight size={14} />
        </button>
      </div>

      {/* MAIN TWO-COLUMN DASHBOARD GRID */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '2fr 1fr',
        gap: '32px',
        alignItems: 'start'
      }}>
        {/* LEFT COLUMN: ACTIVE SKILLS & ACTIVITIES */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          {/* SKILLS CARDS GRID */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '24px'
          }}>
            {/* SKILLS I TEACH */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 className="card-title" style={{ margin: 0 }}>
                  <BookOpen size={18} style={{ color: 'var(--secondary)' }} />
                  Skills I Teach
                </h3>
                <span onClick={() => navigate('/profile')} style={{ fontSize: '0.825rem', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Manage</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {user.skillsTeach.map(s => (
                  <span key={s} className="badge badge-teach">{s}</span>
                ))}
              </div>
            </div>

            {/* SKILLS I LEARN */}
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 className="card-title" style={{ margin: 0 }}>
                  <Repeat size={18} style={{ color: 'var(--primary)' }} />
                  Skills I Learn
                </h3>
                <span onClick={() => navigate('/profile')} style={{ fontSize: '0.825rem', color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Manage</span>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {user.skillsLearn.map(s => (
                  <span key={s} className="badge badge-learn">{s}</span>
                ))}
              </div>
            </div>
          </div>

          {/* RECENT EXCHANGE LOGS */}
          <div className="card">
            <h3 className="card-title">
              <Clock size={18} style={{ color: 'var(--accent)' }} />
              Recent Exchange Activities
            </h3>
            {exchanges.length === 0 ? (
              <div style={{ padding: '24px 0', textAlign: 'center', color: 'var(--text-muted)' }}>
                No active or historical exchanges logged yet.{' '}
                <span onClick={() => navigate('/marketplace')} style={{ color: 'var(--primary)', fontWeight: 600, cursor: 'pointer' }}>Find matches.</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {exchanges.slice(0, 4).map((ex) => {
                  const isSender = ex.senderId._id === user._id;
                  const partner = isSender ? ex.receiverId : ex.senderId;
                  const badgeClass = `badge badge-${ex.status}`;

                  return (
                    <div key={ex._id} style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 16px',
                      background: 'var(--background)',
                      border: '1px solid var(--border-color)',
                      borderRadius: 'var(--radius-md)'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <img 
                          src={partner.profilePhoto} 
                          alt={partner.name} 
                          style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} 
                        />
                        <div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{partner.name}</div>
                          <div style={{ fontSize: '0.775rem', color: 'var(--text-muted)' }}>
                            {isSender ? `Teaching ${ex.teachSkill} ➔ Learning ${ex.learnSkill}` : `Teaching ${ex.learnSkill} ➔ Learning ${ex.teachSkill}`}
                          </div>
                        </div>
                      </div>
                      <span className={badgeClass}>{ex.status}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: AI SEMANTIC RECOMMENDATIONS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          <div className="card" style={{
            background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(139, 92, 246, 0.02) 100%)',
            borderColor: 'rgba(139, 92, 246, 0.2)',
            boxShadow: 'var(--shadow-md)'
          }}>
            <h3 className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Brain size={18} style={{ color: 'var(--accent)' }} />
              AI Semantic Matches
            </h3>
            
            <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', margin: '8px 0 16px 0', lineHeight: 1.4 }}>
              Deep learning-based semantic matchmaking using <strong>all-MiniLM-L6-v2</strong>:
            </p>

            {/* TAB SELECTORS */}
            <div style={{
              display: 'flex',
              background: 'var(--background)',
              padding: '2px',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-color)',
              marginBottom: '16px'
            }}>
              <button 
                className="btn" 
                style={{
                  flex: 1, 
                  padding: '6px', 
                  fontSize: '0.75rem', 
                  border: 'none', 
                  background: activeTab === 'mentors' ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === 'mentors' ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: 600,
                  boxShadow: activeTab === 'mentors' ? 'var(--shadow-sm)' : 'none'
                }}
                onClick={() => setActiveTab('mentors')}
              >
                Top Mentors
              </button>
              <button 
                className="btn" 
                style={{
                  flex: 1, 
                  padding: '6px', 
                  fontSize: '0.75rem', 
                  border: 'none', 
                  background: activeTab === 'learners' ? 'var(--bg-card)' : 'transparent',
                  color: activeTab === 'learners' ? 'var(--primary)' : 'var(--text-muted)',
                  fontWeight: 600,
                  boxShadow: activeTab === 'learners' ? 'var(--shadow-sm)' : 'none'
                }}
                onClick={() => setActiveTab('learners')}
              >
                Top Learners
              </button>
            </div>

            {loadingRecs ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '32px 0', gap: '10px' }}>
                <div style={{ width: '24px', height: '24px', border: '2px solid var(--border-color)', borderTopColor: 'var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Calculating vector overlaps...</span>
              </div>
            ) : (
              <div>
                {/* MENTORS TAB */}
                {activeTab === 'mentors' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {(!aiRecs.mentors || aiRecs.mentors.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        No semantic mentor matches found. Expand your learning list!
                      </div>
                    ) : (
                      aiRecs.mentors.slice(0, 3).map((match) => (
                        <div key={match.userId} style={{
                          padding: '14px',
                          background: 'var(--background)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <img 
                                src={match.profilePhoto} 
                                alt={match.name} 
                                style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} 
                              />
                              <div>
                                <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{match.name}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>⭐ {match.rating.toFixed(1)}</div>
                              </div>
                            </div>
                            <span className="badge badge-completed" style={{ fontSize: '0.65rem', padding: '2px 8px', background: 'var(--primary-light)', color: 'var(--primary)', textTransform: 'none' }}>
                              {match.score}% Match
                            </span>
                          </div>

                          {/* AI Explanation Card */}
                          <div style={{
                            padding: '8px 10px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.725rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.4,
                            borderLeft: '3px solid var(--accent)'
                          }}>
                            {match.explanation}
                          </div>

                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.75rem', width: '100%', gap: '4px' }}
                            onClick={() => handleOpenBarterModal({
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
                      ))
                    )}
                  </div>
                )}

                {/* LEARNERS TAB */}
                {activeTab === 'learners' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {(!aiRecs.learners || aiRecs.learners.length === 0) ? (
                      <div style={{ textAlign: 'center', padding: '16px 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                        No semantic learner matches found. Add more skills to teach!
                      </div>
                    ) : (
                      aiRecs.learners.slice(0, 3).map((match) => (
                        <div key={match.userId} style={{
                          padding: '14px',
                          background: 'var(--background)',
                          border: '1px solid var(--border-color)',
                          borderRadius: 'var(--radius-md)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              <img 
                                src={match.profilePhoto} 
                                alt={match.name} 
                                style={{ width: '32px', height: '32px', borderRadius: '50%', objectFit: 'cover' }} 
                              />
                              <div>
                                <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{match.name}</div>
                                <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>⭐ {match.rating.toFixed(1)}</div>
                              </div>
                            </div>
                            <span className="badge badge-completed" style={{ fontSize: '0.65rem', padding: '2px 8px', background: 'var(--secondary-light)', color: 'var(--secondary)', textTransform: 'none' }}>
                              {match.score}% Match
                            </span>
                          </div>

                          {/* AI Explanation Card */}
                          <div style={{
                            padding: '8px 10px',
                            background: 'var(--bg-card)',
                            border: '1px solid var(--border-color)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: '0.725rem',
                            color: 'var(--text-muted)',
                            lineHeight: 1.4,
                            borderLeft: '3px solid var(--secondary)'
                          }}>
                            {match.explanation}
                          </div>

                          <button 
                            className="btn btn-primary" 
                            style={{ padding: '6px 12px', fontSize: '0.75rem', width: '100%', gap: '4px' }}
                            onClick={() => handleOpenBarterModal({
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
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* INITIATE BARTER MODAL */}
      {selectedMatch && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700 }}>Propose Skill Barter</h3>
              <button 
                style={{ cursor: 'pointer', fontSize: '1.25rem', color: 'var(--text-muted)' }} 
                onClick={() => setSelectedMatch(null)}
              >
                &times;
              </button>
            </div>
            <div className="modal-body">
              {requestSent ? (
                <div style={{ textAlign: 'center', padding: '20px 0' }}>
                  <div style={{ width: '48px', height: '48px', borderRadius: '50%', background: 'var(--secondary-light)', color: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                    <CheckCircle size={24} />
                  </div>
                  <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 600 }}>Request Sent!</h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginTop: '4px' }}>
                    We've logged your barter proposal and notified {selectedMatch.name}.
                  </p>
                </div>
              ) : (
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '20px', background: 'var(--background)', padding: '12px', borderRadius: 'var(--radius-md)' }}>
                    <img 
                      src={selectedMatch.profilePhoto} 
                      alt={selectedMatch.name} 
                      style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                    />
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>{selectedMatch.name}</div>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '2px' }}>{selectedMatch.bio.substring(0, 80)}...</p>
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Skill You Will Teach (Your Offered Skill)</label>
                    <select 
                      className="form-control"
                      value={teachSkill}
                      onChange={(e) => setTeachSkill(e.target.value)}
                    >
                      <option value="">Select a skill...</option>
                      {user.skillsTeach.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Skill You Want to Learn (Their Offered Skill)</label>
                    <select 
                      className="form-control"
                      value={learnSkill}
                      onChange={(e) => setLearnSkill(e.target.value)}
                    >
                      <option value="">Select a skill...</option>
                      {selectedMatch.skillsTeach.map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
              )}
            </div>
            {!requestSent && (
              <div className="modal-footer">
                <button className="btn btn-secondary" onClick={() => setSelectedMatch(null)}>Cancel</button>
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

export default Dashboard;
