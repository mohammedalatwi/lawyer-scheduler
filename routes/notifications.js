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

// إنشاء إشعار جديد
function createNotification(userId, title, message, type) {
    db.run(
        'INSERT INTO notifications (user_id, title, message, type, is_read) VALUES (?, ?, ?, ?, ?)',
        [userId, title, message, type, 0],
        function(err) {
            if (err) {
                console.error('خطأ في إنشاء الإشعار:', err);
            } else {
                console.log('تم إنشاء إشعار جديد بمعرف:', this.lastID);
            }
        }
    );
}

// GET /notifications/all - جلب جميع إشعارات المستخدم
router.get('/all', requireAuth, (req, res) => {
    const userId = req.session.userId;
    
    db.all(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
        [userId],
        (err, rows) => {
            if (err) {
                console.error('خطأ في جلب الإشعارات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            res.json(rows);
        }
    );
});

// GET /notifications - جلب إشعارات المستخدم (بديل)
router.get('/', requireAuth, (req, res) => {
    const userId = req.session.userId;
    
    db.all(
        'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
        [userId],
        (err, rows) => {
            if (err) {
                console.error('خطأ في جلب الإشعارات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            res.json(rows);
        }
    );
});

// POST /notifications/:id/read - تحديث حالة الإشعار كمقروء
router.post('/:id/read', requireAuth, (req, res) => {
    const notificationId = req.params.id;
    const userId = req.session.userId;
    
    db.run(
        'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
        [notificationId, userId],
        function(err) {
            if (err) {
                console.error('خطأ في تحديث الإشعار:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            res.json({ success: true, message: 'تم تحديث الإشعار' });
        }
    );
});

// DELETE /notifications/:id - حذف إشعار
router.delete('/:id', requireAuth, (req, res) => {
    const notificationId = req.params.id;
    const userId = req.session.userId;
    
    db.run(
        'DELETE FROM notifications WHERE id = ? AND user_id = ?',
        [notificationId, userId],
        function(err) {
            if (err) {
                console.error('خطأ في حذف الإشعار:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            res.json({ success: true, message: 'تم حذف الإشعار' });
        }
    );
});

module.exports = { createNotification, router };