import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [allUsers, setAllUsers] = useState([]);
  const [exchanges, setExchanges] = useState([]);
  const [error, setError] = useState(null);
  const [notifications, setNotifications] = useState([]);
  
  // Semantic Recommendations States
  const [aiRecs, setAiRecs] = useState({ mentors: [], learners: [] });
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Fetch token helper
  const getHeaders = () => {
    const token = localStorage.getItem('skillchain_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  // Load user session on refresh
  useEffect(() => {
    const bootstrapSession = async () => {
      const token = localStorage.getItem('skillchain_token');
      if (token) {
        try {
          const res = await fetch(`${API_BASE_URL}/users/me`, {
            method: 'GET',
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await res.json();
          if (res.ok) {
            setUser(data);
          } else {
            // Token invalid or expired
            logout();
          }
        } catch (err) {
          console.error('Session restore failed:', err);
          logout();
        }
      }
      setLoading(false);
    };

    bootstrapSession();
  }, []);

  // Fetch users directory, exchanges, and AI recommendations on user load
  useEffect(() => {
    const fetchCoreData = async () => {
      if (user) {
        try {
          const token = localStorage.getItem('skillchain_token');
          
          // 1. Fetch Users List
          const uRes = await fetch(`${API_BASE_URL}/users`);
          const uData = await uRes.json();
          if (uRes.ok) {
            setAllUsers(uData.filter(u => u._id !== user._id));
          }

          // 2. Fetch Exchanges Contracts
          const eRes = await fetch(`${API_BASE_URL}/exchanges`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const eData = await eRes.json();
          if (eRes.ok) {
            setExchanges(eData);
          }

          // 3. Fetch AI Semantic Recommendations
          setLoadingRecs(true);
          const aRes = await fetch(`${API_BASE_URL}/ai/recommendations`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const aData = await aRes.json();
          setLoadingRecs(false);
          
          if (aRes.ok) {
            setAiRecs(aData);
          }

        } catch (err) {
          console.error('Failed to query MERN directories:', err);
          setError('Failed to fetch platform listings from MongoDB server.');
          setLoadingRecs(false);
        }
      }
    };

    if (!loading) {
      fetchCoreData();
    }
  }, [user, loading]);

  const login = async (email, password) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });
      const data = await response.json();
      
      if (response.ok) {
        setUser(data.user);
        localStorage.setItem('skillchain_token', data.token);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Invalid credentials entered.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Database connection failed. Please ensure MongoDB & API server are running.' };
    }
  };

  const signup = async (name, email, password, skillsTeach = [], skillsLearn = []) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, skillsTeach, skillsLearn })
      });
      const data = await response.json();

      if (response.ok) {
        setUser(data.user);
        localStorage.setItem('skillchain_token', data.token);
        return { success: true };
      } else {
        const errorMsg = data.details ? `${data.error}: ${data.details}` : (data.error || 'Sign up registration failed.');
        return { success: false, error: errorMsg };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Connection to MERN server failed.' };
    }
  };

  const logout = () => {
    setUser(null);
    setAllUsers([]);
    setExchanges([]);
    localStorage.removeItem('skillchain_token');
  };

  const updateProfile = async (updates) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(updates)
      });
      const data = await response.json();

      if (response.ok) {
        setUser(data.user);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Profile update failed.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Server connection failed.' };
    }
  };

  const deleteAccount = async () => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/users/me`, {
        method: 'DELETE',
        headers: getHeaders()
      });
      if (response.ok) {
        logout();
        return { success: true };
      } else {
        const data = await response.json();
        return { success: false, error: data.error || 'Failed to remove account.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Failed to contact database server.' };
    }
  };

  const sendExchangeRequest = async (receiverId, teachSkill, learnSkill) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/exchanges`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ receiverId, teachSkill, learnSkill })
      });
      const data = await response.json();

      if (response.ok) {
        setExchanges(prev => [data.exchange, ...prev]);
        
        // Add reactive notification toast
        const targetName = allUsers.find(u => u._id === receiverId)?.name || 'Collaborator';
        setNotifications(prev => [
          {
            id: Math.random(),
            message: `Proposal submitted to ${targetName}: teaching ${teachSkill}`,
            read: false
          },
          ...prev
        ]);
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Failed to submit proposal.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Failed to communicate exchange request to server.' };
    }
  };

  const updateExchangeStatus = async (exchangeId, status) => {
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/exchanges/${exchangeId}/status`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ status })
      });
      const data = await response.json();

      if (response.ok) {
        setExchanges(prev => prev.map(ex => ex._id === exchangeId ? data.exchange : ex));
        
        // Set update status message
        const ex = exchanges.find(e => e._id === exchangeId);
        if (ex) {
          const partnerName = ex.senderId._id === user._id ? ex.receiverId.name : ex.senderId.name;
          setNotifications(prev => [
            {
              id: Math.random(),
              message: `Swap contract with ${partnerName} is now ${status}!`,
              read: false
            },
            ...prev
          ]);
        }
        return { success: true };
      } else {
        return { success: false, error: data.error || 'Status change rejected.' };
      }
    } catch (err) {
      console.error(err);
      return { success: false, error: 'Failed to record swap update.' };
    }
  };

  const markNotificationsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
  };

  return (
    <AuthContext.Provider value={{
      user,
      loading,
      allUsers,
      exchanges,
      notifications,
      error,
      aiRecs,
      loadingRecs,
      login,
      signup,
      logout,
      updateProfile,
      deleteAccount,
      sendExchangeRequest,
      updateExchangeStatus,
      markNotificationsRead
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
