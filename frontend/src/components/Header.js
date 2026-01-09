import React from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import './Header.css';

const Header = ({ title }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      logout();
      navigate('/');
    }
  };

  return (
    <header className="header">
      <div className="header-content">
        <h1>{title || 'Community e-Challan System'}</h1>
        <div className="header-actions">
          {user && (
            <>
              <span>Welcome, {user.name}</span>
              {user.role === 'admin' && <span className="badge-admin">Admin</span>}
              {user.role === 'user' && (
                <span className="reward-points">Points: {user.reward_points || 0}</span>
              )}
              <button className="btn btn-secondary" onClick={handleLogout}>
                Logout
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;

