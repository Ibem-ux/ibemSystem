const db = require('./database');
try {
    db.prepare("INSERT INTO time_logs (employee_id, status, clock_in_lat, clock_in_lng) VALUES (?, 'active', ?, ?)").run(1, 12.34, 56.78);
    console.log("Insert success!");
} catch (e) {
    console.error("Insert error:", e);
}
