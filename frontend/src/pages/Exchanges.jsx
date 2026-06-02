import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Repeat, 
  Check, 
  X, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ArrowRight
} from 'lucide-react';

const Exchanges = () => {
  const { user, exchanges, updateExchangeStatus } = useAuth();
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' | 'accepted' | 'completed'

  if (!user) return null;

  // Filter exchanges based on status
  const pendingIncoming = exchanges.filter(ex => ex.status === 'pending' && ex.receiverId._id === user._id);
  const pendingOutgoing = exchanges.filter(ex => ex.status === 'pending' && ex.senderId._id === user._id);
  const acceptedExchanges = exchanges.filter(ex => ex.status === 'accepted');
  const completedExchanges = exchanges.filter(ex => ex.status === 'completed');

  const handleStatusUpdate = async (id, status) => {
    await updateExchangeStatus(id, status);
  };

  const renderExchangeCard = (ex, type) => {
    const isSender = ex.senderId._id === user._id;
    const partner = isSender ? ex.receiverId : ex.senderId;

    return (
      <div key={ex._id} className="card" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '20px',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* Profile and skill details */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <img 
            src={partner.profilePhoto} 
            alt={partner.name} 
            style={{ width: '48px', height: '48px', borderRadius: '50%', objectFit: 'cover', border: '2px solid var(--border-color)' }} 
          />
          <div>
            <h4 style={{ fontFamily: 'var(--font-display)', fontWeight: 650, fontSize: '0.975rem' }}>{partner.name}</h4>
            
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              marginTop: '4px',
              flexWrap: 'wrap'
            }}>
              <span>You Teach:</span>
              <span className="badge badge-teach" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>
                {isSender ? ex.teachSkill : ex.learnSkill}
              </span>
              <ArrowRight size={12} />
              <span>You Learn:</span>
              <span className="badge badge-learn" style={{ fontSize: '0.7rem', padding: '2px 6px' }}>
                {isSender ? ex.learnSkill : ex.teachSkill}
              </span>
            </div>
            
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginTop: '6px' }}>
              Proposed: {new Date(ex.createdAt).toLocaleDateString()}
            </span>
          </div>
        </div>

        {/* Action controllers */}
        <div style={{ display: 'flex', gap: '10px' }}>
          {type === 'incoming' && (
            <>
              <button 
                className="btn btn-secondary" 
                style={{ padding: '8px 14px', fontSize: '0.8rem', color: 'var(--error)' }}
                onClick={() => handleStatusUpdate(ex._id, 'declined')}
              >
                <X size={14} /> Decline
              </button>
              <button 
                className="btn btn-primary" 
                style={{ padding: '8px 14px', fontSize: '0.8rem' }}
                onClick={() => handleStatusUpdate(ex._id, 'accepted')}
              >
                <Check size={14} /> Accept
              </button>
            </>
          )}

          {type === 'outgoing' && (
            <span className="badge badge-pending" style={{ padding: '8px 12px' }}>
              <Clock size={12} /> Pending Response
            </span>
          )}

          {type === 'accepted' && (
            <button 
              className="btn btn-primary" 
              style={{ padding: '8px 14px', fontSize: '0.8rem', background: 'var(--secondary)' }}
              onClick={() => handleStatusUpdate(ex._id, 'completed')}
            >
              <CheckCircle2 size={14} /> Mark Completed
            </button>
          )}

          {type === 'completed' && (
            <span className="badge badge-completed" style={{ padding: '8px 12px' }}>
              <CheckCircle2 size={12} /> Verified Completed
            </span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* HEADER */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 700, marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Repeat size={24} style={{ color: 'var(--primary)' }} />
          Exchange Requests Hub
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>
          Monitor pending, accepted, and historically completed skill barter contracts.
        </p>
      </div>

      {/* TABS GRID ROW */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid var(--border-color)',
        marginBottom: '32px',
        gap: '24px'
      }}>
        <button 
          style={{
            padding: '12px 4px',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'pending' ? 600 : 500,
            color: activeTab === 'pending' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'pending' ? '2px solid var(--primary)' : '2px solid transparent',
            cursor: 'pointer'
          }}
          onClick={() => setActiveTab('pending')}
        >
          Pending Requests ({pendingIncoming.length + pendingOutgoing.length})
        </button>
        <button 
          style={{
            padding: '12px 4px',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'accepted' ? 600 : 500,
            color: activeTab === 'accepted' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'accepted' ? '2px solid var(--primary)' : '2px solid transparent',
            cursor: 'pointer'
          }}
          onClick={() => setActiveTab('accepted')}
        >
          Active Exchanges ({acceptedExchanges.length})
        </button>
        <button 
          style={{
            padding: '12px 4px',
            fontSize: '0.95rem',
            fontWeight: activeTab === 'completed' ? 600 : 500,
            color: activeTab === 'completed' ? 'var(--primary)' : 'var(--text-muted)',
            borderBottom: activeTab === 'completed' ? '2px solid var(--primary)' : '2px solid transparent',
            cursor: 'pointer'
          }}
          onClick={() => setActiveTab('completed')}
        >
          Completed Swaps ({completedExchanges.length})
        </button>
      </div>

      {/* TAB CONTENT PANELS */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
        
        {/* PENDING TAB */}
        {activeTab === 'pending' && (
          <>
            {/* INCOMING */}
            <div>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 600, marginBottom: '16px' }}>
                Incoming Proposals ({pendingIncoming.length})
              </h3>
              {pendingIncoming.length === 0 ? (
                <div className="card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No pending incoming skill barter proposals.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {pendingIncoming.map(ex => renderExchangeCard(ex, 'incoming'))}
                </div>
              )}
            </div>

            {/* OUTGOING */}
            <div style={{ marginTop: '24px' }}>
              <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', fontWeight: 600, marginBottom: '16px' }}>
                Sent Proposals ({pendingOutgoing.length})
              </h3>
              {pendingOutgoing.length === 0 ? (
                <div className="card" style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  No outgoing proposals. Propose barters on the marketplace!
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {pendingOutgoing.map(ex => renderExchangeCard(ex, 'outgoing'))}
                </div>
              )}
            </div>
          </>
        )}

        {/* ACTIVE TAB */}
        {activeTab === 'accepted' && (
          <div>
            {acceptedExchanges.length === 0 ? (
              <div className="card" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No ongoing active exchanges. Accept pending requests or connect on the marketplace!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {acceptedExchanges.map(ex => renderExchangeCard(ex, 'accepted'))}
              </div>
            )}
          </div>
        )}

        {/* COMPLETED TAB */}
        {activeTab === 'completed' && (
          <div>
            {completedExchanges.length === 0 ? (
              <div className="card" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-muted)' }}>
                No completed exchanges logged in history database records yet.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {completedExchanges.map(ex => renderExchangeCard(ex, 'completed'))}
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default Exchanges;
