import { useState, useEffect } from 'react';

const UserForm = ({ onCreate, onUpdate, editingUser, setEditingUser }) => {
    const [user, setUser] = useState({ name: '', email: '', age: '' });

    useEffect(() => {
        if (editingUser) {
            setUser({
                name: editingUser.name,
                email: editingUser.email,
                age: editingUser.age
            });
        } else {
            setUser({ name: '', email: '', age: '' });
        }
    }, [editingUser]);

    const isFormEmpty = !user.name || !user.email || !user.age;

    const handleChange = (e) => {
        setUser({ ...user, [e.target.name]: e.target.value });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (isFormEmpty) return;
        
        if (editingUser) {
            onUpdate(editingUser.id, user);
        } else {
            onCreate(user);
        }
        
        setUser({ name: '', email: '', age: '' });
    };

    const handleCancel = () => {
        setEditingUser(null);
    };

    return (
        <div className="form-container card">
            <h2>{editingUser ? 'Edit User' : 'Add New User'}</h2>
            <form onSubmit={handleSubmit}>
                <div className="form-group">
                    <label>Name</label>
                    <input
                        type="text"
                        name="name"
                        value={user.name}
                        onChange={handleChange}
                        placeholder="prince"
                    />
                </div>
                <div className="form-group">
                    <label>Email</label>
                    <input
                        type="email"
                        name="email"
                        value={user.email}
                        onChange={handleChange}
                        placeholder="Enter Email"
                    />
                </div>
                <div className="form-group">
                    <label>Age</label>
                    <input
                        type="number"
                        name="age"
                        value={user.age}
                        onChange={handleChange}
                        placeholder="Enter Age"
                    />
                </div>
                <div className="form-actions">
                    <button 
                        type="submit" 
                        className={`btn ${editingUser ? 'btn-update' : 'btn-add'}`}
                        disabled={isFormEmpty}
                    >
                        {editingUser ? 'Update User' : 'Add User'}
                    </button>
                    {editingUser && (
                        <button type="button" className="btn btn-cancel" onClick={handleCancel}>
                            Cancel
                        </button>
                    )}
                </div>
            </form>
        </div>
    );
};

export default UserForm;




