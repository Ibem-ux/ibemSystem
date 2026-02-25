const express = require('express');
const cors = require('cors');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
require('dotenv').config();
const http = require('http');
const { Server } = require('socket.io');

const db = require('./database');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: '*', // Adjust this for production
        methods: ['GET', 'POST']
    }
});

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_key_for_dev_only';

// --- WEBSOCKET CHAT STATE ---
const chatHistory = [];
const MAX_CHAT_HISTORY = 50;

io.on('connection', (socket) => {
    console.log(`User connected to socket: ${socket.id}`);

    // Send chat history to newly connected user
    socket.emit('chat_history', chatHistory);

    socket.on('send_message', (msgData) => {
        const message = {
            id: Date.now(),
            text: msgData.text,
            sender: msgData.sender,
            timestamp: new Date().toISOString()
        };
        chatHistory.push(message);
        if (chatHistory.length > MAX_CHAT_HISTORY) chatHistory.shift();

        // Broadcast to everyone
        io.emit('receive_message', message);
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
    });
});

// --- AUTH MIDDLEWARE ---
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) return res.sendStatus(403);
        req.user = user;
        next();
    });
};

const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Forbidden' });
        }
        next();
    };
};

// --- AUTH ROUTES ---
app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body;
    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);

    if (!user || !bcrypt.compareSync(password, user.password)) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, full_name: user.full_name },
        JWT_SECRET,
        { expiresIn: '24h' }
    );

    res.json({ token, user: { id: user.id, email: user.email, role: user.role, full_name: user.full_name } });
});

