import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Wallet.css';

const Wallet = () => {
  const [walletData, setWalletData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBankForm, setShowBankForm] = useState(false);
  const [showWithdrawForm, setShowWithdrawForm] = useState(false);
  const [bankDetails, setBankDetails] = useState({
    bank_account: '',
    bank_name: ''
  });
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    fetchWallet();
  }, []);

  const fetchWallet = async () => {
    try {
      const response = await axios.get('/wallet');
      setWalletData(response.data);
      setBankDetails({
        bank_account: response.data.bank_account || '',
        bank_name: response.data.bank_name || ''
      });
    } catch (error) {
      console.error('Error fetching wallet:', error);
      setMessage('Error loading wallet data');
    } finally {
      setLoading(false);
    }
  };

  const handleBankSubmit = async (e) => {
    e.preventDefault();
    setMessage('');

    try {
      await axios.put('/wallet/bank-details', bankDetails);
      setMessage('Bank details updated successfully!');
      setShowBankForm(false);
      fetchWallet();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error updating bank details');
    }
  };

  const handleWithdraw = async (e) => {
    e.preventDefault();
    setMessage('');

    if (!bankDetails.bank_account || !bankDetails.bank_name) {
      setMessage('Please add your bank account details first');
      setShowWithdrawForm(false);
      setShowBankForm(true);
      return;
    }

    try {
      const response = await axios.post('/wallet/withdraw', { amount: withdrawAmount });
      setMessage(response.data.message);
      setShowWithdrawForm(false);
      setWithdrawAmount('');
      fetchWallet();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Error processing withdrawal');
    }
  };

  if (loading) {
    return <div className="wallet-loading">Loading wallet...</div>;
  }

  if (!walletData) {
    return <div className="wallet-error">Error loading wallet data</div>;
  }

  return (
    <div className="wallet-container">
      <div className="wallet-header">
        <h2>💰 My Wallet</h2>
        <div className="wallet-balance">
          <span className="balance-label">Available Balance</span>
          <span className="balance-amount">Rs. {parseFloat(walletData.balance || 0).toFixed(2)}</span>
        </div>
      </div>

      {message && (
        <div className={`wallet-message ${message.includes('success') || message.includes('successfully') ? 'success' : 'error'}`}>
          {message}
        </div>
      )}

      <div className="wallet-actions">
        {!bankDetails.bank_account || !bankDetails.bank_name ? (
          <button 
            className="btn btn-primary" 
            onClick={() => setShowBankForm(true)}
          >
            Add Bank Details
          </button>
        ) : (
          <>
            <button 
              className="btn btn-primary" 
              onClick={() => setShowBankForm(true)}
            >
              Update Bank Details
            </button>
            <button 
              className="btn btn-success" 
              onClick={() => setShowWithdrawForm(true)}
              disabled={parseFloat(walletData.balance || 0) < 100}
            >
              Request Withdrawal
            </button>
            {parseFloat(walletData.balance || 0) < 100 && (
              <small style={{ color: '#666', marginLeft: '10px' }}>
                Minimum withdrawal: Rs. 100
              </small>
            )}
          </>
        )}
      </div>

      {showBankForm && (
        <div className="wallet-form-card">
          <h3>Bank Account Details</h3>
          <form onSubmit={handleBankSubmit}>
            <div className="form-group">
              <label>Bank Name</label>
              <input
                type="text"
                value={bankDetails.bank_name}
                onChange={(e) => setBankDetails({ ...bankDetails, bank_name: e.target.value })}
                placeholder="e.g., HBL, UBL, MCB"
                required
              />
            </div>
            <div className="form-group">
              <label>Account Number</label>
              <input
                type="text"
                value={bankDetails.bank_account}
                onChange={(e) => setBankDetails({ ...bankDetails, bank_account: e.target.value })}
                placeholder="Enter your account number"
                required
              />
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-primary">Save</button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => setShowBankForm(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {showWithdrawForm && (
        <div className="wallet-form-card">
          <h3>Request Withdrawal</h3>
          <p style={{ marginBottom: '20px', color: '#666' }}>
            Withdraw to: <strong>{bankDetails.bank_name}</strong> - {bankDetails.bank_account}
          </p>
          <form onSubmit={handleWithdraw}>
            <div className="form-group">
              <label>Amount (Rs.)</label>
              <input
                type="number"
                value={withdrawAmount}
                onChange={(e) => setWithdrawAmount(e.target.value)}
                placeholder="Minimum: 100"
                min="100"
                max={walletData.balance}
                step="0.01"
                required
              />
              <small style={{ color: '#666' }}>
                Available: Rs. {parseFloat(walletData.balance || 0).toFixed(2)}
              </small>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn btn-success">Submit Request</button>
              <button 
                type="button" 
                className="btn btn-secondary" 
                onClick={() => {
                  setShowWithdrawForm(false);
                  setWithdrawAmount('');
                }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="wallet-transactions">
        <h3>Transaction History</h3>
        {walletData.transactions && walletData.transactions.length > 0 ? (
          <table className="wallet-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Amount</th>
                <th>Description</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {walletData.transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <td>{new Date(transaction.created_at).toLocaleString()}</td>
                  <td>
                    <span className={`transaction-type ${transaction.transaction_type}`}>
                      {transaction.transaction_type === 'credit' ? '➕ Credit' : '➖ Debit'}
                    </span>
                  </td>
                  <td className={transaction.transaction_type === 'credit' ? 'amount-credit' : 'amount-debit'}>
                    {transaction.transaction_type === 'credit' ? '+' : '-'}Rs. {parseFloat(transaction.amount).toFixed(2)}
                  </td>
                  <td>{transaction.description}</td>
                  <td>
                    <span className={`status-badge status-${transaction.status}`}>
                      {transaction.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p style={{ textAlign: 'center', color: '#666', padding: '20px' }}>
            No transactions yet
          </p>
        )}
      </div>
    </div>
  );
};

export default Wallet;



