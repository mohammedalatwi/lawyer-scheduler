const express = require('express');
const path = require('path');
const session = require('express-session');
const db = require('./db.js');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// حل مشكلة CORS
app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', 'http://localhost:3000');
    res.header('Access-Control-Allow-Credentials', true);
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    next();
});

// Session configuration
app.use(session({
    secret: 'lawyer-scheduler-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// تحميل routes
app.use('/auth', require('./routes/auth'));
app.use('/cases', require('./routes/cases'));
app.use('/sessions', require('./routes/sessions'));
app.use('/notifications', require('./routes/notifications').router);

// Check session endpoint
app.get('/checkSession', (req, res) => {
    if (req.session.userId) {
        res.json({ loggedIn: true, user: req.session.username });
    } else {
        res.json({ loggedIn: false });
    }
});

// Logout endpoint
app.post('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ error: 'Failed to logout' });
        }
        res.clearCookie('connect.sid');
        res.json({ success: true });
    });
});

// إنشاء بيانات تجريبية تلقائياً
function createSampleData() {
    console.log('التحقق من وجود بيانات تجريبية...');
    
    db.get("SELECT COUNT(*) as count FROM users", (err, row) => {
        if (err) {
            console.error('خطأ في التحقق من المستخدمين:', err);
            return;
        }
        
        if (row.count === 0) {
            console.log('إنشاء بيانات تجريبية...');
            const bcrypt = require('bcryptjs');
            const hashedPassword = bcrypt.hashSync('test123', 10);
            
            db.run(
                'INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)',
                ['test', hashedPassword, 'مستخدم تجريبي'],
                function(err) {
                    if (err) {
                        console.error('خطأ في إنشاء المستخدم التجريبي:', err);
                        return;
                    }
                    
                    const userId = this.lastID;
                    console.log('تم إنشاء مستخدم تجريبي بمعرف:', userId);
                    
                    // إضافة قضايا تجريبية
                    const sampleCases = [
                        { number: '2024-CIV-001', client: 'أحمد محمد', court: 'محكمة الرياض', status: 'pending' },
                        { number: '2024-CIV-002', client: 'سارة عبدالله', court: 'محكمة جدة', status: 'in_progress' },
                        { number: '2024-CRIM-001', client: 'خالد فهد', court: 'محكمة الدمام', status: 'completed' }
                    ];
                    
                    sampleCases.forEach((caseData, index) => {
                        db.run(
                            'INSERT INTO cases (case_number, client_name, court_name, status, user_id) VALUES (?, ?, ?, ?, ?)',
                            [caseData.number, caseData.client, caseData.court, caseData.status, userId],
                            function(err) {
                                if (err) {
                                    console.error('خطأ في إنشاء القضية التجريبية:', err);
                                    return;
                                }
                                
                                const caseId = this.lastID;
                                console.log('تم إنشاء قضية تجريبية بمعرف:', caseId);
                                
                                // إضافة جلسات تجريبية للقضية
                                const sessionDate = new Date();
                                sessionDate.setDate(sessionDate.getDate() + (index + 2));
                                
                                db.run(
                                    'INSERT INTO sessions (case_id, session_date, notes) VALUES (?, ?, ?)',
                                    [caseId, sessionDate.toISOString(), `الجلسة ${index + 1} للقضية ${caseData.number}`],
                                    function(err) {
                                        if (err) {
                                            console.error('خطأ في إنشاء الجلسة التجريبية:', err);
                                        } else {
                                            console.log('تم إنشاء جلسة تجريبية بمعرف:', this.lastID);
                                        }
                                    }
                                );
                            }
                        );
                    });
                }
            );
        } else {
            console.log('يوجد بالفعل بيانات في النظام');
        }
    });
}

// نقطة نهاية لإنشاء بيانات تجريبية
app.post('/create-sample-data', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'يجب تسجيل الدخول' });
    }
    
    const userId = req.session.userId;
    console.log('إنشاء بيانات تجريبية للمستخدم:', userId);
    
    const sampleCases = [
        { number: '2024-CIV-001', client: 'أحمد محمد', court: 'محكمة الرياض', status: 'pending' },
        { number: '2024-CIV-002', client: 'سارة عبدالله', court: 'محكمة جدة', status: 'in_progress' },
        { number: '2024-CRIM-001', client: 'خالد فهد', court: 'محكمة الدمام', status: 'completed' }
    ];
    
    let casesCreated = 0;
    let sessionsCreated = 0;
    
    sampleCases.forEach((caseData, index) => {
        db.run(
            'INSERT INTO cases (case_number, client_name, court_name, status, user_id) VALUES (?, ?, ?, ?, ?)',
            [caseData.number, caseData.client, caseData.court, caseData.status, userId],
            function(err) {
                if (err) {
                    console.error('خطأ في إنشاء القضية التجريبية:', err);
                    return;
                }
                
                const caseId = this.lastID;
                casesCreated++;
                
                // إضافة جلسات تجريبية للقضية
                const sessionDate = new Date();
                sessionDate.setDate(sessionDate.getDate() + (index + 2));
                
                db.run(
                    'INSERT INTO sessions (case_id, session_date, notes) VALUES (?, ?, ?)',
                    [caseId, sessionDate.toISOString(), `الجلسة ${index + 1} للقضية ${caseData.number}`],
                    function(err) {
                        if (err) {
                            console.error('خطأ في إنشاء الجلسة التجريبية:', err);
                        } else {
                            sessionsCreated++;
                        }
                        
                        // عندما تنتهي جميع الإدخالات
                        if (casesCreated === sampleCases.length && sessionsCreated === sampleCases.length) {
                            res.json({ 
                                success: true, 
                                message: `تم إنشاء ${casesCreated} قضايا و ${sessionsCreated} جلسات تجريبية` 
                            });
                        }
                    }
                );
            }
        );
    });
});

// Start server
app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
    console.log('Connected to SQLite database.');
    
    // إنشاء بيانات تجريبية بعد بدء التشغيل
    setTimeout(createSampleData, 1000);
});