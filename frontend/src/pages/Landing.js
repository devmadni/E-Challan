import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Landing.css';

const Landing = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // If user is logged in, redirect to appropriate dashboard
  React.useEffect(() => {
    if (user) {
      if (user.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/dashboard');
      }
    }
  }, [user, navigate]);

  return (
    <div className="landing-page">
      <nav className="landing-nav">
        <div className="nav-container">
          <div className="logo">
            <h1>🚗 e-Challan System</h1>
          </div>
          <div className="nav-links">
            <Link to="/login" className="nav-link">Login</Link>
            <Link to="/register" className="nav-link btn-primary">Sign Up</Link>
          </div>
        </div>
      </nav>

      <section className="hero-section">
        <div className="hero-content">
          <h1 className="hero-title">Community e-Challan System</h1>
          <p className="hero-subtitle">
            Report traffic violations, help make roads safer, and earn reward points
          </p>
          <div className="hero-buttons">
            <Link to="/register" className="btn btn-hero-primary">
              Get Started
            </Link>
            <Link to="/login" className="btn btn-hero-secondary">
              Login
            </Link>
          </div>
        </div>
      </section>

      <section className="features-section">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">📸</div>
              <h3>Report Violations</h3>
              <p>Capture and report traffic violations with photos and details</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">✅</div>
              <h3>Admin Review</h3>
              <p>Administrators review and verify reported violations</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">🎫</div>
              <h3>E-Challan Issued</h3>
              <p>Approved violations result in e-challans being issued</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">⭐</div>
              <h3>Earn Rewards</h3>
              <p>Get reward points for successfully reporting violations</p>
            </div>
          </div>
        </div>
      </section>

      <section className="info-section">
        <div className="container">
          <div className="info-content">
            <h2>Make Your Community Safer</h2>
            <p>
              Join thousands of citizens working together to improve road safety. 
              Your reports help authorities take action against traffic violations 
              and make our roads safer for everyone.
            </p>
            <ul className="info-list">
              <li>✓ Easy violation reporting with photo upload</li>
              <li>✓ Real-time status tracking</li>
              <li>✓ Reward points for verified reports</li>
              <li>✓ Secure and transparent process</li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="container">
          <p>&copy; 2024 Community e-Challan System. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

