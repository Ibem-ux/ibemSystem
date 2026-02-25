import React from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Clock, Users, LogOut, LayoutDashboard } from 'lucide-react';
import TavernChat from './TavernChat';
import './Layout.css';

const Layout = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const isActive = (path) => location.pathname === path;

    return (
        <div className="app-container">
            <aside className="sidebar">
                <div className="sidebar-header">
                    <h2>TimeKeeper</h2>
                    <span className="role-badge">{user?.role}</span>
                </div>

                <nav className="sidebar-nav">
                    <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <LayoutDashboard size={20} /> Dashboard
                    </NavLink>
                    <NavLink to="/logs" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                        <Clock size={20} /> Time Logs
                    </NavLink>

                    {(user?.role === 'admin' || user?.role === 'hr') && (
                        <NavLink to="/users" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                            <Users size={20} /> Manage Users
                        </NavLink>
                    )}
                </nav>

                <div className="sidebar-footer">
                    <div className="user-info">
                        <strong>{user?.full_name}</strong>
                        <small>{user?.email}</small>
                    </div>
                    <button onClick={handleLogout} className="btn btn-outline logout-btn">
                        <LogOut size={16} /> Logout
                    </button>
                </div>
            </aside>

            <main className="main-content animate-fade-in">
                <Outlet />
            </main>

            <TavernChat />
        </div>
    );
};

export default Layout;
