const db = require('./database');
db.prepare("DELETE FROM time_logs WHERE status != 'completed'").run();
console.log("Deleted stuck active logs");
