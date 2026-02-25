const db = require('./database');

try {
    console.log("Starting migration...");

    db.exec(`
        PRAGMA foreign_keys=off;

        BEGIN TRANSACTION;

        -- Create new table without the CHECK constraint on status
        CREATE TABLE time_logs_new (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_id INTEGER NOT NULL,
            clock_in DATETIME DEFAULT CURRENT_TIMESTAMP,
            clock_out DATETIME,
            status TEXT NOT NULL DEFAULT 'active',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            clock_in_lat FLOAT,
            clock_in_lng FLOAT,
            clock_out_lat FLOAT,
            clock_out_lng FLOAT,
            FOREIGN KEY(employee_id) REFERENCES users(id)
        );

        -- Copy data
        INSERT INTO time_logs_new SELECT * FROM time_logs;

        -- Drop old table
        DROP TABLE time_logs;

        -- Rename new table
        ALTER TABLE time_logs_new RENAME TO time_logs;

        COMMIT;

        PRAGMA foreign_keys=on;
    `);

    console.log("Migration successful!");
} catch (e) {
    console.error("Migration failed:", e);
}
