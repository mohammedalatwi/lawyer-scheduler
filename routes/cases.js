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

// GET /cases - جلب جميع قضايا المستخدم
router.get('/', requireAuth, (req, res) => {
    const userId = req.session.userId;
    console.log('جلب القضايا للمستخدم:', userId);
    
    db.all(
        'SELECT * FROM cases WHERE user_id = ? ORDER BY created_at DESC',
        [userId],
        (err, rows) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            console.log('عدد القضايا المسترجعة:', rows.length);
            res.json(rows);
        }
    );
});

// POST /cases - إنشاء قضية جديدة
router.post('/', requireAuth, (req, res) => {
    const { case_number, client_name, court_name, status } = req.body;
    const userId = req.session.userId;
    
    console.log('بيانات إنشاء القضية:', { case_number, client_name, court_name, status, userId });
    
    // التحقق من وجود البيانات المطلوبة
    if (!case_number || !client_name || !court_name) {
        return res.status(400).json({ 
            error: 'بيانات ناقصة',
            details: 'رقم القضية واسم العميل واسم المحكمة مطلوبة'
        });
    }
    
    // إدخال القضية الجديدة في قاعدة البيانات
    db.run(
        'INSERT INTO cases (case_number, client_name, court_name, status, user_id) VALUES (?, ?, ?, ?, ?)',
        [case_number, client_name, court_name, status || 'pending', userId],
        function(err) {
            if (err) {
                console.error('خطأ في إنشاء القضية:', err);
                return res.status(500).json({ 
                    error: 'فشل في إنشاء القضية', 
                    details: err.message 
                });
            }
            
            console.log('تم إنشاء قضية جديدة بمعرف:', this.lastID);
            
            // إرجاع response ناجح
            res.status(201).json({ 
                success: true, 
                message: 'تم إنشاء القضية بنجاح',
                caseId: this.lastID,
                case: {
                    id: this.lastID,
                    case_number: case_number,
                    client_name: client_name,
                    court_name: court_name,
                    status: status || 'pending',
                    user_id: userId
                }
            });
        }
    );
});

// GET /cases/:id - جلب قضية محددة
router.get('/:id', requireAuth, (req, res) => {
    const caseId = req.params.id;
    const userId = req.session.userId;
    
    db.get(
        'SELECT * FROM cases WHERE id = ? AND user_id = ?',
        [caseId, userId],
        (err, row) => {
            if (err) {
                console.error('خطأ في قاعدة البيانات:', err);
                return res.status(500).json({ error: 'خطأ في قاعدة البيانات' });
            }
            
            if (!row) {
                return res.status(404).json({ error: 'القضية غير موجودة' });
            }
            
            res.json(row);
        }
    );
});

// PUT /cases/:id - تحديث قضية
router.put('/:id', requireAuth, (req, res) => {
    const caseId = req.params.id;
    const userId = req.session.userId;
    const { case_number, client_name, court_name, status } = req.body;
    
    db.run(
        `UPDATE cases 
         SET case_number = ?, client_name = ?, court_name = ?, status = ?, updated_at = CURRENT_TIMESTAMP 
         WHERE id = ? AND user_id = ?`,
        [case_number, client_name, court_name, status, caseId, userId],
        function(err) {
            if (err) {
                console.error('خطأ في تحديث القضية:', err);
                return res.status(500).json({ error: 'فشل في تحديث القضية' });
            }
            
            if (this.changes === 0) {
                return res.status(404).json({ error: 'القضية غير موجودة' });
            }
            
            res.json({ success: true, message: 'تم تحديث القضية بنجاح' });
        }
    );
});

// DELETE /cases/:id - حذف قضية
router.delete('/:id', requireAuth, (req, res) => {
    const caseId = req.params.id;
    const userId = req.session.userId;
    
    db.run(
        'DELETE FROM cases WHERE id = ? AND user_id = ?',
        [caseId, userId],
        function(err) {
            if (err) {
                console.error('خطأ في حذف القضية:', err);
                return res.status(500).json({ error: 'فشل في حذف القضية' });
            }
            
            if (this.changes === 0) {
                return res.status(404).json({ error: 'القضية غير موجودة' });
            }
            
            res.json({ success: true, message: 'تم حذف القضية بنجاح' });
        }
    );
});

module.exports = router;