import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { users } from '../users';
import './UserDetailsPage.css';

const UserDetailsPage = () => {
  const { id } = useParams();
  const user = users.find(u => u.id === parseInt(id));

  if (!user) {
    return <div>User not found</div>;
  }

  return (
    <div className="user-details-container">
      <Link to="/dashboard">← Back to User List</Link>
      <h1>{user.name}</h1>
      <div className="user-details-grid">
        <div className="user-details-card">
          <h2>User Info</h2>
          <p><strong>Email:</strong> {user.email}</p>
          <p><strong>Status:</strong> {user.status}</p>
          <p><strong>Joined:</strong> {user.joined}</p>
          <p><strong>Last Login:</strong> {user.lastLogin}</p>
        </div>
        <div className="user-details-card">
          <h2>Balance</h2>
          <p className="balance">${user.balance.toFixed(2)}</p>
        </div>
        <div className="user-details-card full-width">
          <h2>Transactions</h2>
          <ul>
            {user.transactions.map(tx => (
              <li key={tx.id}>{tx.date}: {tx.type} - ${Math.abs(tx.amount)}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default UserDetailsPage;