// --- USER MANAGEMENT (Admin/HR) ---
app.post('/api/users', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { email, full_name, password, role, department, allocated_hours } = req.body;
    try {
        const hashedPassword = bcrypt.hashSync(password, 10);
        const result = db.prepare(`
      INSERT INTO users (email, full_name, password, role, department, allocated_hours)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(email, full_name, hashedPassword, role || 'employee', department || null, allocated_hours || 0);

        res.status(201).json({ id: result.lastInsertRowid, email, full_name, role, department, allocated_hours });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            res.status(400).json({ error: 'Email already exists' });
        } else {
            res.status(500).json({ error: 'Database error' });
        }
    }
});

app.get('/api/users', authenticateToken, authorizeRole(['admin', 'hr']), (req, res) => {
    const users = db.prepare('SELECT id, email, full_name, role, department, allocated_hours, completed_hours, current_streak, aura_points, created_at FROM users').all();
    res.json(users);
});

app.put('/api/users/:id', authenticateToken, authorizeRole(['admin', 'hr']), (req, res) => {
    const userId = req.params.id;
    const { email, full_name, role, department, allocated_hours, completed_hours } = req.body;

    try {
        db.prepare(`
            UPDATE users 
            SET email = ?, full_name = ?, role = ?, department = ?, allocated_hours = ?, completed_hours = ?
            WHERE id = ?
        `).run(email, full_name, role, department || null, allocated_hours || 0, completed_hours || 0, userId);

        res.json({ success: true, message: 'User updated successfully' });
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
            res.status(400).json({ error: 'Email already exists' });
        } else {
            console.error('Update User Error:', error);
            res.status(500).json({ error: 'Database error: ' + error.message });
        }
    }
});

// --- TIME TRACKING ---
app.post('/api/time/clock-in', authenticateToken, (req, res) => {
    try {
        const { lat, lng } = req.body;
        // Check if already clocked in but not clocked out
        const activeLog = db.prepare("SELECT * FROM time_logs WHERE employee_id = ? AND status IN ('active', 'focus', 'break')").get(req.user.id);

        if (activeLog) {
            return res.status(400).json({ error: 'Already clocked in' });
        }

        // --- STREAK CALCULATION LOGIC ---
        // Find their most recent completed login to see if it was yesterday
        const lastLog = db.prepare('SELECT clock_in FROM time_logs WHERE employee_id = ? ORDER BY clock_in DESC LIMIT 1').get(req.user.id);
        let newStreak = 1;

        if (lastLog) {
            const lastClockIn = new Date(lastLog.clock_in);
            const today = new Date();

            // Normalize to midnight for fair day comparison
            lastClockIn.setHours(0, 0, 0, 0);
            const todayMidnight = new Date(today);
            todayMidnight.setHours(0, 0, 0, 0);

            const diffTime = Math.abs(todayMidnight - lastClockIn);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

            const userRec = db.prepare('SELECT current_streak, longest_streak FROM users WHERE id = ?').get(req.user.id);

            if (diffDays === 1) {
                // Consecutive day
                newStreak = userRec.current_streak + 1;
            } else if (diffDays === 0) {
                // Clocking in again on the same day, streak remains
                newStreak = userRec.current_streak;
            }
            // else diffDays > 1, streak resets to 1 (which is the default)

            const newLongest = Math.max(newStreak, userRec.longest_streak);
            db.prepare('UPDATE users SET current_streak = ?, longest_streak = ? WHERE id = ?').run(newStreak, newLongest, req.user.id);
        } else {
            // First time ever clocking in
            db.prepare('UPDATE users SET current_streak = 1, longest_streak = 1 WHERE id = ?').run(req.user.id);
        }

        const result = db.prepare(`
      INSERT INTO time_logs (employee_id, status, clock_in_lat, clock_in_lng)
      VALUES (?, 'active', ?, ?)
    `).run(req.user.id, lat || null, lng || null);

        // Notify all clients that the Team Pulse needs an update
        io.emit('pulse_update');

        res.status(201).json({ id: result.lastInsertRowid, message: 'Clocked in successfully', clock_in: new Date().toISOString() });
    } catch (error) {
        console.error('Clock-in Error:', error);
        res.status(500).json({ error: 'Database error: ' + error.message });
    }
});

app.post('/api/time/clock-out', authenticateToken, (req, res) => {
    try {
        const { lat, lng, skills, vibe } = req.body;
        const activeLog = db.prepare("SELECT * FROM time_logs WHERE employee_id = ? AND status IN ('active', 'focus', 'break')").get(req.user.id);

        if (!activeLog) {
            return res.status(400).json({ error: 'No active clock-in found' });
        }

        db.prepare(`
      UPDATE time_logs 
      SET clock_out = CURRENT_TIMESTAMP, status = 'completed', clock_out_lat = ?, clock_out_lng = ?
      WHERE id = ?
    `).run(lat || null, lng || null, activeLog.id);

        // Fetch the updated log to calculate duration
        const updatedLog = db.prepare('SELECT clock_in, clock_out FROM time_logs WHERE id = ?').get(activeLog.id);
        const clockInTime = new Date(updatedLog.clock_in);
        const clockOutTime = new Date(updatedLog.clock_out);
        const hoursWorked = (clockOutTime - clockInTime) / (1000 * 60 * 60);

        // Add to completed_hours for the user
        db.prepare('UPDATE users SET completed_hours = completed_hours + ? WHERE id = ?').run(hoursWorked, req.user.id);

        if (skills && Array.isArray(skills)) {
            const insertSkill = db.prepare('INSERT INTO skills_log (employee_id, skill_name, hours) VALUES (?, ?, ?)');
            skills.forEach(s => {
                insertSkill.run(req.user.id, s.skill_name || 'General', parseFloat(s.hours) || 0);
            });
        }

        if (vibe) {
            db.prepare('INSERT INTO daily_vibes (employee_id, vibe) VALUES (?, ?)').run(req.user.id, vibe);
        }

        // Notify all clients that the Team Pulse needs an update
        io.emit('pulse_update');

        res.json({ message: 'Clocked out successfully', clock_out: new Date().toISOString(), hoursWorked });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

app.get('/api/time/logs', authenticateToken, (req, res) => {
    try {
        let logs;
        if (req.user.role === 'employee') {
            logs = db.prepare(`
        SELECT tl.*, u.full_name as employee_name
        FROM time_logs tl
        JOIN users u ON tl.employee_id = u.id
        WHERE tl.employee_id = ?
        ORDER BY tl.clock_in DESC
      `).all(req.user.id);
        } else {
            // HR and Admin can see all
            logs = db.prepare(`
        SELECT tl.*, u.full_name as employee_name
        FROM time_logs tl
        JOIN users u ON tl.employee_id = u.id
        ORDER BY tl.clock_in DESC
      `).all();
        }
        res.json(logs);
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

// Current active status
app.get('/api/time/status', authenticateToken, (req, res) => {
    try {
        const activeLog = db.prepare("SELECT * FROM time_logs WHERE employee_id = ? AND status IN ('active', 'focus', 'break')").get(req.user.id);
        const userRec = db.prepare('SELECT current_streak, allocated_hours, completed_hours FROM users WHERE id = ?').get(req.user.id);
        res.json({
            isClockedIn: !!activeLog,
            activeLog,
            current_streak: userRec.current_streak,
            allocated_hours: userRec.allocated_hours,
            completed_hours: userRec.completed_hours
        });
    } catch (error) {
        res.status(500).json({ error: 'Database error' });
    }
});

// --- THE TRIFECTA NEW ROUTES ---

app.post('/api/time/standup', authenticateToken, (req, res) => {
    const { yesterday_summary, today_focus } = req.body;
    try {
        db.prepare(`
            INSERT INTO daily_standups (employee_id, yesterday_summary, today_focus)
            VALUES (?, ?, ?)
        `).run(req.user.id, yesterday_summary, today_focus);
        res.json({ success: true });
    } catch (error) {
        res.status(500).json({ error: 'Failed to save standup' });
    }
});

app.post('/api/time/change-status', authenticateToken, (req, res) => {
    const { status } = req.body; // 'active', 'focus', 'break'
    if (!['active', 'focus', 'break'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
    }
    try {
        const activeLog = db.prepare("SELECT * FROM time_logs WHERE employee_id = ? AND status IN ('active', 'focus', 'break')").get(req.user.id);
        if (!activeLog) return res.status(400).json({ error: 'Not currently clocked in' });

        db.prepare('UPDATE time_logs SET status = ? WHERE id = ?').run(status, activeLog.id);

        // Notify all clients that the Team Pulse needs an update
        io.emit('pulse_update');

        res.json({ success: true, status });
    } catch (error) {
        res.status(500).json({ error: 'Failed to update status' });
    }
});

app.get('/api/time/team-pulse', authenticateToken, authorizeRole(['admin', 'hr']), (req, res) => {
    try {
        // Complex query to get all users, their current status if clocked in, and their latest standup today
        const pulse = db.prepare(`
            SELECT 
                u.id, u.full_name, u.email, u.current_streak,
                tl.status as current_status, tl.clock_in,
                ds.yesterday_summary, ds.today_focus
            FROM users u
            LEFT JOIN (
                SELECT employee_id, status, clock_in FROM time_logs 
                WHERE status IN ('active', 'focus', 'break')
            ) tl ON u.id = tl.employee_id
            LEFT JOIN (
                SELECT employee_id, yesterday_summary, today_focus FROM daily_standups
                WHERE date(created_at) = date('now')
            ) ds ON u.id = ds.employee_id
            ORDER BY tl.status DESC, u.full_name ASC
        `).all();

        res.json(pulse);
    } catch (error) {
        res.status(500).json({ error: 'Database error fetching pulse' });
    }
});

server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
