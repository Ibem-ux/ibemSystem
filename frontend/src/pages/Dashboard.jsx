import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Play, Square, Clock, Flame, Brain, Coffee, Briefcase, Coffee as CoffeeBreak, Plus, X } from 'lucide-react';
import './Dashboard.css';

const Dashboard = () => {
    const { user } = useAuth();
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [currentTime, setCurrentTime] = useState(new Date());

    // Standup Modal State
    const [showStandup, setShowStandup] = useState(false);
    const [standupData, setStandupData] = useState({ yesterday: '', today: '' });
    const [pendingLocation, setPendingLocation] = useState(null);

    // Pomodoro Enforcer State
    const [focusMinutes, setFocusMinutes] = useState(0);
    const [showForcedBreak, setShowForcedBreak] = useState(false);
    const [cooldownTime, setCooldownTime] = useState(0);

    // OJT Skills Modal State
    const [showSkillsModal, setShowSkillsModal] = useState(false);
    const [ojtSkills, setOjtSkills] = useState([{ skill_name: '', hours: '' }]);

    // Vibe Check State
    const [showVibeModal, setShowVibeModal] = useState(false);

    const currentMode = status?.activeLog?.status || null;

    useEffect(() => {
        let timer;
        if (currentMode === 'focus' && !showForcedBreak) {
            timer = setInterval(() => {
                setFocusMinutes(prev => {
                    const next = prev + 1;
                    if (next >= 90) { // 90 minutes of Deep Work
                        setShowForcedBreak(true);
                        setCooldownTime(300); // 5 minutes cooldown (300 seconds)
                        return 0;
                    }
                    return next;
                });
            }, 60000); // Check every minute
        } else {
            setFocusMinutes(0);
        }
        return () => clearInterval(timer);
    }, [currentMode, showForcedBreak]);

    useEffect(() => {
        let cooldownTimer;
        if (showForcedBreak && cooldownTime > 0) {
            cooldownTimer = setInterval(() => {
                setCooldownTime(prev => prev - 1);
            }, 1000);
        } else if (showForcedBreak && cooldownTime <= 0) {
            setShowForcedBreak(false);
            changeStatus('break'); // Automatically move them to break status in the backend
        }
        return () => clearInterval(cooldownTimer);
    }, [showForcedBreak, cooldownTime]);

    useEffect(() => {
        fetchStatus();
        const timer = setInterval(() => setCurrentTime(new Date()), 1000);
        return () => clearInterval(timer);
    }, []);

    const fetchStatus = async () => {
        try {
            const { data } = await api.get('/time/status');
            setStatus(data);
        } catch (error) {
            console.error('Failed to fetch status');
        } finally {
            setLoading(false);
        }
    };

    const handleInitialClockIn = () => {
        setActionLoading(true);
        if (!navigator.geolocation) {
            alert('Geolocation is not supported by your browser');
            setActionLoading(false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setPendingLocation({ lat: position.coords.latitude, lng: position.coords.longitude });
                setShowStandup(true);
                setActionLoading(false);
            },
            (error) => {
                console.error("Error obtaining location", error);
                alert("Location access is required to clock in. Please enable location permissions.");
                setActionLoading(false);
            },
            { enableHighAccuracy: true }
        );
    };

    const submitStandupAndClockIn = async (e) => {
        e.preventDefault();
        setActionLoading(true);
        try {
            // 1. Clock In First
            await api.post(`/time/clock-in`, pendingLocation);

            // 2. Submit Standup Second
            try {
                await api.post(`/time/standup`, {
                    yesterday_summary: standupData.yesterday,
                    today_focus: standupData.today
                });
            } catch (standupError) {
                console.error("Standup failed, but clock in succeeded", standupError);
            }

        } catch (error) {
            console.error(error);
            alert(error.response?.data?.error || `Failed to clock in`);
        } finally {
            // Always clean up UI state
            setShowStandup(false);
            setStandupData({ yesterday: '', today: '' });
            await fetchStatus();
            setActionLoading(false);
        }
    };

    const handleClockOut = async () => {
        setActionLoading(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setPendingLocation({ lat: latitude, lng: longitude });
                if (user?.role === 'ojt') {
                    setShowSkillsModal(true);
                } else {
                    setShowVibeModal(true);
                }
                setActionLoading(false);
            },
            () => { alert("Location required to clock out"); setActionLoading(false); }
        );
    };

    const submitClockOutWithSkills = async (e) => {
        e.preventDefault();
        setShowSkillsModal(false);
        const validSkills = ojtSkills.filter(s => s.skill_name && s.hours > 0);
        setOjtSkills(validSkills.length ? validSkills : [{ skill_name: '', hours: '' }]);
        setShowVibeModal(true);
    };

    const submitClockOutWithVibe = async (vibe) => {
        setActionLoading(true);
        try {
            const validSkills = user?.role === 'ojt' ? ojtSkills.filter(s => s.skill_name && s.hours > 0) : [];
            await api.post(`/time/clock-out`, {
                lat: pendingLocation.lat,
                lng: pendingLocation.lng,
                skills: validSkills,
                vibe: vibe
            });
            setShowVibeModal(false);
            if (user?.role === 'ojt') setOjtSkills([{ skill_name: '', hours: '' }]);
            await fetchStatus();
        } catch (error) {
            alert(error.response?.data?.error || `Failed to clock out`);
        } finally {
            setActionLoading(false);
        }
    };

    const addSkillRow = () => setOjtSkills([...ojtSkills, { skill_name: '', hours: '' }]);
    const removeSkillRow = (index) => setOjtSkills(ojtSkills.filter((_, i) => i !== index));
    const updateSkillRow = (index, field, value) => {
        const newSkills = [...ojtSkills];
        newSkills[index][field] = value;
        setOjtSkills(newSkills);
    };

    const changeStatus = async (newStatus) => {
        try {
            await api.post('/time/change-status', { status: newStatus });
            await fetchStatus();
        } catch (error) {
            alert('Failed to change status');
        }
    };

    if (loading) return <div>Loading dashboard...</div>;

    const isClockedIn = status?.isClockedIn;

    // Dynamic styling based on Deep Work / Break
    let dashboardClass = 'glass-card text-center ';
    if (currentMode === 'focus') dashboardClass += 'status-focus';
    else if (currentMode === 'break') dashboardClass += 'status-break';
    else dashboardClass += 'status-active';

    return (
        <div>
            {/* BENTO DASHBOARD GRID */}
            <div className="bento-hero mb-6">
                <div>
                    <h1 style={{ marginBottom: '0.25rem', fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-1px' }}>
                        Good {getGreeting()}, <span style={{ color: 'var(--brand-primary)' }}>{user?.full_name.split(' ')[0]}</span>
                    </h1>
                    <p className="text-muted" style={{ fontSize: '1.1rem' }}>Here is your productivity overview for today.</p>
                </div>

                <div className="flex gap-4 flex-wrap justify-end">
                    <div className="glass-card flex items-center gap-3" style={{ padding: '1rem 1.5rem', borderRadius: 'var(--radius-xl)' }}>
                        <div style={{ background: 'rgba(139, 92, 246, 0.15)', padding: '0.75rem', borderRadius: '50%' }}>
                            <Clock size={24} color="var(--brand-primary)" />
                        </div>
                        <div>
                            <div style={{ fontSize: '1.25rem', fontWeight: 600, lineHeight: 1.2 }}>
                                {currentTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.8rem' }}>
                                {currentTime.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="dashboard-grid">
                {/* WIDGET 1: PRIMARY ACTION (CLOCK IN / FOCUS SETTINGS) */}
                <div className={`glass-card text-center flex flex-col justify-center items-center ${dashboardClass}`} style={{ gridColumn: 'span 2', minHeight: '300px', transform: 'none', transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }}>
                    <h2 style={{ fontSize: '1.75rem', marginBottom: '1rem' }}>
                        {!isClockedIn ? 'Ready to start your day?' :
                            currentMode === 'focus' ? 'Deep Work Mode Active 🧠' :
                                currentMode === 'break' ? 'Currently on Break ☕' :
                                    'You are currently clocked in'}
                    </h2>

                    {isClockedIn ? (
                        <div>
                            <p className="mb-4 text-muted">Started at: <strong style={{ color: 'var(--text-primary)' }}>{new Date(status.activeLog.clock_in).toLocaleTimeString()}</strong></p>

                            <div className="flex justify-center gap-2 mb-4">
                                <button
                                    className={`btn ${currentMode === 'active' ? 'btn-primary' : 'btn-outline'}`}
                                    onClick={() => changeStatus('active')}
                                >
                                    <Briefcase size={16} /> Regular Work
                                </button>
                                <button
                                    className={`btn ${currentMode === 'focus' ? 'btn-primary' : 'btn-outline'}`}
                                    onClick={() => changeStatus('focus')}
                                    style={currentMode === 'focus' ? { backgroundColor: '#9333EA' } : {}}
                                >
                                    <Brain size={16} /> Deep Work
                                </button>
                                <button
                                    className={`btn ${currentMode === 'break' ? 'btn-primary' : 'btn-outline'}`}
                                    onClick={() => changeStatus('break')}
                                    style={currentMode === 'break' ? { backgroundColor: '#F59E0B', color: '#000' } : {}}
                                >
                                    <Coffee size={16} /> Break
                                </button>
                            </div>

                            <button
                                className="btn btn-danger mt-4"
                                style={{ padding: '0.75rem 3rem', fontSize: '1.1rem', borderRadius: 'var(--radius-xl)' }}
                                onClick={handleClockOut}
                                disabled={actionLoading}
                            >
                                <Square size={20} fill="currentColor" /> Clock Out
                            </button>
                        </div>
                    ) : (
                        <button
                            className="btn btn-success"
                            style={{ padding: '1rem 3rem', fontSize: '1.1rem', borderRadius: 'var(--radius-xl)' }}
                            onClick={handleInitialClockIn}
                            disabled={actionLoading}
                        >
                            <Play size={20} fill="currentColor" /> Clock In
                        </button>
                    )}
                </div>

                {/* WIDGET 2: OJT PROGRESS (IF APPLICABLE) */}
                {user?.role === 'ojt' && (
                    <div className="glass-card flex flex-col justify-center" style={{ minHeight: '180px' }}>
                        <div className="flex justify-between items-center mb-2">
                            <span className="text-muted" style={{ fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: 600 }}>OJT Progress</span>
                            <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--brand-primary)' }}>{Math.floor(((status?.completed_hours || 0) / (status?.allocated_hours || 1)) * 100)}%</span>
                        </div>
                        <div style={{ fontSize: '2.5rem', fontWeight: 800, lineHeight: 1, marginBottom: '0.75rem' }}>
                            {Math.floor(status?.completed_hours || 0)} <span style={{ fontSize: '1rem', fontWeight: 500, color: 'var(--text-muted)' }}>/ {status?.allocated_hours || 0} hrs</span>
                        </div>
                        <div style={{ height: '8px', background: 'var(--bg-tertiary)', borderRadius: '4px', overflow: 'hidden', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.5)' }}>
                            <div style={{
                                height: '100%',
                                width: `${Math.min(100, ((status?.completed_hours || 0) / (status?.allocated_hours || 1)) * 100)}%`,
                                background: 'linear-gradient(90deg, #9333EA, #10B981)',
                                boxShadow: '0 0 10px rgba(16, 185, 129, 0.5)'
                            }}></div>
                        </div>
                    </div>
                )}

                {/* WIDGET 3: STREAK CARD */}
                <div className="streak-card animate-fade-in text-center flex flex-col justify-center" style={{ minHeight: '180px' }}>
                    <Flame size={48} className="fire-icon mb-3" />
                    <div style={{ fontSize: '3rem', fontWeight: 800, lineHeight: 1, letterSpacing: '-1px' }}>{status?.current_streak || 0}</div>
                    <div className="text-muted mt-1" style={{ fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 600 }}>Day Built Streak</div>
                </div>


            </div>

            {/* STANDUP MODAL */}
            {showStandup && (
                <div className="modal-overlay">
                    <div className="modal-content animate-fade-in">
                        <h2 className="mb-1">Daily Standup</h2>
                        <p className="text-muted mb-4">Let the team know what you're working on before you clock in.</p>

                        <form onSubmit={submitStandupAndClockIn}>
                            <div className="input-group">
                                <label>What did you accomplish yesterday?</label>
                                <input
                                    required
                                    value={standupData.yesterday}
                                    onChange={e => setStandupData({ ...standupData, yesterday: e.target.value })}
                                    placeholder="Finished the database migration..."
                                />
                            </div>
                            <div className="input-group">
                                <label>What is your main focus today?</label>
                                <input
                                    required
                                    value={standupData.today}
                                    onChange={e => setStandupData({ ...standupData, today: e.target.value })}
                                    placeholder="Writing the reporting API..."
                                />
                            </div>
                            <div className="flex gap-2 justify-end mt-4">
                                <button type="button" className="btn btn-outline" onClick={() => setShowStandup(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={actionLoading}>Submit & Clock In</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* POMODORO ENFORCER MODAL */}
            {showForcedBreak && (
                <div className="modal-overlay" style={{ backdropFilter: 'blur(10px)' }}>
                    <div className="modal-content animate-fade-in text-center" style={{ maxWidth: '400px', border: '1px solid var(--brand-primary)', boxShadow: '0 0 40px rgba(139, 92, 246, 0.4)' }}>
                        <CoffeeBreak size={48} className="mx-auto mb-4" style={{ color: 'var(--brand-primary)' }} />
                        <h2 className="mb-2">Take a Breath.</h2>
                        <p className="text-muted mb-4">
                            You have been in Deep Work for 90 minutes straight. To prevent burnout and protect your eyes, please take a mandatory 5-minute cooldown.
                        </p>

                        <div style={{ fontSize: '3rem', fontWeight: 800, fontFamily: 'monospace', color: 'var(--brand-primary)', marginBottom: '1rem' }}>
                            {Math.floor(cooldownTime / 60)}:{(cooldownTime % 60).toString().padStart(2, '0')}
                        </div>

                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            This window cannot be closed until the timer finishes.
                        </p>
                    </div>
                </div>
            )}

            {/* OJT SKILLS MODAL */}
            {showSkillsModal && (
                <div className="modal-overlay">
                    <div className="modal-content animate-fade-in" style={{ maxWidth: '450px' }}>
                        <h2 className="mb-1">Log Your Training Skills</h2>
                        <p className="text-muted mb-4">You're clocking out. What skills did you practice today?</p>

                        <form onSubmit={submitClockOutWithSkills}>
                            {ojtSkills.map((skill, index) => (
                                <div key={index} className="flex gap-2 mb-2 items-center">
                                    <input
                                        type="text"
                                        placeholder="Skill (e.g., React)"
                                        className="flex-1"
                                        style={{ padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                                        value={skill.skill_name}
                                        onChange={e => updateSkillRow(index, 'skill_name', e.target.value)}
                                        required
                                    />
                                    <input
                                        type="number"
                                        placeholder="Hrs"
                                        step="0.5"
                                        min="0.5"
                                        style={{ width: '80px', padding: '0.5rem', borderRadius: 'var(--radius-md)', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                                        value={skill.hours}
                                        onChange={e => updateSkillRow(index, 'hours', e.target.value)}
                                        required
                                    />
                                    {ojtSkills.length > 1 && (
                                        <button type="button" onClick={() => removeSkillRow(index)} className="btn btn-outline" style={{ padding: '0.4rem', border: 'none', color: 'var(--accent-danger)' }} title="Remove Skill">
                                            <X size={16} />
                                        </button>
                                    )}
                                </div>
                            ))}

                            <button type="button" onClick={addSkillRow} className="btn w-full mt-2 mb-4" style={{ background: 'rgba(255,255,255,0.05)', border: '1px dashed rgba(255,255,255,0.2)' }}>
                                <Plus size={16} className="inline mr-2" /> Add Another Skill
                            </button>

                            <div className="flex gap-2 justify-end mt-4">
                                <button type="button" className="btn btn-outline" onClick={() => setShowSkillsModal(false)}>Cancel</button>
                                <button type="submit" className="btn btn-primary" disabled={actionLoading}>Next: Vibe Check</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* VIBE CHECK MODAL */}
            {showVibeModal && (
                <div className="modal-overlay" style={{ backdropFilter: 'blur(10px)' }}>
                    <div className="modal-content animate-fade-in text-center" style={{ maxWidth: '400px', padding: '3rem 2rem' }}>
                        <h2 className="mb-2">How was today?</h2>
                        <p className="text-muted mb-6">One-click vibe check before you clock out.</p>

                        <div className="flex justify-center gap-4">
                            <button onClick={() => submitClockOutWithVibe('great')} disabled={actionLoading} className="btn flex-1 hover:scale-110 transition-transform" style={{ fontSize: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>🚀</button>
                            <button onClick={() => submitClockOutWithVibe('productive')} disabled={actionLoading} className="btn flex-1 hover:scale-110 transition-transform" style={{ fontSize: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>📈</button>
                            <button onClick={() => submitClockOutWithVibe('draining')} disabled={actionLoading} className="btn flex-1 hover:scale-110 transition-transform" style={{ fontSize: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>🫠</button>
                            <button onClick={() => submitClockOutWithVibe('frustrating')} disabled={actionLoading} className="btn flex-1 hover:scale-110 transition-transform" style={{ fontSize: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>🤬</button>
                        </div>

                        <div className="mt-6">
                            <button type="button" className="text-muted hover:text-white transition-colors text-sm" onClick={() => setShowVibeModal(false)} disabled={actionLoading}>
                                Cancel Clock Out
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
};

export default Dashboard;
