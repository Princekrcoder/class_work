import { useState } from 'react';
import { register } from '../services/api';

const Signup = ({ onSignupSuccess, onSwitchToLogin }) => {
    const [formData, setFormData] = useState({ username: '', email: '', password: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.username || !formData.email || !formData.password) {
            return setError('Please fill in all fields');
        }
        setLoading(true);
        try {
            await register(formData);
            onSignupSuccess();
        } catch (err) {
            setError(err.response?.data?.error || 'Registration failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="card auth-card">
            <h2>Create Admin Account</h2>
            {error && <div className="error-toast">{error}</div>}
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Username</label>
                    <input name="username" value={formData.username} onChange={handleChange} placeholder="prince" />
                </div>
                <div className="form-group">
                    <label>Email</label>
                    <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="admin@example.com" />
                </div>
                <div className="form-group">
                    <label>Password</label>
                    <input name="password" type="password" value={formData.password} onChange={handleChange} placeholder="********" />
                </div>
                <div className="form-actions">
                    <button type="submit" className="btn btn-add" disabled={loading}>
                        {loading ? 'Creating...' : 'Sign Up'}
                    </button>
                    <button type="button" className="btn btn-secondary" onClick={onSwitchToLogin}>
                        Back to Login
                    </button>
                </div>
            </form>
        </div>
    );
};

export default Signup;
