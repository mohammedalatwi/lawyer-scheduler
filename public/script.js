// عناصر DOM
const userNameElement = document.getElementById('userName');
const logoutBtn = document.getElementById('logoutBtn');
const casesTableBody = document.getElementById('casesTableBody');
const messageArea = document.getElementById('messageArea');
const addCaseBtn = document.getElementById('addCaseBtn');
const caseModal = document.getElementById('caseModal');
const caseForm = document.getElementById('caseForm');
const modalTitle = document.getElementById('modalTitle');
const closeModal = document.querySelector('.close');

// التحقق من حالة الجلسة
async function checkSession() {
    try {
        const res = await fetch("/checkSession", { 
            credentials: "include" 
        });
        
        if (!res.ok) {
            throw new Error('فشل في التحقق من الجلسة');
        }
        
        const data = await res.json();
        
        if (!data.loggedIn) {
            // إذا لم يكن المستخدم مسجلاً، توجيه إلى صفحة تسجيل الدخول
            window.location.href = "login.html";
        } else {
            // عرض اسم المستخدم إذا كان متوفراً
            if (data.user) {
                userNameElement.textContent = `مرحباً، ${data.user}`;
            }
            
            // تحميل القضايا
            loadCases();
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('حدث خطأ في النظام، يرجى المحاولة مرة أخرى', 'error');
    }
}

// تحميل القضايا وعرضها
async function loadCases() {
    try {
        console.log('جاري تحميل القضايا...');
        const res = await fetch("/cases/all", { 
            credentials: "include" 
        });
        
        if (!res.ok) {
            throw new Error('فشل في تحميل القضايا: ' + res.status);
        }
        
        const cases = await res.json();
        console.log('تم تحميل القضايا:', cases);
        
        // عرض القضايا في الجدول
        const casesTableBody = document.getElementById('casesTableBody');
        if (casesTableBody) {
            casesTableBody.innerHTML = "";
            
            if (cases.length === 0) {
                casesTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" style="text-align: center;">
                            لا توجد قضايا لعرضها
                        </td>
                    </tr>
                `;
                return;
            }
            
            cases.forEach(c => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td>${c.case_number || 'غير محدد'}</td>
                    <td>${c.client_name || 'غير محدد'}</td>
                    <td>${c.court_name || 'غير محدد'}</td>
                    <td>${c.created_at ? new Date(c.created_at).toLocaleDateString('ar-SA') : 'غير محدد'}</td>
                    <td>${getStatusBadge(c.status)}</td>
                    <td>
                        <button class="btn" onclick="editCase(${c.id})">تعديل</button>
                        <button class="btn delete-btn" onclick="deleteCase(${c.id})">حذف</button>
                    </td>
                `;
                casesTableBody.appendChild(row);
            });
        } else {
            console.error('عنصر casesTableBody غير موجود في الصفحة');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('فشل في تحميل القضايا: ' + error.message, 'error');
    }
}

// دالة مساعدة لعرض حالة القضية
function getStatusBadge(status) {
    const statuses = {
        'pending': { text: 'قيد الانتظار', color: '#f39c12' },
        'in_progress': { text: 'قيد العمل', color: '#3498db' },
        'completed': { text: 'مكتمل', color: '#2ecc71' },
        'cancelled': { text: 'ملغى', color: '#e74c3c' }
    };
    
    const statusInfo = statuses[status] || { text: 'غير محدد', color: '#95a5a6' };
    return `<span style="background-color: ${statusInfo.color}; color: white; padding: 5px 10px; border-radius: 20px;">${statusInfo.text}</span>`;
}

// عرض رسائل للمستخدم
function showMessage(message, type = 'info') {
    const alertClass = type === 'error' ? 'alert error' : 'alert info';
    messageArea.innerHTML = `
        <div class="${alertClass}">
            ${message}
        </div>
    `;
    
    // إخفاء الرسالة بعد 5 ثواني
    setTimeout(() => {
        messageArea.innerHTML = '';
    }, 5000);
}

// تسجيل الخروج
async function logout() {
    try {
        const res = await fetch("/logout", { 
            method: "POST",
            credentials: "include" 
        });
        
        if (res.ok) {
            window.location.href = "login.html";
        } else {
            throw new Error('فشل في تسجيل الخروج');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage('فشل في تسجيل الخروج', 'error');
    }
}

// إنشاء شارة الحالة
function getStatusBadge(status) {
    const statuses = {
        'pending': { text: 'قيد الانتظار', color: '#f39c12' },
        'in_progress': { text: 'قيد العمل', color: '#3498db' },
        'completed': { text: 'مكتمل', color: '#2ecc71' },
        'cancelled': { text: 'ملغى', color: '#e74c3c' }
    };
    
    const statusInfo = statuses[status] || { text: 'غير محدد', color: '#95a5a6' };
    return `<span style="background-color: ${statusInfo.color}; color: white; padding: 5px 10px; border-radius: 20px;">${statusInfo.text}</span>`;
}

// فتح نموذج إضافة قضية
function openAddCaseModal() {
    document.getElementById('caseId').value = '';
    document.getElementById('caseNumber').value = '';
    document.getElementById('clientName').value = '';
    document.getElementById('courtName').value = '';
    document.getElementById('caseStatus').value = 'pending';
    modalTitle.textContent = 'إضافة قضية جديدة';
    caseModal.style.display = 'block';
}

// تعديل قضية
async function editCase(caseId) {
    try {
        const res = await fetch(`/cases/${caseId}`, {
            credentials: "include"
        });
        
        if (!res.ok) {
            throw new Error('فشل في تحميل بيانات القضية');
        }
        
        const caseData = await res.json();
        
        // تعبئة النموذج ببيانات القضية
        document.getElementById('caseId').value = caseData.id;
        document.getElementById('caseNumber').value = caseData.case_number;
        document.getElementById('clientName').value = caseData.client_name;
        document.getElementById('courtName').value = caseData.court_name;
        document.getElementById('caseStatus').value = caseData.status;
        
        modalTitle.textContent = 'تعديل القضية';
        caseModal.style.display = 'block';
    } catch (error) {
        console.error('Error:', error);
        showMessage('فشل في تحميل بيانات القضية', 'error');
    }
}

// حذف قضية
async function deleteCase(caseId) {
    if (confirm('هل أنت متأكد من رغبتك في حذف هذه القضية؟')) {
        try {
            const res = await fetch(`/cases/${caseId}`, {
                method: "DELETE",
                credentials: "include"
            });
            
            if (res.ok) {
                showMessage('تم حذف القضية بنجاح', 'success');
                // إعادة تحميل القضايا
                loadCases();
            } else {
                throw new Error('فشل في حذف القضية');
            }
        } catch (error) {
            console.error('Error:', error);
            showMessage('فشل في حذف القضية', 'error');
        }
    }
}

// إرسال نموذج القضية
caseForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const caseId = document.getElementById('caseId').value;
    const caseData = {
        case_number: document.getElementById('caseNumber').value,
        client_name: document.getElementById('clientName').value,
        court_name: document.getElementById('courtName').value,
        status: document.getElementById('caseStatus').value
    };
    
    try {
        const url = caseId ? `/cases/${caseId}` : '/cases';
        const method = caseId ? 'PUT' : 'POST';
        
        const res = await fetch(url, {
            method: method,
            headers: {
                'Content-Type': 'application/json'
            },
            credentials: "include",
            body: JSON.stringify(caseData)
        });
        
        if (res.ok) {
            showMessage(caseId ? 'تم تحديث القضية بنجاح' : 'تم إضافة القضية بنجاح', 'success');
            caseModal.style.display = 'none';
            loadCases();
        } else {
            throw new Error(caseId ? 'فشل في تحديث القضية' : 'فشل في إضافة القضية');
        }
    } catch (error) {
        console.error('Error:', error);
        showMessage(error.message, 'error');
    }
});

// إضافة مستمعي الأحداث
if (logoutBtn) {
    logoutBtn.addEventListener('click', logout);
}

if (addCaseBtn) {
    addCaseBtn.addEventListener('click', openAddCaseModal);
}

if (closeModal) {
    closeModal.addEventListener('click', () => {
        caseModal.style.display = 'none';
    });
}

// إغلاق النموذج عند النقر خارج المحتوى
window.addEventListener('click', (e) => {
    if (e.target === caseModal) {
        caseModal.style.display = 'none';
    }
});

// التحقق من الجلسة عند تحميل الصفحة
document.addEventListener('DOMContentLoaded', checkSession);