import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  BarChart3, 
  Users, 
  Repeat, 
  CheckCircle, 
  DollarSign, 
  TrendingUp, 
  HelpCircle, 
  Award,
  Zap,
  ArrowRight,
  TrendingDown,
  Sparkles,
  AlertCircle
} from 'lucide-react';

const Analytics = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const token = localStorage.getItem('skillchain_token');
        const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
        const res = await fetch(`${apiBase}/analytics`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        const json = await res.json();
        
        if (res.ok) {
          setData(json);
        } else {
          setErr(json.error || 'Failed to fetch analytics.');
        }
      } catch (e) {
        console.error(e);
        setErr('Unable to connect to MERN server.');
      }
      setLoading(false);
    };

    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '16px', color: 'var(--text-muted)' }}>
        <div style={{ width: '40px', height: '40px', border: '3px solid var(--border-color)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
        <p style={{ fontWeight: 600 }}>Calculating Community Statistics...</p>
        <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (err || !data) {
    return (
      <div className="card" style={{ padding: '32px', textAlign: 'center', borderColor: 'var(--error)' }}>
        <AlertCircle size={40} style={{ color: 'var(--error)', marginBottom: '16px' }} />
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 700, marginBottom: '8px' }}>Analytics Fetch Failure</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{err || 'No analytics datasets compiled.'}</p>
      </div>
    );
  }

  // Predefined color themes for charts
  const donutColors = ['#4f46e5', '#10b981', '#8b5cf6', '#f59e0b', '#3b82f6'];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      
      {/* HEADER */}
      <div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <BarChart3 size={24} style={{ color: 'var(--primary)' }} />
          Community Analytics Workspace
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Aggregated statistics, skill supply gaps, and predictive AI bartering trends.
        </p>
      </div>

      {/* STATS OVERVIEW CARDS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '24px' }}>
        {/* TOTAL USERS */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Users size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{data.totalUsers}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Active Members</div>
          </div>
        </div>

        {/* ACTIVE EXCHANGES */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(139, 92, 246, 0.1)', color: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Repeat size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{data.activeExchanges}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Active Swaps</div>
          </div>
        </div>

        {/* COMPLETED EXCHANGES */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'var(--secondary-light)', color: 'var(--secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>{data.completedExchanges}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Completed Swaps</div>
          </div>
        </div>

        {/* TOTAL VALUE SAVED */}
        <div className="card" style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: 'var(--radius-md)', background: 'rgba(245, 158, 11, 0.1)', color: '#d97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={20} />
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 700 }}>${data.completedExchanges * 50}</div>
            <div style={{ fontSize: '0.825rem', color: 'var(--text-muted)', fontWeight: 500 }}>Total Currency Saved</div>
          </div>
        </div>
      </div>

      {/* AI INSIGHT CARDS */}
      <div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 650, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={18} style={{ color: 'var(--accent)' }} />
          AI Predictive Insights
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
          {data.aiInsights.map((insight) => (
            <div key={insight.id} className="card" style={{
              borderLeft: `4px solid ${insight.priority === 'High' ? 'var(--accent)' : insight.priority === 'Medium' ? 'var(--primary)' : 'var(--secondary)'}`,
              background: 'linear-gradient(135deg, var(--bg-card) 0%, rgba(139, 92, 246, 0.02) 100%)',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              padding: '24px'
            }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, padding: '2px 8px', borderRadius: 'var(--radius-sm)', background: 'var(--background)', color: 'var(--text-main)', textTransform: 'uppercase' }}>
                    {insight.type}
                  </span>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: insight.priority === 'High' ? 'var(--error)' : 'var(--text-muted)' }}>
                    Priority: {insight.priority}
                  </span>
                </div>
                <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 650, fontSize: '0.975rem', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Zap size={14} style={{ color: 'var(--accent)' }} />
                  {insight.title}
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {insight.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SVG CHARTS GRID SECTION */}
      <div style={{ display: 'grid', gridTemplateColumns: '3fr 2fr', gap: '32px', alignItems: 'start', flexWrap: 'wrap' }}>
        
        {/* CHART 1: SUPPLY VS DEMAND */}
        <div className="card">
          <h3 className="card-title">
            <TrendingUp size={18} style={{ color: 'var(--primary)' }} />
            Skill Supply vs Demand Ratio
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '24px' }}>
            Comparison frequency of skills offered to teach (Supply) vs skills wanted to learn (Demand):
          </p>
          
          {/* RESPONSIVE SVG DOUBLE-BAR CHART */}
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox="0 0 500 240" style={{ width: '100%', minWidth: '400px', background: 'transparent' }}>
              {/* Background grid lines */}
              <line x1="40" y1="30" x2="480" y2="30" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4" />
              <line x1="40" y1="80" x2="480" y2="80" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4" />
              <line x1="40" y1="130" x2="480" y2="130" stroke="var(--border-color)" strokeWidth="0.5" strokeDasharray="4" />
              <line x1="40" y1="180" x2="480" y2="180" stroke="var(--border-color)" strokeWidth="0.5" />

              {/* Chart data mapping */}
              {data.skillSupplyVsDemand.map((item, idx) => {
                const xOffset = 60 + idx * 70;
                
                // Maximum frequency scaling logic (limit y to max 180 height)
                const maxVal = 5;
                const supplyHeight = Math.min((item.supply / maxVal) * 150, 150);
                const demandHeight = Math.min((item.demand / maxVal) * 150, 150);

                return (
                  <g key={idx}>
                    {/* Supply Bar (Green) */}
                    <rect 
                      x={xOffset} 
                      y={180 - supplyHeight} 
                      width="16" 
                      height={supplyHeight} 
                      fill="var(--secondary)" 
                      rx="3"
                    />
                    
                    {/* Demand Bar (Indigo) */}
                    <rect 
                      x={xOffset + 20} 
                      y={180 - demandHeight} 
                      width="16" 
                      height={demandHeight} 
                      fill="var(--primary)" 
                      rx="3"
                    />

                    {/* Skill Label (Rotated or angled for aesthetics) */}
                    <text 
                      x={xOffset + 18} 
                      y="200" 
                      fill="var(--text-muted)" 
                      fontSize="9" 
                      fontWeight="600"
                      textAnchor="middle"
                    >
                      {item.skill.substring(0, 8)}
                    </text>
                  </g>
                );
              })}

              {/* Axis labels */}
              <text x="35" y="32" fill="var(--text-muted)" fontSize="8" textAnchor="end">5</text>
              <text x="35" y="82" fill="var(--text-muted)" fontSize="8" textAnchor="end">3</text>
              <text x="35" y="132" fill="var(--text-muted)" fontSize="8" textAnchor="end">1</text>
              <text x="35" y="182" fill="var(--text-muted)" fontSize="8" textAnchor="end">0</text>
            </svg>
          </div>

          {/* LEGEND */}
          <div style={{ display: 'flex', gap: '20px', justifyContent: 'center', marginTop: '16px', fontSize: '0.8rem', fontWeight: 600 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: 'var(--secondary)', borderRadius: '3px' }}></span>
              <span style={{ color: 'var(--text-muted)' }}>Offered (Supply)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span style={{ width: '12px', height: '12px', background: 'var(--primary)', borderRadius: '3px' }}></span>
              <span style={{ color: 'var(--text-muted)' }}>Requested (Demand)</span>
            </div>
          </div>
        </div>

        {/* CHART 2: MOST OFFERED (DONUT SVG) */}
        <div className="card">
          <h3 className="card-title">
            <Award size={18} style={{ color: 'var(--accent)' }} />
            Most Offered Skills
          </h3>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '24px' }}>
            Top expertise categories shared in active teacher catalogs:
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px' }}>
            {/* SVG DONUT CHART DRAWING */}
            <svg width="150" height="150" viewBox="0 0 150 150" style={{ transform: 'rotate(-90deg)' }}>
              {/* Circular backing ring */}
              <circle cx="75" cy="75" r="55" fill="transparent" stroke="var(--border-color)" strokeWidth="16" />
              
              {/* High offered slice (Python 45% = 155 length) */}
              <circle 
                cx="75" 
                cy="75" 
                r="55" 
                fill="transparent" 
                stroke={donutColors[0]} 
                strokeWidth="16" 
                strokeDasharray="345.5" 
                strokeDashoffset="120" 
              />
              
              {/* Figma slice (30% = 103 length) */}
              <circle 
                cx="75" 
                cy="75" 
                r="55" 
                fill="transparent" 
                stroke={donutColors[1]} 
                strokeWidth="16" 
                strokeDasharray="345.5" 
                strokeDashoffset="240" 
              />

              {/* Spanish slice (20% = 69 length) */}
              <circle 
                cx="75" 
                cy="75" 
                r="55" 
                fill="transparent" 
                stroke={donutColors[2]} 
                strokeWidth="16" 
                strokeDasharray="345.5" 
                strokeDashoffset="300" 
              />
            </svg>

            {/* CHART TABLE DATA */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {data.mostOfferedSkills.slice(0, 4).map((skill, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.825rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ width: '10px', height: '10px', background: donutColors[idx % donutColors.length], borderRadius: '50%' }}></span>
                    <span style={{ fontWeight: 500, color: 'var(--text-main)' }}>{skill.name}</span>
                  </div>
                  <span style={{ color: 'var(--text-muted)', fontWeight: 600 }}>{skill.count} Mentors</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* USER SKILL GAP ANALYSIS */}
      <div className="card">
        <h3 className="card-title">
          <Zap size={18} style={{ color: 'var(--warning)' }} />
          Personal Skill Gap Analysis
        </h3>
        <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)', marginBottom: '24px' }}>
          Comparing your current learning tags in [Profile](file:///e:/skill%20project/frontend/src/pages/Profile.jsx) against the marketplace parameters:
        </p>

        {data.skillGapAnalysis.length === 0 ? (
          <div style={{ padding: '16px 0', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            No learning skills declared in profile. Add desired skills in settings to trigger gap insights!
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
            {data.skillGapAnalysis.map((gap, i) => (
              <div key={i} style={{
                background: 'var(--background)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h4 style={{ fontWeight: 700, fontSize: '0.95rem' }}>{gap.skill}</h4>
                  <span className={`badge ${gap.difficulty === 'Easy' ? 'badge-accepted' : gap.difficulty === 'Medium' ? 'badge-pending' : 'badge-declined'}`} style={{ fontSize: '0.65rem' }}>
                    Barter Match: {gap.difficulty}
                  </span>
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--text-muted)', borderBottom: '1px solid var(--border-color)', paddingBottom: '8px' }}>
                  <span>Market Supply: {gap.supplyCount} Mentors</span>
                  <span>Market Demand: {gap.demandCount} Learners</span>
                </div>

                <p style={{ fontSize: '0.775rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  {gap.recommendation}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* LEADERBOARD / CONTRIBUTORS */}
      <div className="card">
        <h3 className="card-title">
          <Award size={18} style={{ color: 'var(--warning)' }} />
          SkillChain Top Contributors
        </h3>
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '24px' }}>
          Leaderboard ranking of members who successfully completed active learning swaps:
        </p>

        {data.topContributors.length === 0 ? (
          <div style={{ padding: '16px 0', color: 'var(--text-muted)', fontSize: '0.9rem', textAlign: 'center' }}>
            No completed swaps registered in history database collections yet. Complete barters to trigger contributors rankings!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {data.topContributors.map((con, index) => (
              <div key={con.userId} style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '16px 20px',
                background: 'var(--background)',
                border: '1px solid var(--border-color)',
                borderRadius: 'var(--radius-md)'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <span style={{
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.25rem',
                    fontWeight: 800,
                    color: index === 0 ? '#d97706' : index === 1 ? 'var(--text-muted)' : '#b45309',
                    width: '24px'
                  }}>
                    #{index + 1}
                  </span>
                  
                  <img 
                    src={con.profilePhoto} 
                    alt={con.name} 
                    style={{ width: '40px', height: '40px', borderRadius: '50%', objectFit: 'cover' }} 
                  />

                  <div>
                    <div style={{ fontWeight: 650, fontSize: '0.925rem' }}>{con.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rating: ⭐ {con.rating.toFixed(1)}</div>
                  </div>
                </div>

                <span className="badge badge-completed" style={{ padding: '6px 12px', fontSize: '0.75rem', textTransform: 'none' }}>
                  {con.count} completed Swaps
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};

export default Analytics;
