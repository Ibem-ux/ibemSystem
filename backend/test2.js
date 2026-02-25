const db = require('./database');

try {
    const lat = 10, lng = 20;
    const req = { user: { id: 1 } };

    // Check active
    const activeLog = db.prepare("SELECT * FROM time_logs WHERE employee_id = ? AND status IN ('active', 'focus', 'break')").get(req.user.id);
    if (activeLog) {
        console.log('Already clocked in');
        process.exit();
    }

    const lastLog = db.prepare('SELECT clock_in FROM time_logs WHERE employee_id = ? ORDER BY clock_in DESC LIMIT 1').get(req.user.id);
    console.log("Lastlog:", lastLog);
    let newStreak = 1;

    if (lastLog) {
        const lastClockIn = new Date(lastLog.clock_in);
        const today = new Date();
        lastClockIn.setHours(0, 0, 0, 0);
        const todayMidnight = new Date(today);
        todayMidnight.setHours(0, 0, 0, 0);

        const diffTime = Math.abs(todayMidnight - lastClockIn);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        const userRec = db.prepare('SELECT current_streak, longest_streak FROM users WHERE id = ?').get(req.user.id);
        console.log("userRec", userRec);

        if (diffDays === 1) {
            newStreak = userRec.current_streak + 1;
        } else if (diffDays === 0) {
            newStreak = userRec.current_streak;
        }

        const newLongest = Math.max(newStreak, userRec.longest_streak);
        console.log("Updating users with:", newStreak, newLongest);
        db.prepare('UPDATE users SET current_streak = ?, longest_streak = ? WHERE id = ?').run(newStreak, newLongest, req.user.id);
    } else {
        db.prepare('UPDATE users SET current_streak = 1, longest_streak = 1 WHERE id = ?').run(req.user.id);
    }

    const result = db.prepare(`
        INSERT INTO time_logs (employee_id, status, clock_in_lat, clock_in_lng)
        VALUES (?, 'active', ?, ?)
    `).run(req.user.id, lat || null, lng || null);

    console.log("Success! Insert ID:", result.lastInsertRowid);
} catch (e) {
    console.error("APP ERROR:", e);
}
