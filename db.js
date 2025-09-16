const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// الاتصال بقاعدة البيانات
const dbPath = path.join(__dirname, 'lawyer_scheduler.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database:', err.message);
    } else {
        console.log('Connected to SQLite database.');
    }
});

// إنشاء الجداول إذا لم تكن موجودة
db.serialize(() => {
    // جدول المستخدمين
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        full_name TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);
    
    // جدول القضايا
    db.run(`CREATE TABLE IF NOT EXISTS cases (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_number TEXT NOT NULL,
        client_name TEXT NOT NULL,
        court_name TEXT NOT NULL,
        status TEXT DEFAULT 'pending',
        user_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);
    
    // جدول الجلسات
    db.run(`CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        case_id INTEGER,
        session_date DATETIME NOT NULL,
        notes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (case_id) REFERENCES cases (id)
    )`);
    
    // جدول الإشعارات
    db.run(`CREATE TABLE IF NOT EXISTS notifications (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        title TEXT NOT NULL,
        message TEXT NOT NULL,
        type TEXT,
        is_read INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users (id)
    )`);
});

// التحقق من وجود الأعمدة وإضافتها إذا كانت غير موجودة
db.serialize(() => {
    // التحقق من وجود عمود full_name في جدول users
    db.all("PRAGMA table_info(users)", (err, rows) => {
        if (err) {
            console.error('Error checking table structure:', err);
            return;
        }
        
        const hasFullName = rows.some(row => row.name === 'full_name');
        if (!hasFullName) {
            console.log('Adding full_name column to users table');
            db.run("ALTER TABLE users ADD COLUMN full_name TEXT", (err) => {
                if (err) {
                    console.error('Error adding full_name column:', err);
                } else {
                    console.log('Successfully added full_name column');
                }
            });
        }
    });
});

module.exports = db;