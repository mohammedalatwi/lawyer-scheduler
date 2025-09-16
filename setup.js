const db = require('./db');
const bcrypt = require('bcryptjs');

// إضافة بيانات تجريبية للاختبار
db.serialize(() => {
    // إضافة مستخدم تجريبي إذا لم يكن موجوداً
    db.get("SELECT id FROM users WHERE username = 'test'", (err, row) => {
        if (err) {
            console.error('Error checking test user:', err);
            return;
        }
        
        if (!row) {
            const hashedPassword = bcrypt.hashSync('test123', 10);
            
            db.run(
                'INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)',
                ['test', hashedPassword, 'مستخدم تجريبي'],
                function(err) {
                    if (err) {
                        console.error('Error creating test user:', err);
                    } else {
                        console.log('تم إنشاء مستخدم تجريبي بمعرف:', this.lastID);
                        
                        // إضافة قضية تجريبية
                        db.run(
                            'INSERT INTO cases (case_number, client_name, court_name, status, user_id) VALUES (?, ?, ?, ?, ?)',
                            ['TEST-001', 'عميل تجريبي', 'محكمة الرياض', 'pending', this.lastID],
                            function(err) {
                                if (err) {
                                    console.error('Error creating test case:', err);
                                } else {
                                    console.log('تم إنشاء قضية تجريبية بمعرف:', this.lastID);
                                    
                                    // إضافة جلسة تجريبية
                                    const sessionDate = new Date();
                                    sessionDate.setDate(sessionDate.getDate() + 2);
                                    
                                    db.run(
                                        'INSERT INTO sessions (case_id, session_date, notes) VALUES (?, ?, ?)',
                                        [this.lastID, sessionDate.toISOString(), 'جلسة تجريبية'],
                                        function(err) {
                                            if (err) {
                                                console.error('Error creating test session:', err);
                                            } else {
                                                console.log('تم إنشاء جلسة تجريبية بمعرف:', this.lastID);
                                            }
                                        }
                                    );
                                }
                            }
                        );
                    }
                }
            );
        }
    });
});

console.log('تم إعداد قاعدة البيانات بنجاح');