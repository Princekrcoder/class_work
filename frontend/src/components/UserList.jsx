import { useState } from 'react';

const UserList = ({ users, onEdit, onDelete }) => {
    const [confirmingId, setConfirmingId] = useState(null);

    const handleDeleteClick = (id) => {
        setConfirmingId(id);
    };

    const confirmDelete = (id) => {
        onDelete(id);
        setConfirmingId(null);
    };

    const cancelDelete = () => {
        setConfirmingId(null);
    };

    return (
        <div className="list-container card">
            <h2>User Management</h2>
            <div className="table-responsive">
                <table className="user-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Email</th>
                            <th>Age</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {users.map((user) => (
                            <tr key={user.id} className={user.justUpdated ? 'row-updated' : ''}>
                                <td>{user.name}</td>
                                <td>{user.email}</td>
                                <td>{user.age}</td>
                                <td className="actions">
                                    {confirmingId === user.id ? (
                                        <div className="confirm-delete">
                                            <span>Are you sure?</span>
                                            <button 
                                                className="btn btn-sm btn-danger" 
                                                onClick={() => confirmDelete(user.id)}
                                            >
                                                Yes
                                            </button>
                                            <button 
                                                className="btn btn-sm btn-secondary" 
                                                onClick={cancelDelete}
                                            >
                                                No
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="action-buttons">
                                            <button 
                                                className="btn btn-sm btn-edit" 
                                                onClick={() => onEdit(user)}
                                            >
                                                Edit
                                            </button>
                                            <button 
                                                className="btn btn-sm btn-delete" 
                                                onClick={() => handleDeleteClick(user.id)}
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            {users.length === 0 && <p className="no-data">No users found. Add some above!</p>}
        </div>
    );
};

export default UserList;




