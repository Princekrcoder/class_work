# Full-Stack MySQL CRUD Application (React + Node.js + JWT)

This README contains the complete source code for the **MySQL CRUD Application**. The app features a React frontend, Node.js/Express backend, MySQL database, and secure JWT Authentication.

---

## 📂 Project Structure

```text
mysql_app/
├── backend/
│   ├── server.js           # Express Server, MySQL Connection, Auth & CRUD Logic
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Signup.jsx      # Admin Registration
    │   │   ├── Login.jsx       # Admin Login
    │   │   ├── UserForm.jsx    # User CRUD Input Form
    │   │   └── UserList.jsx    # User Management Table
    │   ├── services/
    │   │   └── api.js          # Axios API Service with JWT Interceptor
    │   ├── App.jsx             # Main Application Logic & Auth State
    │   └── index.css           # Premium Styling & CSS Variables
    └── package.json
```

---

## 🖥️ Backend Code

### 1. `backend/server.js`
```javascript
const express = require('express');
const mysql = require('mysql2');
const bodyParser = require('body-parser');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const app = express();
const port = 3001;
const JWT_SECRET = 'your_jwt_secret_key';

app.use(cors());
app.use(bodyParser.json());

const db = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '1900146',
});

db.getConnection((err, connection) => {
    if (err) {
        console.error('MySQL connection failed:', err);
        return;
    }
    console.log('MySQL Connected');
    
    connection.query('CREATE DATABASE IF NOT EXISTS crud_db', (err) => {
        if (err) throw err;
        connection.query('USE crud_db', (err) => {
            if (err) throw err;
            
            const createUsersTable = `
                CREATE TABLE IF NOT EXISTS users (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    email VARCHAR(255) NOT NULL,
                    age INT NOT NULL
                )
            `;
            
            const createAdminsTable = `
                CREATE TABLE IF NOT EXISTS admins (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    username VARCHAR(255) NOT NULL UNIQUE,
                    email VARCHAR(255) NOT NULL UNIQUE,
                    password VARCHAR(255) NOT NULL
                )
            `;

            connection.query(createUsersTable, (err) => {
                if (err) throw err;
                connection.query(createAdminsTable, (err) => {
                    connection.release();
                    if (err) throw err;
                    console.log('Database tables ready');
                });
            });
        });
    });
});

// AUTH ROUTES
app.post('/mysql/register', async (req, res) => {
    const { username, email, password } = req.body;
    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        const sql = "INSERT INTO crud_db.admins (username, email, password) VALUES (?, ?, ?)";
        db.query(sql, [username, email, hashedPassword], (err, result) => {
            if (err) {
                if (err.code === 'ER_DUP_ENTRY') return res.status(400).json({ error: "Username or Email already exists" });
                return res.status(500).json(err);
            }
            res.status(201).json({ message: "User registered successfully" });
        });
    } catch (err) {
        res.status(500).json(err);
    }
});

app.post('/mysql/login', (req, res) => {
    const { username, password } = req.body;
    const sql = "SELECT * FROM crud_db.admins WHERE username = ?";
    db.query(sql, [username], async (err, results) => {
        if (err) return res.status(500).json(err);
        if (results.length === 0) return res.status(401).json({ error: "Invalid username or password" });

        const user = results[0];
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(401).json({ error: "Invalid username or password" });

        const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '1h' });
        res.json({ token, username: user.username });
    });
});

// AUTH MIDDLEWARE
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (!token) return res.status(401).json({ error: "No token provided, access denied" });

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.status(403).json({ error: "Invalid or expired token" });
        req.user = user;
        next();
    });
};

// CRUD ROUTES
app.get('/mysql/users', authenticateToken, (req, res) => {
    const sql = "SELECT * FROM crud_db.users";
    db.query(sql, (err, results) => {
        if (err) return res.status(500).send(err);
        res.json(results);
    });
});

app.post('/mysql/users', authenticateToken, (req, res) => {
    const { name, email, age } = req.body;
    const sql = "INSERT INTO crud_db.users (name, email, age) VALUES (?, ?, ?)";
    db.query(sql, [name, email, age], (err, result) => {
        if (err) return res.status(500).send(err);
        res.status(201).json({ id: result.insertId, name, email, age });
    });
});

app.put('/mysql/users/:id', authenticateToken, (req, res) => {
    const { name, email, age } = req.body;
    const id = req.params.id;
    const sql = "UPDATE crud_db.users SET name = ?, email = ?, age = ? WHERE id = ?";
    db.query(sql, [name, email, age, id], (err, result) => {
        if (err) return res.status(500).send(err);
        res.json({ id, name, email, age });
    });
});

app.delete('/mysql/users/:id', authenticateToken, (req, res) => {
    const id = req.params.id;
    const sql = "DELETE FROM crud_db.users WHERE id = ?";
    db.query(sql, [id], (err, result) => {
        if (err) return res.status(500).send(err);
        res.json({ message: "User deleted" });
    });
});

app.listen(port, '0.0.0.0', () => {
    console.log(`MySQL Backend running on http://127.0.0.1:${port}`);
});
```

---

## 💻 Frontend Code

### 2. `frontend/src/App.jsx`
```javascript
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
    if (user) fetchUsers();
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
            <Signup onSignupSuccess={() => setIsRegistering(false)} onSwitchToLogin={() => setIsRegistering(false)} />
          ) : (
            <Login onLoginSuccess={handleLoginSuccess} onSwitchToSignup={() => setIsRegistering(true)} />
          )
        ) : (
          <>
            <UserForm onCreate={handleCreate} onUpdate={handleUpdate} editingUser={editingUser} setEditingUser={setEditingUser} />
            {loading ? <div className="loader">Loading...</div> : <UserList users={users} onEdit={setEditingUser} onDelete={handleDelete} updatedId={updatedId} />}
          </>
        )}
      </main>
    </div>
  );
}

