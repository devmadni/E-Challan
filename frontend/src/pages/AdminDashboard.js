import React, { useState, useEffect } from 'react';
import axios from 'axios';
import Header from '../components/Header';

const AdminDashboard = () => {
  const [violations, setViolations] = useState([]);
  const [statistics, setStatistics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);
  const [approveData, setApproveData] = useState({ violation_id: null, fine_amount: '' });
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchViolations();
    fetchStatistics();
  }, []);

  const fetchViolations = async () => {
    try {
      const response = await axios.get('/admin/violations');
      setViolations(response.data);
    } catch (error) {
      console.error('Error fetching violations:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await axios.get('/admin/statistics');
      setStatistics(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    }
  };

  const handleApprove = async () => {
    if (!approveData.violation_id || !approveData.fine_amount) {
      setMessage('Please enter fine amount');
      return;
    }

    try {
      await axios.post('/admin/approve', {
        violation_id: approveData.violation_id,
        fine_amount: parseFloat(approveData.fine_amount)
      });
      setMessage('Violation approved and challan issued successfully!');
      setApproveData({ violation_id: null, fine_amount: '' });
      fetchViolations();
      fetchStatistics();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error approving violation');
    }
  };

  const handleReject = async (violationId) => {
    if (!window.confirm('Are you sure you want to reject this violation?')) {
      return;
    }

    try {
      await axios.post('/admin/reject', { violation_id: violationId });
      setMessage('Violation rejected successfully!');
      fetchViolations();
      fetchStatistics();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error rejecting violation');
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

  const openImageModal = (imagePath) => {
    // Handle both relative and absolute paths
    const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
    const imageUrl = imagePath.startsWith('http') 
      ? imagePath 
      : imagePath.startsWith('/') 
        ? `${baseUrl}${imagePath}`
        : `${baseUrl}/${imagePath}`;
    setSelectedImage(imageUrl);
  };

  const closeImageModal = () => {
    setSelectedImage(null);
  };

  if (loading) {
    return (
      <>
        <Header title="Admin Dashboard" />
        <div className="container">Loading...</div>
      </>
    );
  }

  return (
    <>
      <Header title="Admin Dashboard" />
      <div className="container">
        <h2>Admin Dashboard</h2>

        {message && (
          <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-error'}`}>
            {message}
          </div>
        )}

        {statistics && (
          <div className="stats-grid">
            <div className="stat-card">
              <h3>Total Violations</h3>
              <div className="value">{statistics.total_violations}</div>
            </div>
            <div className="stat-card">
              <h3>Pending Reviews</h3>
              <div className="value">{statistics.pending_violations}</div>
            </div>
            <div className="stat-card">
              <h3>Approved</h3>
              <div className="value">{statistics.approved_violations}</div>
            </div>
            <div className="stat-card">
              <h3>Total Challans</h3>
              <div className="value">{statistics.total_challans}</div>
            </div>
            <div className="stat-card">
              <h3>Total Fines</h3>
              <div className="value">Rs. {statistics.total_fines.toLocaleString()}</div>
            </div>
          </div>
        )}

        <div className="card">
          <h3>All Violation Reports</h3>
          {violations.length === 0 ? (
            <p>No violations to review.</p>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Reporter</th>
                  <th>Vehicle Number</th>
                  <th>Violation Type</th>
                  <th>Location</th>
                  <th>Image</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {violations.map((violation) => (
                  <tr key={violation.id}>
                    <td>{violation.id}</td>
                    <td>{violation.reporter_name}</td>
                    <td>{violation.vehicle_number}</td>
                    <td>{violation.violation_type}</td>
                    <td>{violation.location}</td>
                    <td>
                      <img
                        src={(() => {
                          const baseUrl = process.env.REACT_APP_API_URL || 'http://localhost:5000';
                          const imagePath = violation.image_path;
                          return imagePath.startsWith('http') 
                            ? imagePath 
                            : imagePath.startsWith('/') 
                              ? `${baseUrl}${imagePath}`
                              : `${baseUrl}/${imagePath}`;
                        })()}
                        alt="Violation"
                        className="violation-image"
                        onClick={() => openImageModal(violation.image_path)}
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/300x200?text=Image+Not+Found';
                        }}
                      />
                    </td>
                    <td>{getStatusBadge(violation.status)}</td>
                    <td>
                      {violation.status === 'pending' ? (
                        <div className="actions">
                          <div style={{ marginBottom: '10px' }}>
                            <input
                              type="number"
                              placeholder="Fine amount"
                              value={approveData.violation_id === violation.id ? approveData.fine_amount : ''}
                              onChange={(e) =>
                                setApproveData({
                                  violation_id: violation.id,
                                  fine_amount: e.target.value
                                })
                              }
                              style={{ width: '120px', padding: '5px', marginRight: '5px' }}
                            />
                            <button
                              className="btn btn-success"
                              onClick={handleApprove}
                              disabled={approveData.violation_id !== violation.id}
                            >
                              Approve
                            </button>
                          </div>
                          <button
                            className="btn btn-danger"
                            onClick={() => handleReject(violation.id)}
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span>Processed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {selectedImage && (
        <div className="modal" onClick={closeImageModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <span className="close-modal" onClick={closeImageModal}>&times;</span>
            <img src={selectedImage} alt="Violation" />
          </div>
        </div>
      )}
    </>
  );
};

export default AdminDashboard;

