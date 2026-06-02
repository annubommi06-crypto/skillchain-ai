import React from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Repeat, 
  ArrowRight, 
  BookOpen, 
  ShieldCheck, 
  Zap, 
  Users, 
  Code, 
  Palette, 
  Award,
  Globe
} from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: BookOpen,
      title: 'Barter Education',
      description: 'Trade your expertise in code, design, or business planning directly for lessons in painting, copywriting, or guitar playing.'
    },
    {
      icon: Users,
      title: 'Collaborative Networking',
      description: 'Build valuable professional and creative partnerships. Make genuine connections rooted in mutual growth rather than transactional pricing.'
    },
    {
      icon: ShieldCheck,
      title: 'Verified Skill Reviews',
      description: 'Receive verified endorsements and ratings from peers after each completed session to strengthen your public platform authority.'
    },
    {
      icon: Zap,
      title: 'Zero Currency Friction',
      description: 'Skip the standard paywalls and banking protocols. Share high-value training instantly by exchanging equivalent instructional time.'
    }
  ];

  const steps = [
    {
      step: '01',
      title: 'Create Your Profile',
      description: 'Setup your digital card, detail your learning history, and upload a professional profile summary.'
    },
    {
      step: '02',
      title: 'Catalog Your Skills',
      description: 'Declare your skills to teach (Green tags) and skills you want to learn (Indigo tags) in our granular index.'
    },
    {
      step: '03',
      title: 'Match & Propose',
      description: 'Browse targeted lists of members with complementary tags, select match targets, and propose swaps.'
    },
    {
      step: '04',
      title: 'Conduct the Swap',
      description: 'Connect directly over video, co-workspace sessions, or chats, and review each other to earn certified badges.'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--background)', overflowX: 'hidden' }}>
      {/* LANDING HEADER */}
      <header style={{
        height: '80px',
        padding: '0 40px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        borderBottom: '1px solid var(--border-color)',
        background: 'var(--bg-sidebar)',
        backdropFilter: 'blur(12px)',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div style={{
            width: '36px',
            height: '36px',
            borderRadius: 'var(--radius-md)',
            background: 'linear-gradient(135deg, var(--primary), var(--accent))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white'
          }}>
            <Repeat size={18} />
          </div>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontSize: '1.4rem',
            fontWeight: 700,
            background: 'linear-gradient(135deg, var(--text-main) 30%, var(--primary))',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>SkillChain AI</span>
        </div>

        <div style={{ display: 'flex', gap: '16px', marginLeft: 'auto' }}>
          <button className="btn btn-secondary" onClick={() => navigate('/login')}>Sign In</button>
          <button className="btn btn-primary" onClick={() => navigate('/signup')}>Get Started</button>
        </div>
      </header>

      {/* HERO SECTION */}
      <section style={{
        background: 'var(--gradient-hero)',
        padding: '100px 40px 120px 40px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center',
        position: 'relative'
      }}>
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '8px',
          background: 'var(--glass-bg)',
          border: '1px solid var(--border-color)',
          padding: '6px 16px',
          borderRadius: 'var(--radius-xl)',
          fontSize: '0.825rem',
          fontWeight: 600,
          color: 'var(--primary)',
          marginBottom: '28px',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <span style={{ width: '8px', height: '8px', background: 'var(--secondary)', borderRadius: '50%' }}></span>
          The Future of Collaborative Learning is cashless
        </div>

        <h1 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '3.75rem',
          fontWeight: 800,
          lineHeight: 1.15,
          letterSpacing: '-1.5px',
          maxWidth: '850px',
          marginBottom: '24px',
          color: 'var(--text-main)'
        }}>
          Barter Your Knowledge.<br />
          <span style={{
            background: 'linear-gradient(135deg, var(--primary) 0%, var(--accent) 70%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent'
          }}>Unlock Collective Intelligence.</span>
        </h1>

        <p style={{
          fontSize: '1.15rem',
          color: 'var(--text-muted)',
          maxWidth: '650px',
          marginBottom: '40px',
          lineHeight: 1.6
        }}>
          SkillChain AI connects creators, developers, designers, and business minds who exchange knowledge and skills. Learn what you need by teaching what you love.
        </p>

        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button 
            className="btn btn-primary" 
            style={{ padding: '14px 28px', fontSize: '1.05rem' }}
            onClick={() => navigate('/signup')}
          >
            Start Exchanging <ArrowRight size={18} />
          </button>
          <button 
            className="btn btn-secondary" 
            style={{ padding: '14px 28px', fontSize: '1.05rem' }}
            onClick={() => {
              const element = document.getElementById('how-it-works');
              element?.scrollIntoView({ behavior: 'smooth' });
            }}
          >
            See How It Works
          </button>
        </div>

        {/* Ambient background glow dots */}
        <div style={{
          position: 'absolute',
          top: '20%',
          left: '15%',
          width: '200px',
          height: '200px',
          background: 'var(--primary-light)',
          borderRadius: '50%',
          filter: 'blur(100px)',
          zIndex: 0
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: '10%',
          right: '15%',
          width: '250px',
          height: '250px',
          background: 'var(--accent-light)',
          borderRadius: '50%',
          filter: 'blur(100px)',
          zIndex: 0
        }}></div>
      </section>

      {/* VALUE PROP GRAPHIC GRID */}
      <section style={{ padding: '80px 40px', maxWidth: '1200px', margin: '0 auto' }}>
        <h2 style={{
          fontFamily: 'var(--font-display)',
          fontSize: '2.25rem',
          fontWeight: 700,
          textAlign: 'center',
          marginBottom: '50px',
          letterSpacing: '-0.5px'
        }}>Why Barter on SkillChain AI?</h2>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '30px'
        }}>
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div key={i} className="card" style={{ padding: '32px' }}>
                <div style={{
                  width: '50px',
                  height: '50px',
                  borderRadius: 'var(--radius-md)',
                  background: 'var(--primary-light)',
                  color: 'var(--primary)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '20px'
                }}>
                  <Icon size={24} />
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 600, marginBottom: '10px' }}>{f.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.925rem', lineHeight: 1.6 }}>{f.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section id="how-it-works" style={{
        background: 'var(--bg-sidebar)',
        padding: '100px 40px',
        borderTop: '1px solid var(--border-color)',
        borderBottom: '1px solid var(--border-color)'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '60px' }}>
            <h2 style={{
              fontFamily: 'var(--font-display)',
              fontSize: '2.25rem',
              fontWeight: 700,
              marginBottom: '16px',
              letterSpacing: '-0.5px'
            }}>How It Works</h2>
            <p style={{ color: 'var(--text-muted)', maxWidth: '600px', margin: '0 auto' }}>Getting started is simple, elegant, and takes less than five minutes.</p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '30px'
          }}>
            {steps.map((s, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', position: 'relative' }}>
                <span style={{
                  fontFamily: 'var(--font-display)',
                  fontSize: '4rem',
                  fontWeight: 800,
                  background: 'linear-gradient(180deg, var(--primary-light) 0%, transparent 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  lineHeight: 1,
                  marginBottom: '10px'
                }}>{s.step}</span>
                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 600, marginBottom: '12px' }}>{s.title}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6 }}>{s.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section style={{
        padding: '120px 40px',
        textAlign: 'center',
        background: 'var(--gradient-card)',
        position: 'relative'
      }}>
        <div style={{ maxWidth: '800px', margin: '0 auto', padding: '60px 40px', background: 'var(--glass-bg)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-xl)', boxShadow: 'var(--shadow-lg)' }}>
          <h2 style={{
            fontFamily: 'var(--font-display)',
            fontSize: '2.5rem',
            fontWeight: 800,
            marginBottom: '20px',
            letterSpacing: '-0.5px'
          }}>Ready to Trade Your Talents?</h2>
          <p style={{
            color: 'var(--text-muted)',
            fontSize: '1.05rem',
            lineHeight: 1.6,
            maxWidth: '550px',
            margin: '0 auto 32px auto'
          }}>Join thousands of designers, developers, and writers growing together through collaborative bartering.</p>
          <button 
            className="btn btn-primary" 
            style={{ padding: '14px 36px', fontSize: '1.05rem' }}
            onClick={() => navigate('/signup')}
          >
            Create Your Free Account <ArrowRight size={18} />
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer style={{
        padding: '40px',
        borderTop: '1px solid var(--border-color)',
        background: 'var(--bg-sidebar)',
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        alignItems: 'center',
        maxWidth: '1200px',
        margin: '0 auto',
        gap: '20px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <div style={{ width: '24px', height: '24px', borderRadius: '4px', background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
            <Repeat size={12} />
          </div>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.95rem' }}>SkillChain AI</span>
        </div>
        <p style={{ fontSize: '0.825rem', color: 'var(--text-muted)' }}>&copy; 2026 SkillChain AI Platform. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default LandingPage;
