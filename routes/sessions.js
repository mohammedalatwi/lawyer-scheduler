const express = require('express');
const db = require('../db');
const router = express.Router();

// Middleware للتحقق من صحة المستخدم
function requireAuth(req, res, next) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'يجب تسجيل الدخول' });
    }
    next();
}

// GET /sessions/all - جلب جميع جلسات المستخدم
router.get('/all', requireAuth, (req, res) => {
    const userId = req.session.userId;
    console.log('جلب الجلسات للمستخدم:', userId);
    
    db.all(
        `SELECT s.*, c.case_number, c.client_name 
         FROM sessions s 
         JOIN cases c ON s.case_id = c.id 
         WHERE c.user_id = ? 
         ORDER BY s.session_date DESC`,
        [userId],
        (err, rows) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            console.log('عدد الجلسات المسترجعة:', rows.length);
            res.json(rows);
        }
    );
});

// GET /sessions - جلب جلسات المستخدم (بديل)
router.get('/', requireAuth, (req, res) => {
    const userId = req.session.userId;
    console.log('جلب الجلسات للمستخدم:', userId);
    
    db.all(
        `SELECT s.*, c.case_number, c.client_name 
         FROM sessions s 
         JOIN cases c ON s.case_id = c.id 
         WHERE c.user_id = ? 
         ORDER BY s.session_date DESC`,
        [userId],
        (err, rows) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            console.log('عدد الجلسات المسترجعة:', rows.length);
            res.json(rows);
        }
    );
});

// POST /sessions - إنشاء جلسة جديدة
router.post('/', requireAuth, (req, res) => {
    const { case_id, session_date, notes } = req.body;
    const userId = req.session.userId;
    
    console.log('بيانات إنشاء الجلسة:', { case_id, session_date, notes, userId });
    
    if (!case_id || !session_date) {
        return res.status(400).json({ error: 'معرف القضية وتاريخ الجلسة مطلوبان' });
    }
    
    // التحقق من أن القضية تخص المستخدم
    db.get(
        'SELECT id, case_number FROM cases WHERE id = ? AND user_id = ?',
        [case_id, userId],
        (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'القضية غير موجودة' });
            }
            
            const caseNumber = row.case_number;
            
            // إضافة الجلسة الجديدة
            db.run(
                'INSERT INTO sessions (case_id, session_date, notes) VALUES (?, ?, ?)',
                [case_id, session_date, notes || ''],
                function(err) {
                    if (err) {
                        console.error('خطأ في إنشاء الجلسة:', err);
                        return res.status(500).json({ error: 'فشل في إنشاء الجلسة', details: err.message });
                    }
                    
                    console.log('تم إنشاء جلسة جديدة بمعرف:', this.lastID);
                    
                    // إشعار بإضافة جلسة جديدة
                    const notifications = require('./notifications');
                    notifications.createNotification(
                        userId,
                        'جلسة جديدة',
                        `تمت إضافة جلسة جديدة للقضية ${caseNumber}`,
                        'session'
                    );
                    
                    res.json({ 
                        success: true, 
                        message: 'تم إنشاء الجلسة بنجاح',
                        sessionId: this.lastID 
                    });
                }
            );
        }
    );
});

// GET /sessions/:id - جلب جلسة محددة
router.get('/:id', requireAuth, (req, res) => {
    const sessionId = req.params.id;
    const userId = req.session.userId;
    
    db.get(
        `SELECT s.*, c.case_number, c.client_name 
         FROM sessions s 
         JOIN cases c ON s.case_id = c.id 
         WHERE s.id = ? AND c.user_id = ?`,
        [sessionId, userId],
        (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'الجلسة غير موجودة' });
            }
            
            res.json(row);
        }
    );
});

// PUT /sessions/:id - تعديل جلسة
router.put('/:id', requireAuth, (req, res) => {
    const sessionId = req.params.id;
    const { session_date, notes } = req.body;
    const userId = req.session.userId;
    
    // التحقق من أن الجلسة تخص المستخدم
    db.get(
        `SELECT s.id 
         FROM sessions s 
         JOIN cases c ON s.case_id = c.id 
         WHERE s.id = ? AND c.user_id = ?`,
        [sessionId, userId],
        (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'الجلسة غير موجودة' });
            }
            
            // تحديث الجلسة
            db.run(
                'UPDATE sessions SET session_date = ?, notes = ? WHERE id = ?',
                [session_date, notes, sessionId],
                function(err) {
                    if (err) {
                        console.error('خطأ في تحديث الجلسة:', err);
                        return res.status(500).json({ error: 'فشل في تحديث الجلسة' });
                    }
                    
                    // إشعار بتعديل الجلسة
                    const notifications = require('./notifications');
                    notifications.createNotification(
                        userId,
                        'تعديل الجلسة',
                        `تم تعديل الجلسة ${sessionId}`,
                        'session'
                    );
                    
                    res.json({ success: true, message: 'تم تحديث الجلسة بنجاح' });
                }
            );
        }
    );
});

// DELETE /sessions/:id - حذف جلسة
router.delete('/:id', requireAuth, (req, res) => {
    const sessionId = req.params.id;
    const userId = req.session.userId;
    
    // التحقق من أن الجلسة تخص المستخدم
    db.get(
        `SELECT s.id 
         FROM sessions s 
         JOIN cases c ON s.case_id = c.id 
         WHERE s.id = ? AND c.user_id = ?`,
        [sessionId, userId],
        (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'الجلسة غير موجودة' });
            }
            
            // حذف الجلسة
            db.run(
                'DELETE FROM sessions WHERE id = ?',
                [sessionId],
                function(err) {
                    if (err) {
                        console.error('خطأ في حذف الجلسة:', err);
                        return res.status(500).json({ error: 'فشل في حذف الجلسة' });
                    }
                    
                    // إشعار بحذف الجلسة
                    const notifications = require('./notifications');
                    notifications.createNotification(
                        userId,
                        'حذف الجلسة',
                        `تم حذف الجلسة ${sessionId}`,
                        'session'
                    );
                    
                    res.json({ success: true, message: 'تم حذف الجلسة بنجاح' });
                }
            );
        }
    );
});

module.exports = router;