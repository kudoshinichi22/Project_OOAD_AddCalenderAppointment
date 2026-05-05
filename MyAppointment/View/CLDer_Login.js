
const API_BASE_URL = 'https://localhost:7089/api';
// Giả lập API Đăng nhập
async function loginAPI(name, phone) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, phone: phone })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Sai Họ tên hoặc Số điện thoại!");
    }

    const data = await response.json();
    return { success: true, data: data };
}

async function registerAPI(name, phone) {
    const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name, phone: phone })
    });

    if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.message || "Số điện thoại này đã được đăng ký!");
    }

    const data = await response.json();
    return { success: true, data: data };
}

// ==========================================
// 2. UI LOGIC & SỰ KIỆN GIAO DIỆN
// ==========================================

// DOM Elements
const loginSection = document.getElementById('login-section');
const registerSection = document.getElementById('register-section');
const goToRegisterBtn = document.getElementById('go-to-register');
const goToLoginBtn = document.getElementById('go-to-login');

const loginForm = document.getElementById('login-form');
const registerForm = document.getElementById('register-form');

const loginError = document.getElementById('login-error');
const regMsg = document.getElementById('reg-msg');

// Chuyển đổi giữa 2 form
goToRegisterBtn.addEventListener('click', (e) => {
    e.preventDefault();
    loginSection.classList.add('hidden');
    registerSection.classList.remove('hidden');
    loginForm.reset();
    loginError.classList.add('hidden');
});

goToLoginBtn.addEventListener('click', (e) => {
    e.preventDefault();
    registerSection.classList.add('hidden');
    loginSection.classList.remove('hidden');
    registerForm.reset();
    regMsg.classList.add('hidden');
});

// Ẩn lỗi khi người dùng bắt đầu nhập lại
document.querySelectorAll('input').forEach(input => {
    input.addEventListener('input', () => {
        loginError.classList.add('hidden');
        regMsg.classList.add('hidden');
        regMsg.classList.remove('success-msg');
    });
});

// ==========================================
// 3. XỬ LÝ SUBMIT (ASYNC/AWAIT)
// ==========================================

// Xử lý nút Đăng Nhập
loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-login');
    const name = document.getElementById('login-name').value.trim();
    const phone = document.getElementById('login-phone').value.trim();

    try {
        btn.disabled = true;
        btn.textContent = "Đang xử lý...";

        // GỌI API ĐĂNG NHẬP
        const response = await loginAPI(name, phone);
        
        if (response.success) {
            localStorage.setItem('currentUser', JSON.stringify(response.data));
            window.location.href = 'Calender.html'; // Chuyển trang thành công
        }
    } catch (error) {
        loginError.textContent = error.message;
        loginError.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btn.textContent = "Đăng nhập";
    }
});

// Xử lý nút Đăng Ký
registerForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = document.getElementById('btn-register');
    const name = document.getElementById('reg-name').value.trim();
    const phone = document.getElementById('reg-phone').value.trim();

    try {
        btn.disabled = true;
        btn.textContent = "Đang xử lý...";

        // GỌI API ĐĂNG KÝ
        const response = await registerAPI(name, phone);
        
        if (response.success) {
            regMsg.textContent = "Đăng ký thành công! Đang chuyển trang...";
            regMsg.className = "error-msg success-msg"; // Xanh lá cây
            
            // Đăng ký xong tự động đăng nhập luôn
            localStorage.setItem('currentUser', JSON.stringify(response.data));
            setTimeout(() => {
                window.location.href = 'Calender.html';
            }, 1000);
        }
    } catch (error) {
        regMsg.textContent = error.message;
        regMsg.className = "error-msg"; // Đỏ
        regMsg.classList.remove('hidden');
    } finally {
        btn.disabled = false;
        btn.textContent = "Đăng ký";
    }
});