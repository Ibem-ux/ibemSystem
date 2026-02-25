import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { UserPlus, Search, ArrowUpDown, ChevronUp, ChevronDown, Edit2, Sparkles, Brain, Monitor } from 'lucide-react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, ResponsiveContainer } from 'recharts';
import DeskProfile from '../components/DeskProfile';

const Users = () => {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    // Search and Sort State
    const [searchQuery, setSearchQuery] = useState('');
    const [sortConfig, setSortConfig] = useState({ key: 'full_name', direction: 'asc' });

    const [formData, setFormData] = useState({
        full_name: '',
        email: '',
        password: '',
        role: 'employee',
        department: '',
        allocated_hours: ''
    });

    const [editingUser, setEditingUser] = useState(null);
    const [editFormData, setEditFormData] = useState({
        full_name: '', email: '', role: 'employee', department: '', allocated_hours: '', completed_hours: ''
    });

    // OJT Skill Tree and Desk Profile State
    const [expandedUserId, setExpandedUserId] = useState(null);
    const [ojtSkillsCache, setOjtSkillsCache] = useState({});

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data } = await api.get('/users');
            setUsers(data);
        } catch (error) {
            console.error('Failed to fetch users');
        } finally {
            setLoading(false);
        }
    };

    const handleGiveKudos = async (userId) => {
        try {
            await api.put(`/users/${userId}/kudos`);
            fetchUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to give kudos');
        }
    };

    const handleEditClick = (user) => {
        setEditingUser(user);
        setEditFormData({
            full_name: user.full_name || '',
            email: user.email || '',
            role: user.role || 'employee',
            department: user.department || '',
            allocated_hours: user.allocated_hours || '',
            completed_hours: user.completed_hours || ''
        });
    };

    const handleToggleExpansion = async (user) => {
        if (expandedUserId === user.id) {
            setExpandedUserId(null);
            return;
        }

        setExpandedUserId(user.id);
        if (user.role === 'ojt' && !ojtSkillsCache[user.id]) {
            try {
                const { data } = await api.get(`/users/${user.id}/skills`);
                setOjtSkillsCache(prev => ({ ...prev, [user.id]: data }));
            } catch (error) {
                console.error('Failed to fetch skills');
            }
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            await api.put(`/users/${editingUser.id}`, editFormData);
            setEditingUser(null);
            fetchUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to update user');
        }
    };

    const handleRegister = async (e) => {
        e.preventDefault();
        try {
            await api.post('/users', formData);
            setFormData({ full_name: '', email: '', password: '', role: 'employee', department: '', allocated_hours: '' });
            setShowForm(false);
            fetchUsers();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to create user');
        }
    };

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    // Filter and Sort Logic
    const filteredAndSortedUsers = useMemo(() => {
        // 1. Filter
        let result = users.filter(user => {
            const searchLower = searchQuery.toLowerCase();
            return (
                user.full_name?.toLowerCase().includes(searchLower) ||
                user.email?.toLowerCase().includes(searchLower) ||
                user.department?.toLowerCase().includes(searchLower)
            );
        });

        // 2. Sort
        if (sortConfig.key) {
            result.sort((a, b) => {
                let aValue = a[sortConfig.key] || '';
                let bValue = b[sortConfig.key] || '';

                if (typeof aValue === 'string') aValue = aValue.toLowerCase();
                if (typeof bValue === 'string') bValue = bValue.toLowerCase();

                if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
                if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
                return 0;
            });
        }

        return result;
    }, [users, searchQuery, sortConfig]);

    const getSortIcon = (columnKey) => {
        if (sortConfig.key !== columnKey) return <ArrowUpDown size={14} className="text-muted ml-1" />;
        return sortConfig.direction === 'asc' ? <ChevronUp size={14} className="ml-1" /> : <ChevronDown size={14} className="ml-1" />;
    };

    const getAuraClass = (u) => {
        if (u.role === 'ojt') {
            const hours = u.completed_hours || 0;
            if (hours >= 300) return 'aura-neon';
            if (hours >= 200) return 'aura-gold';
            if (hours >= 100) return 'aura-silver';
            if (hours >= 50) return 'aura-bronze';
            return '';
        } else {
            const streak = u.current_streak || 0;
            if (streak >= 30) return 'aura-neon';
            if (streak >= 14) return 'aura-gold';
            if (streak >= 7) return 'aura-silver';
            if (streak >= 3) return 'aura-bronze';
            return '';
        }
    };

    if (loading) return <div>Loading directory...</div>;

    return (
        <div>
            <div className="flex justify-between items-end mb-4 flex-wrap gap-4">
                <div>
                    <h1 className="mb-1">Directory</h1>
                    <p className="text-muted">Search, sort, and manage employee records.</p>
                </div>

                <div className="flex gap-4 items-center">
                    <div className="search-bar relative" style={{ minWidth: '250px' }}>
                        <Search size={18} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted" style={{ transform: 'translateY(-50%)' }} />
                        <input
                            type="text"
                            placeholder="Search name, email, or dept..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ width: '100%', paddingLeft: '2.5rem', borderRadius: 'var(--radius-lg)' }}
                        />
                    </div>

                    <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                        <UserPlus size={18} /> {showForm ? 'Cancel' : 'Add New User'}
                    </button>
                </div>
            </div>

            {showForm && (
                <div className="glass-card mb-4 animate-fade-in" style={{ borderLeft: '4px solid var(--brand-primary)' }}>
                    <h3 className="mb-4">Register New User</h3>
                    <form onSubmit={handleRegister} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Full Name</label>
                            <input required value={formData.full_name} onChange={e => setFormData({ ...formData, full_name: e.target.value })} placeholder="John Doe" />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Email Address</label>
                            <input required type="email" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} placeholder="john@example.com" />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Password</label>
                            <input required type="password" value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })} placeholder="Temporary password" />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Department</label>
                            <input value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })} placeholder="e.g. Engineering" />
                        </div>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Role</label>
                            <select value={formData.role} onChange={e => setFormData({ ...formData, role: e.target.value })}>
                                <option value="employee">Employee</option>
                                <option value="ojt">OJT (Trainee)</option>
                                <option value="hr">HR</option>
                                <option value="admin">Admin</option>
                            </select>
                        </div>

                        {formData.role === 'ojt' && (
                            <div className="input-group animate-fade-in" style={{ marginBottom: 0 }}>
                                <label>Allocated OJT Hours</label>
                                <input type="number" required value={formData.allocated_hours} onChange={e => setFormData({ ...formData, allocated_hours: e.target.value })} placeholder="e.g. 300" />
                            </div>
                        )}

                        <div style={{ gridColumn: 'span 2', marginTop: '0.5rem' }}>
                            <button type="submit" className="btn btn-success"><UserPlus size={16} /> Create Account</button>
                        </div>
                    </form>
                </div>
            )}

            <div className="glass-card" style={{ padding: '0', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead style={{ backgroundColor: 'rgba(255,255,255,0.02)' }}>
                        <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                            <th className="cursor-pointer" style={{ padding: '1rem' }} onClick={() => handleSort('full_name')}>
                                <div className="flex items-center">Name {getSortIcon('full_name')}</div>
                            </th>
                            <th className="cursor-pointer" style={{ padding: '1rem' }} onClick={() => handleSort('department')}>
                                <div className="flex items-center">Department {getSortIcon('department')}</div>
                            </th>
                            <th className="cursor-pointer" style={{ padding: '1rem' }} onClick={() => handleSort('role')}>
                                <div className="flex items-center">Role {getSortIcon('role')}</div>
                            </th>
                            <th style={{ padding: '1rem' }}>Progress / Status</th>
                            <th style={{ padding: '1rem', width: '80px', textAlign: 'center' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredAndSortedUsers.map(u => (
                            <React.Fragment key={u.id}>
                                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background-color 0.2s' }}>
                                    <td style={{ padding: '1rem' }}>
                                        <div className="flex items-center gap-3">
                                            <div className={`avatar-wrapper ${getAuraClass(u)}`}>
                                                <div className="avatar-circle">
                                                    {(u.full_name || 'U').substring(0, 2).toUpperCase()}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontWeight: 500 }}>
                                                    {u.full_name || 'Unknown User'}
                                                    {u.aura_points > 0 && (
                                                        <span style={{ marginLeft: '0.5rem', fontSize: '0.75rem', color: '#F59E0B', background: 'rgba(245, 158, 11, 0.1)', padding: '0.1rem 0.4rem', borderRadius: '12px' }}>
                                                            <Sparkles size={10} style={{ display: 'inline', marginRight: '2px' }} />{u.aura_points}
                                                        </span>
                                                    )}
                                                </div>
                                                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{u.email}</div>
                                            </div>
                                        </div>
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {u.department ? (
                                            <span style={{ padding: '0.2rem 0.6rem', borderRadius: '12px', background: 'rgba(255,255,255,0.1)', fontSize: '0.85rem' }}>
                                                {u.department}
                                            </span>
                                        ) : (
                                            <span className="text-muted">-</span>
                                        )}
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        <span className={`role-badge`} style={{
                                            backgroundColor: u.role === 'admin' ? 'rgba(239, 68, 68, 0.2)' : u.role === 'hr' ? 'rgba(245, 158, 11, 0.2)' : u.role === 'ojt' ? 'rgba(147, 51, 234, 0.2)' : 'var(--bg-tertiary)',
                                            color: u.role === 'admin' ? 'var(--accent-danger)' : u.role === 'hr' ? 'var(--accent-warning)' : u.role === 'ojt' ? '#d8b4fe' : 'var(--brand-primary)'
                                        }}>
                                            {u.role.toUpperCase()}
                                        </span>
                                    </td>
                                    <td style={{ padding: '1rem' }}>
                                        {u.role === 'ojt' ? (
                                            <div style={{ width: '150px' }}>
                                                <div className="flex justify-between text-muted" style={{ fontSize: '0.75rem', marginBottom: '0.2rem' }}>
                                                    <span>{Math.floor(u.completed_hours || 0)} / {u.allocated_hours || 0} hrs</span>
                                                    <span>{Math.floor(((u.completed_hours || 0) / (u.allocated_hours || 1)) * 100)}%</span>
                                                </div>
                                                <div style={{ height: '6px', background: 'var(--bg-tertiary)', borderRadius: '3px', overflow: 'hidden' }}>
                                                    <div style={{
                                                        height: '100%',
                                                        width: `${Math.min(100, ((u.completed_hours || 0) / (u.allocated_hours || 1)) * 100)}%`,
                                                        background: 'linear-gradient(90deg, #9333EA, var(--brand-primary))'
                                                    }}></div>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="text-muted" style={{ fontSize: '0.85rem' }}>
                                                Active since {new Date(u.created_at).toLocaleDateString()}
                                            </div>
                                        )}
                                    </td>
                                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                                        <button
                                            className="btn btn-outline"
                                            style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)' }}
                                            onClick={() => handleEditClick(u)}
                                            title="Edit User"
                                        >
                                            <Edit2 size={16} />
                                        </button>
                                        <button
                                            className="btn"
                                            style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)', marginLeft: '0.5rem', background: 'rgba(245, 158, 11, 0.1)', color: '#F59E0B', border: '1px solid rgba(245, 158, 11, 0.3)' }}
                                            onClick={() => handleGiveKudos(u.id)}
                                            title="Give Kudos"
                                        >
                                            <Sparkles size={16} />
                                        </button>
                                        {u.role === 'ojt' ? (
                                            <button
                                                className="btn btn-outline"
                                                style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)', marginLeft: '0.5rem', borderColor: '#9333EA', color: '#9333EA' }}
                                                onClick={() => handleToggleExpansion(u)}
                                                title="View Skill Tree"
                                            >
                                                <Brain size={16} />
                                            </button>
                                        ) : (
                                            <button
                                                className="btn btn-outline"
                                                style={{ padding: '0.4rem', borderRadius: 'var(--radius-md)', marginLeft: '0.5rem', borderColor: '#3B82F6', color: '#3B82F6' }}
                                                onClick={() => handleToggleExpansion(u)}
                                                title="View Desk Setup"
                                            >
                                                <Monitor size={16} />
                                            </button>
                                        )}
                                    </td>
                                </tr>
                                {expandedUserId === u.id && u.role === 'ojt' && (
                                    <tr style={{ background: 'rgba(147, 51, 234, 0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td colSpan="4" style={{ padding: '1.5rem' }}>
                                            <h4 style={{ color: '#d8b4fe', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}><Brain size={18} /> {u.full_name}'s Skill Tree</h4>
                                            <div style={{ width: '100%', height: '250px' }}>
                                                {ojtSkillsCache[u.id] && ojtSkillsCache[u.id].length > 0 ? (
                                                    <ResponsiveContainer width="100%" height="100%">
                                                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={ojtSkillsCache[u.id]}>
                                                            <PolarGrid stroke="rgba(147, 51, 234, 0.3)" />
                                                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#d8b4fe', fontSize: 12 }} />
                                                            <Radar name="Skills" dataKey="A" stroke="#9333EA" fill="#9333EA" fillOpacity={0.5} />
                                                        </RadarChart>
                                                    </ResponsiveContainer>
                                                ) : (
                                                    <div className="flex items-center justify-center h-full text-muted">No skills logged yet. Clock out to log skills!</div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                )}
                                {expandedUserId === u.id && u.role !== 'ojt' && (
                                    <tr style={{ background: 'rgba(59, 130, 246, 0.05)', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                        <td colSpan="4" style={{ padding: '1.5rem' }}>
                                            <div className="flex flex-col items-center">
                                                <h4 style={{ color: '#93C5FD', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}><Monitor size={18} /> {u.full_name}'s Desk Setup Profile</h4>
                                                <p className="text-muted text-sm mb-4">Level up the setup by building a continuous Day Streak! (Current: {u.current_streak || 0} 🔥)</p>
                                                <div style={{ background: 'rgba(0,0,0,0.2)', padding: '2rem', borderRadius: 'var(--radius-lg)', border: '1px solid rgba(255,255,255,0.05)' }}>
                                                    <DeskProfile user={u} />
                                                </div>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </React.Fragment>
                        ))}
                        {filteredAndSortedUsers.length === 0 && (
                            <tr>
                                <td colSpan="4" style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                                    No users found matching your search.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            {/* EDIT USER MODAL */}
            {editingUser && (
                <div className="modal-overlay">
                    <div className="modal-content animate-fade-in" style={{ maxWidth: '500px' }}>
                        <h2 className="mb-4">Edit User Details</h2>
                        <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="input-group" style={{ marginBottom: 0 }}>
                                <label>Full Name</label>
                                <input required value={editFormData.full_name} onChange={e => setEditFormData({ ...editFormData, full_name: e.target.value })} />
                            </div>
                            <div className="input-group" style={{ marginBottom: 0 }}>
                                <label>Email Address</label>
                                <input required type="email" value={editFormData.email} onChange={e => setEditFormData({ ...editFormData, email: e.target.value })} />
                            </div>
                            <div className="input-group" style={{ marginBottom: 0 }}>
                                <label>Department</label>
                                <input value={editFormData.department} onChange={e => setEditFormData({ ...editFormData, department: e.target.value })} placeholder="e.g. Engineering" />
                            </div>
                            <div className="input-group" style={{ marginBottom: 0 }}>
                                <label>Role</label>
                                <select value={editFormData.role} onChange={e => setEditFormData({ ...editFormData, role: e.target.value })}>
                                    <option value="employee">Employee</option>
                                    <option value="ojt">OJT (Trainee)</option>
                                    <option value="hr">HR</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>

                            {editFormData.role === 'ojt' && (
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                    <div className="input-group" style={{ marginBottom: 0 }}>
                                        <label>Allocated Hours</label>
                                        <input type="number" step="0.5" required value={editFormData.allocated_hours} onChange={e => setEditFormData({ ...editFormData, allocated_hours: e.target.value })} />
                                    </div>
                                    <div className="input-group" style={{ marginBottom: 0 }}>
                                        <label>Completed Hours</label>
                                        <input type="number" step="0.5" required value={editFormData.completed_hours} onChange={e => setEditFormData({ ...editFormData, completed_hours: e.target.value })} />
                                    </div>
                                </div>
                            )}

                            <div className="flex gap-2 justify-end mt-4">
                                <button type="button" className="btn btn-outline" onClick={() => setEditingUser(null)}>Cancel</button>
                                <button type="submit" className="btn btn-primary">Save Changes</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Users;
