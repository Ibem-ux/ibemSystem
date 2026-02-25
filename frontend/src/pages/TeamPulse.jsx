import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Flame, Brain, Coffee, Briefcase } from 'lucide-react';
import { socket } from '../services/socket';

const TeamPulse = () => {
    const [pulseData, setPulseData] = useState([]);
    const [vibeData, setVibeData] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchPulse();

        // Listen for live updates
        const handlePulseUpdate = () => {
            console.log("Received pulse_update from socket");
            fetchPulse();
        };

        socket.on('pulse_update', handlePulseUpdate);

        return () => {
            socket.off('pulse_update', handlePulseUpdate);
        };
    }, []);

    const fetchPulse = async () => {
        try {
            const [pulseRes, vibeRes] = await Promise.all([
                api.get('/time/team-pulse'),
                api.get('/vibes')
            ]);
            setPulseData(pulseRes.data);
            setVibeData(vibeRes.data);
        } catch (error) {
            console.error('Failed to fetch team pulse');
        } finally {
            setLoading(false);
        }
    };

    const getStatusDisplay = (status, time) => {
        if (!status) return <span className="text-muted">Offline</span>;

        const timeStr = new Date(time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        switch (status) {
            case 'active': return <span style={{ color: 'var(--brand-primary)' }}><Briefcase size={14} className="inline mr-1" /> Working (since {timeStr})</span>;
            case 'focus': return <span style={{ color: '#9333EA', fontWeight: 600 }}><Brain size={14} className="inline mr-1" /> Deep Work (since {timeStr})</span>;
            case 'break': return <span style={{ color: '#F59E0B' }}><Coffee size={14} className="inline mr-1" /> On Break (since {timeStr})</span>;
            default: return status;
        }
    };

    if (loading) return <div>Loading team pulse...</div>;

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div>
                    <h1 className="mb-1">Team Pulse</h1>
                    <p className="text-muted">Live view of who is working, their current focus, and daily standups.</p>
                </div>
            </div>

            <div className="grid grid-cols-4 gap-4 mb-6">
                {[
                    { key: 'great', emoji: '🚀', label: 'Great', color: '#10B981', bg: 'rgba(16, 185, 129, 0.1)' },
                    { key: 'productive', emoji: '📈', label: 'Productive', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.1)' },
                    { key: 'draining', emoji: '🫠', label: 'Draining', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.1)' },
                    { key: 'frustrating', emoji: '🤬', label: 'Frustrating', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.1)' }
                ].map(v => {
                    const count = vibeData.find(d => d.vibe === v.key)?.count || 0;
                    return (
                        <div key={v.key} className="glass-card flex items-center gap-4" style={{ padding: '1rem', borderLeft: `4px solid ${v.color}`, background: v.bg }}>
                            <div style={{ fontSize: '2rem' }}>{v.emoji}</div>
                            <div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 800, lineHeight: 1 }}>{count}</div>
                                <div className="text-muted" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '1px' }}>{v.label}</div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="glass-card" style={{ padding: '0', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid var(--glass-border)', backgroundColor: 'rgba(255,255,255,0.02)' }}>
                            <th style={{ padding: '1rem 1.5rem' }}>Employee</th>
                            <th style={{ padding: '1rem' }}>Current Status</th>
                            <th style={{ padding: '1rem' }}>Today's Focus</th>
                            <th style={{ padding: '1rem' }}>Yesterday's Summary</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pulseData.length === 0 && (
                            <tr>
                                <td colSpan="4" className="text-center text-muted" style={{ padding: '2rem' }}>No team data available.</td>
                            </tr>
                        )}
                        {pulseData.map(person => (
                            <tr key={person.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <td style={{ padding: '1rem 1.5rem' }}>
                                    <div style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{person.full_name}</div>
                                    <div style={{ fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem', marginTop: '0.2rem' }}>
                                        <Flame size={12} fill="#f97316" color="#f97316" /> <span className="text-muted">{person.current_streak} Day Streak</span>
                                    </div>
                                </td>
                                <td style={{ padding: '1rem' }}>
                                    {getStatusDisplay(person.current_status, person.clock_in)}
                                </td>
                                <td style={{ padding: '1rem', color: 'var(--text-primary)' }}>
                                    {person.today_focus || <span className="text-muted italic">No standup submitted today</span>}
                                </td>
                                <td style={{ padding: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                                    {person.yesterday_summary || '-'}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default TeamPulse;
