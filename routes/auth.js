const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../db');
const router = express.Router();

// POST /auth/register - تسجيل مستخدم جديد
router.post('/register', async (req, res) => {
    const { username, password, full_name } = req.body;
    
    console.log('بيانات التسجيل:', { username, full_name });
    
    if (!username || !password || !full_name) {
        return res.status(400).json({ error: 'جميع الحقول مطلوبة' });
    }
    
    try {
        // Check if user already exists
        db.get('SELECT id FROM users WHERE username = ?', [username], async (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (row) {
                return res.status(400).json({ error: 'اسم المستخدم موجود مسبقاً' });
            }
            
            try {
                // Hash password
                const hashedPassword = await bcrypt.hash(password, 10);
                
                // Insert new user
                db.run(
                    'INSERT INTO users (username, password, full_name) VALUES (?, ?, ?)',
                    [username, hashedPassword, full_name],
                    function(err) {
                        if (err) {
                            console.error('خطأ في إنشاء المستخدم:', err);
                            return res.status(500).json({ error: 'فشل في إنشاء المستخدم', details: err.message });
                        }
                        
                        console.log('تم إنشاء مستخدم جديد بمعرف:', this.lastID);
                        res.json({ success: true, message: 'تم إنشاء المستخدم بنجاح' });
                    }
                );
            } catch (hashError) {
                console.error('خطأ في تشفير كلمة المرور:', hashError);
                res.status(500).json({ error: 'خطأ في معالجة كلمة المرور' });
            }
        });
    } catch (error) {
        console.error('خطأ غير متوقع في التسجيل:', error);
        res.status(500).json({ error: 'خطأ في الخادم' });
    }
});

// POST /auth/login - تسجيل الدخول
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    if (!username || !password) {
        return res.status(400).json({ error: 'اسم المستخدم وكلمة المرور مطلوبان' });
    }
    
    // Find user by username
    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, row) => {
        if (err) {
            console.error('خطأ في قاعدة البيانات:', err);
            return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
        }
        
        if (!row) {
            return res.status(400).json({ error: 'بيانات الاعتماد غير صحيحة' });
        }
        
        try {
            // Compare passwords
            const validPassword = await bcrypt.compare(password, row.password);
            if (!validPassword) {
                return res.status(400).json({ error: 'بيانات الاعتماد غير صحيحة' });
            }
            
            // Set session
            req.session.userId = row.id;
            req.session.username = row.username;
            
            console.log('تم تسجيل الدخول للمستخدم:', row.username);
            
            res.json({ success: true, message: 'تم تسجيل الدخول بنجاح' });
        } catch (compareError) {
            console.error('خطأ في مقارنة كلمات المرور:', compareError);
            res.status(500).json({ error: 'خطأ في المصادقة' });
        }
    });
});

module.exports = router;