export default App;
```

### 3. `frontend/src/services/api.js`
```javascript
import axios from 'axios';

const API_BASE_URL = 'http://127.0.0.1:3001/mysql';

const api = axios.create({
    baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
});

export const login = (credentials) => api.post('/login', credentials);
export const register = (userData) => api.post('/register', userData);
export const getUsers = () => api.get('/users');
export const createUser = (userData) => api.post('/users', userData);
export const updateUser = (id, userData) => api.put(`/users/${id}`, userData);
export const deleteUser = (id) => api.delete(`/users/${id}`);

export default api;
```

### 4. `frontend/src/components/Signup.jsx`
```javascript
import { useState } from 'react';
import { register } from '../services/api';

const Signup = ({ onSignupSuccess, onSwitchToLogin }) => {
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            await register(formData);
            onSignupSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Signup failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card auth-card">
            <h2>Create Account</h2>
            {error && <div className="error-toast">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="form-group"><label>Username</label><input name="username" onChange={handleChange} placeholder="prince" /></div>
                <div className="form-group"><label>Email</label><input name="email" type="email" onChange={handleChange} placeholder="admin@example.com" /></div>
                <div className="form-group"><label>Password</label><input name="password" type="password" onChange={handleChange} placeholder="********" /></div>
                <div className="form-actions">
                    <button type="submit" className="btn btn-add" disabled={loading}>Sign Up</button>
                    <button type="button" className="btn btn-secondary" onClick={onSwitchToLogin}>Back to Login</button>
                </div>
            </form>
        </div>
    );
};

export default Signup;
```

### 5. `frontend/src/components/Login.jsx`
```javascript
import { useState } from 'react';
import { login } from '../services/api';

