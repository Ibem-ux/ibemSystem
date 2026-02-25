import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Clock } from 'lucide-react';

const TimeLogs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const { user } = useAuth();

    useEffect(() => {
        fetchLogs();
    }, []);

    const fetchLogs = async () => {
        try {
            const { data } = await api.get('/time/logs');
            setLogs(data);
        } catch (error) {
            console.error('Failed to fetch logs');
        } finally {
            setLoading(false);
        }
    };

    const calculateDuration = (inTime, outTime) => {
        if (!outTime) return 'Ongoing';
        const diff = new Date(outTime) - new Date(inTime);
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        return `${hours}h ${mins}m`;
    };

    if (loading) return <div>Loading logs...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h1 className="mb-1">Time Logs</h1>
                    <p className="text-muted">View and track attendance records.</p>
                </div>
            </div>

            <div className="glass-card" style={{ padding: '1.5rem', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--glass-border)' }}>
                            {user.role !== 'employee' && <th style={{ padding: '1rem' }}>Employee</th>}
                            <th style={{ padding: '1rem' }}>Status</th>
                            <th style={{ padding: '1rem' }}>Clock In</th>
                            <th style={{ padding: '1rem' }}>Clock Out</th>
                            <th style={{ padding: '1rem' }}>Duration</th>
                            <th style={{ padding: '1rem' }}>Location</th>
                        </tr>
                    </thead>
                    <tbody>
                        {logs.length === 0 && (
                            <tr>
                                <td colSpan="6" className="text-center text-muted" style={{ padding: '2rem' }}>No time logs found.</td>
                            </tr>
                        )}
                        {logs.map(log => (
                            <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                {user.role !== 'employee' && <td style={{ padding: '1rem', fontWeight: 500 }}>{log.employee_name}</td>}
                                <td style={{ padding: '1rem' }}>
                                    <span className={`role-badge`} style={{
                                        backgroundColor: log.status === 'active' ? 'rgba(16, 185, 129, 0.2)' : 'var(--bg-tertiary)',
                                        color: log.status === 'active' ? 'var(--accent-success)' : 'var(--text-muted)'
                                    }}>
                                        {log.status}
                                    </span>
                                </td>
                                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{new Date(log.clock_in).toLocaleString()}</td>
                                <td style={{ padding: '1rem', color: 'var(--text-muted)' }}>{log.clock_out ? new Date(log.clock_out).toLocaleString() : '-'}</td>
                                <td style={{ padding: '1rem', fontWeight: 600 }}>{calculateDuration(log.clock_in, log.clock_out)}</td>
                                <td style={{ padding: '1rem' }}>
                                    {log.clock_in_lat && log.clock_in_lng ? (
                                        <a
                                            href={`https://maps.google.com/?q=${log.clock_in_lat},${log.clock_in_lng}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            style={{ color: 'var(--brand-primary)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '4px' }}
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                                            View Map
                                        </a>
                                    ) : (
                                        <span className="text-muted">No Data</span>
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

export default TimeLogs;
