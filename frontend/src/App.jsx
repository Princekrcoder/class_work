import { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser } from './services/api';
import UserForm from './components/UserForm';
import UserList from './components/UserList';
import Login from './components/Login';
import Signup from './components/Signup';

function App() {
  const [users, setUsers] = useState([]);
  const [editingUser, setEditingUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updatedId, setUpdatedId] = useState(null);
  
  // Auth State
  const [user, setUser] = useState(localStorage.getItem('username') || null);
  const [isRegistering, setIsRegistering] = useState(false);

  const fetchUsers = async () => {
    if (!user) return;
    try {
      setLoading(true);
      const response = await getUsers();
      setUsers(response.data);
    } catch (err) {
      console.error(err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      } else {
        showToast('Failed to fetch users. Is the backend running?', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUsers();
    }
  }, [user]);

  const showToast = (message, type = 'success') => {
    if (type === 'success') {
      setSuccess(message);
      setTimeout(() => setSuccess(''), 3000);
    } else {
      setError(message);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleLoginSuccess = (username) => {
    setUser(username);
    showToast(`Welcome back, ${username}!`);
  };

  const handleSignupSuccess = () => {
    setIsRegistering(false);
    showToast('Registration successful! Please login.');
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('username');
    setUser(null);
    setUsers([]);
    showToast('Logged out successfully');
  };

  const handleCreate = async (userData) => {
    try {
      await createUser(userData);
      fetchUsers();
      showToast('User added successfully!');
    } catch (err) {
      showToast('Failed to add user.', 'error');
    }
  };

  const handleUpdate = async (id, userData) => {
    try {
      await updateUser(id, userData);
      setUpdatedId(id);
      fetchUsers();
      setEditingUser(null);
      showToast('User updated successfully!');
      setTimeout(() => setUpdatedId(null), 2000);
    } catch (err) {
      showToast('Failed to update user.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteUser(id);
      fetchUsers();
      showToast('User deleted successfully!');
    } catch (err) {
      showToast('Failed to delete user.', 'error');
    }
  };

  return (
    <div className="container">
      {success && <div className="toast success-toast">{success}</div>}
      {error && <div className="toast error-toast">{error}</div>}

      <header>
        <h1>User Management (MySQL)</h1>
        <p className="subtitle">Secure CRUD Application with Node.js, MySQL & JWT</p>
        
        {user && (
          <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '1rem' }}>
            <span style={{ fontWeight: 600 }}>Hello, {user}!</span>
            <button onClick={handleLogout} className="btn btn-sm btn-delete">Logout</button>
          </div>
        )}
      </header>

      <main>
        {!user ? (
          isRegistering ? (
            <Signup 
              onSignupSuccess={handleSignupSuccess} 
              onSwitchToLogin={() => setIsRegistering(false)} 
            />
          ) : (
            <Login 
              onLoginSuccess={handleLoginSuccess} 
              onSwitchToSignup={() => setIsRegistering(true)} 
            />
          )
        ) : (
          <>
            <UserForm 
              onCreate={handleCreate} 
              onUpdate={handleUpdate} 
              editingUser={editingUser}
              setEditingUser={setEditingUser}
            />

            {loading ? (
              <div className="loader">Loading users data...</div>
            ) : (
              <UserList 
                users={users} 
                onEdit={(u) => { setEditingUser(u); window.scrollTo({ top: 0, behavior: 'smooth' }); }} 
                onDelete={handleDelete}
                updatedId={updatedId}
              />
            )}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
