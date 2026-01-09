import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../components/Header';
import Wallet from '../components/Wallet';

const UserDashboard = () => {
  const [violations, setViolations] = useState([]);
  const [rewardPoints, setRewardPoints] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    vehicle_number: '',
    violation_type: '',
    location: '',
    description: '',
    image: null
  });
  const [imagePreview, setImagePreview] = useState(null);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState('violations'); // 'violations' or 'wallet'

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const response = await axios.get('/user/dashboard');
      setViolations(response.data.violations);
      setRewardPoints(response.data.reward_points);
    } catch (error) {
      console.error('Error fetching dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    if (e.target.name === 'image') {
      const file = e.target.files[0];
      setFormData({ ...formData, image: file });
      if (file) {
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreview(reader.result);
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    const formDataToSend = new FormData();
    formDataToSend.append('vehicle_number', formData.vehicle_number);
    formDataToSend.append('violation_type', formData.violation_type);
    formDataToSend.append('location', formData.location);
    formDataToSend.append('description', formData.description);
    formDataToSend.append('image', formData.image);

    try {
      await axios.post('/user/report-violation', formDataToSend, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });
      setMessage('Violation reported successfully!');
      setFormData({
        vehicle_number: '',
        violation_type: '',
        location: '',
        description: '',
        image: null
      });
      setImagePreview(null);
      setShowForm(false);
      fetchDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error reporting violation');
    }
  };

  const getStatusBadge = (status) => {
    const badges = {
      pending: <span className="badge badge-pending">Pending</span>,
      approved: <span className="badge badge-approved">Approved</span>,
      rejected: <span className="badge badge-rejected">Rejected</span>
    };
    return badges[status] || status;
  };

  if (loading) {
    return (
      <>
        <Header title="User Dashboard" />
        <div className="container">Loading...</div>
      </>
    );
  }

  return (
    <>
      <Header title="User Dashboard" />
      <div className="container">
        <div className="dashboard-tabs">
          <button 
            className={`tab-button ${activeTab === 'violations' ? 'active' : ''}`}
            onClick={() => setActiveTab('violations')}
          >
            📋 My Reports
          </button>
          <button 
            className={`tab-button ${activeTab === 'wallet' ? 'active' : ''}`}
            onClick={() => setActiveTab('wallet')}
          >
            💰 Wallet
          </button>
        </div>

        {activeTab === 'wallet' ? (
          <Wallet />
        ) : (
          <>
            <div className="dashboard-header">
              <h2>My Violation Reports</h2>
              <div>
                <span style={{ fontSize: '18px', marginRight: '20px' }}>
                  Reward Points: <strong>{rewardPoints}</strong>
                </span>
                <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                  {showForm ? 'Cancel' : 'Report Violation'}
                </button>
              </div>
            </div>

        {message && (
          <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        {showForm && (
          <div className="card">
            <h3>Report Traffic Violation</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Vehicle Number</label>
                <input
                  type="text"
                  name="vehicle_number"
                  value={formData.vehicle_number}
                  onChange={handleChange}
                  placeholder="ABC-123"
                  required
                />
              </div>
              <div className="form-group">
                <label>Violation Type</label>
                <select
                  name="violation_type"
                  value={formData.violation_type}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select violation type</option>
                  <option value="Speeding">Speeding</option>
                  <option value="Red Light Violation">Red Light Violation</option>
                  <option value="Wrong Parking">Wrong Parking</option>
                  <option value="No Helmet">No Helmet</option>
                  <option value="No Seatbelt">No Seatbelt</option>
                  <option value="Wrong Lane">Wrong Lane</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="form-group">
                <label>Location</label>
                <input
                  type="text"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="Street name, City"
                  required
                />
              </div>
              <div className="form-group">
                <label>Description</label>
                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the violation..."
                />
              </div>
              <div className="form-group">
                <label>Upload Image</label>
                <input
                  type="file"
                  name="image"
                  accept="image/*"
                  onChange={handleChange}
                  required
                />
                {imagePreview && (
                  <img src={imagePreview} alt="Preview" className="image-preview" />
                )}
              </div>
              <button type="submit" className="btn btn-primary">
                Submit Report
              </button>
            </form>
          </div>
        )}

        <div className="card">
          <h3>My Reports</h3>
          {violations.length === 0 ? (
            <p>No violations reported yet.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Vehicle Number</th>
                  <th>Violation Type</th>
                  <th>Location</th>
                  <th>Status</th>
                  <th>Reported At</th>
                </tr>
              </thead>
              <tbody>
                {violations.map((violation) => (
                  <tr key={violation.id}>
                    <td>{violation.id}</td>
                    <td>{violation.vehicle_number}</td>
                    <td>{violation.violation_type}</td>
                    <td>{violation.location}</td>
                    <td>{getStatusBadge(violation.status)}</td>
                    <td>{new Date(violation.reported_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
          </>
        )}
      </div>
    </>
  );
};

export default UserDashboard;

