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
            const response = await login(formData);
            const { token, username } = response.data;
            localStorage.setItem('token', token);
            localStorage.setItem('username', username);
            onLoginSuccess(username);
        } catch (err) {
            setError(err.response?.data?.error || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card auth-card">
            <h2>Admin Login</h2>
            {error && <div className="error-toast">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Username</label>
                    <input name="username" value={formData.username} onChange={handleChange} placeholder="prince" />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input name="password" type="password" value={formData.password} onChange={handleChange} placeholder="********" />
                </div>
                <div className="form-actions">
                    <button type="submit" className="btn btn-add" disabled={loading}>
                        {loading ? 'Logging in...' : 'Log In'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={onSwitchToSignup}>
                        No account? Create one
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Login;
