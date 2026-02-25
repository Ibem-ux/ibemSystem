import React from 'react';

const DeskProfile = ({ user }) => {
    const streak = user?.current_streak || 0;

    // We'll use absolute positioning to layer transparent SVGs on top of each other.
    return (
        <div style={{ position: 'relative', width: '200px', height: '150px', margin: '0 auto' }}>
            {/* BASE DESK LAYER (Always Visible) */}
            <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
                {/* Wall */}
                <rect x="0" y="0" width="200" height="120" fill="#2d3748" />
                {/* Floor */}
                <rect x="0" y="120" width="200" height="30" fill="#1a202c" />

                {/* Desk Legs */}
                <rect x="20" y="80" width="10" height="40" fill="#4a5568" />
                <rect x="170" y="80" width="10" height="40" fill="#4a5568" />
                {/* Desk Top */}
                <rect x="10" y="70" width="180" height="10" fill="#718096" />

                {/* Laptop */}
                <rect x="75" y="55" width="50" height="30" rx="2" fill="#e2e8f0" />
                <rect x="70" y="66" width="60" height="4" fill="#a0aec0" />
            </svg>

            {/* STREAK >= 3: Coffee Mug */}
            {streak >= 3 && (
                <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <path d="M 45 60 C 45 70, 55 70, 55 60 V 50 H 45 Z" fill="#f56565" />
                    <path d="M 55 52 C 60 52, 60 58, 55 58" fill="none" stroke="#f56565" strokeWidth="2" />
                    {/* Steam */}
                    <path d="M 48 45 Q 50 40 48 35" fill="none" stroke="#cbd5e0" strokeWidth="1" />
                    <path d="M 52 46 Q 54 41 52 36" fill="none" stroke="#cbd5e0" strokeWidth="1" />
                </svg>
            )}

            {/* STREAK >= 7: House Plant */}
            {streak >= 7 && (
                <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    {/* Pot */}
                    <polygon points="140,70 160,70 155,55 145,55" fill="#d69e2e" />
                    {/* Leaves */}
                    <ellipse cx="150" cy="45" rx="5" ry="15" fill="#48bb78" transform="rotate(30 150 45)" />
                    <ellipse cx="145" cy="45" rx="5" ry="15" fill="#38a169" transform="rotate(-30 145 45)" />
                    <ellipse cx="152" cy="40" rx="4" ry="12" fill="#2f855a" />
                </svg>
            )}

            {/* STREAK >= 14: Dual Monitor (Replaces/Adds to Laptop) */}
            {streak >= 14 && (
                <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    {/* Stand */}
                    <rect x="110" y="55" width="6" height="15" fill="#4a5568" />
                    <rect x="100" y="68" width="26" height="2" fill="#718096" />
                    {/* Screen */}
                    <rect x="90" y="30" width="46" height="28" rx="2" fill="#1a202c" stroke="#e2e8f0" strokeWidth="2" />
                    {/* Code lines on screen */}
                    <line x1="95" y1="35" x2="110" y2="35" stroke="#48bb78" strokeWidth="1" />
                    <line x1="95" y1="40" x2="125" y2="40" stroke="#48bb78" strokeWidth="1" />
                    <line x1="95" y1="45" x2="115" y2="45" stroke="#48bb78" strokeWidth="1" />
                </svg>
            )}

            {/* STREAK >= 30: Sleeping Cat */}
            {streak >= 30 && (
                <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    {/* Body */}
                    <ellipse cx="130" cy="65" rx="12" ry="6" fill="#ed8936" />
                    {/* Head */}
                    <circle cx="120" cy="65" r="5" fill="#ed8936" />
                    {/* Ears */}
                    <polygon points="115,62 118,58 120,62" fill="#ed8936" />
                    <polygon points="120,62 122,58 125,62" fill="#ed8936" />
                    {/* Tail */}
                    <path d="M 140 65 Q 148 60 145 55" fill="none" stroke="#ed8936" strokeWidth="3" strokeLinecap="round" />
                    {/* Zzz */}
                    <text x="115" y="52" fill="#cbd5e0" fontSize="8" fontFamily="sans-serif">z</text>
                    <text x="120" y="47" fill="#cbd5e0" fontSize="10" fontFamily="sans-serif">z</text>
                </svg>
            )}

            {/* STREAK >= 60: Neon Glowing Sign on Wall */}
            {streak >= 60 && (
                <svg viewBox="0 0 200 150" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
                    <text x="100" y="25" fill="#f6e05e" fontSize="16" fontFamily="monospace" fontWeight="bold" textAnchor="middle" style={{ textShadow: '0 0 10px #ecc94b, 0 0 20px #ecc94b' }}>
                        {'<DEV />'}
                    </text>
                </svg>
            )}

        </div>
    );
};

export default DeskProfile;