const Login = ({ onLoginSuccess, onSwitchToSignup }) => {
    const [formData, setFormData] = useState({ username: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const res = await login(formData);
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('username', res.data.username);
            onLoginSuccess(res.data.username);
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card auth-card">
            <h2>Login</h2>
            {error && <div className="error-toast">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="form-group"><label>Username</label><input name="username" onChange={handleChange} placeholder="prince" /></div>
                <div className="form-group"><label>Password</label><input name="password" type="password" onChange={handleChange} placeholder="********" /></div>
                <div className="form-actions">
                    <button type="submit" className="btn btn-add" disabled={loading}>Log In</button>
                    <button type="button" className="btn btn-secondary" onClick={onSwitchToSignup}>Create Account</button>
                </div>
            </form>
        </div>
    );
};

export default Login;
```

### 6. `frontend/src/components/UserForm.jsx`
```javascript
import { useState, useEffect } from 'react';

const UserForm = ({ onCreate, onUpdate, editingUser, setEditingUser }) => {
    const [user, setUser] = useState({ name: '', email: '', age: '' });

    useEffect(() => {
        if (editingUser) setUser({ name: editingUser.name, email: editingUser.email, age: editingUser.age });
        else setUser({ name: '', email: '', age: '' });
    }, [editingUser]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (editingUser) onUpdate(editingUser.id, user);
        else onCreate(user);
        setUser({ name: '', email: '', age: '' });
    };

    return (
        <div className="form-container card">
            <h2>{editingUser ? 'Edit User' : 'Add New User'}</h2>
            <form onSubmit={handleSubmit}>
                <div className="form-group"><label>Name</label><input name="name" value={user.name} onChange={(e) => setUser({...user, name: e.target.value})} placeholder="prince" /></div>
                <div className="form-group"><label>Email</label><input name="email" value={user.email} onChange={(e) => setUser({...user, email: e.target.value})} placeholder="Enter Email" /></div>
                <div className="form-group"><label>Age</label><input name="age" type="number" value={user.age} onChange={(e) => setUser({...user, age: e.target.value})} placeholder="Enter Age" /></div>
                <div className="form-actions">
                    <button type="submit" className="btn btn-add">{editingUser ? 'Update User' : 'Add User'}</button>
                    {editingUser && <button type="button" className="btn btn-cancel" onClick={() => setEditingUser(null)}>Cancel</button>}
                </div>
            </form>
        </div>
    );
};

export default UserForm;
```

### 7. `frontend/src/components/UserList.jsx`
```javascript
import { useState } from 'react';

const UserList = ({ users, onEdit, onDelete }) => {
    const [confirmingId, setConfirmingId] = useState(null);

    return (
        <div className="list-container card">
            <h2>User Management</h2>
            <div className="table-responsive">
                <table className="user-table">
                    <thead><tr><th>Name</th><th>Email</th><th>Age</th><th>Actions</th></tr></thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id}>
                                <td>{user.name}</td><td>{user.email}</td><td>{user.age}</td>
                                <td>
                                    {confirmingId === user.id ? (
                                        <div className="confirm-delete">
                                            <span>Sure?</span>
                                            <button className="btn btn-sm btn-delete" onClick={() => { onDelete(user.id); setConfirmingId(null); }}>Yes</button>
                                            <button className="btn btn-sm btn-secondary" onClick={() => setConfirmingId(null)}>No</button>
                                        </div>
                                    ) : (
                                        <div className="action-buttons">
                                            <button className="btn btn-sm btn-edit" onClick={() => onEdit(user)}>Edit</button>
                                            <button className="btn btn-sm btn-delete" onClick={() => setConfirmingId(user.id)}>Delete</button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default UserList;
```

### 8. `frontend/src/index.css`
```css
:root {
  --primary-color: #3b82f6;
  --primary-hover: #2563eb;
  --secondary-color: #64748b;
  --danger-color: #ef4444;
  --bg-color: #f1f5f9;
  --card-bg: #ffffff;
  --text-primary: #1e293b;
  --text-secondary: #475569;
  --border-color: #e2e8f0;
  --shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
}

body { font-family: 'Outfit', sans-serif; background-color: var(--bg-color); color: var(--text-primary); padding: 2rem; }
.card { background: var(--card-bg); border-radius: 16px; padding: 2rem; box-shadow: var(--shadow); margin-bottom: 2rem; }
.btn { padding: 0.7rem 1.5rem; border-radius: 10px; border: none; font-weight: 700; cursor: pointer; transition: 0.2s; }
.btn-add { background: var(--primary-color); color: white; }
.btn-delete { background: var(--danger-color); color: white; }
.btn-edit { background: var(--secondary-color); color: white; }
.form-group { margin-bottom: 1rem; }
.form-group input { width: 100%; padding: 0.8rem; border-radius: 10px; border: 1px solid var(--border-color); }
.user-table { width: 100%; border-collapse: collapse; }
.user-table th, td { padding: 1rem; border-bottom: 1px solid var(--border-color); text-align: left; }
.auth-card { max-width: 400px; margin: 0 auto; }
.toast { position: fixed; top: 1rem; left: 50%; transform: translateX(-50%); padding: 1rem; border-radius: 10px; color: white; }
.success-toast { background: #10b981; }
```
