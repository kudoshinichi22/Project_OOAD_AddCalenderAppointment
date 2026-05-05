

const API_BASE_URL = 'https://localhost:7089/api';

const userString = localStorage.getItem('currentUser');
if (!userString) {
    window.location.href = 'CalenderLogin.html';
}

// Lấy thông tin user hiện tại ra để sử dụng
const currentUser = JSON.parse(userString);
const displayUsername = document.getElementById('display-username');
if (displayUsername) {
    displayUsername.textContent = `Xin chào, ${currentUser.name}`;
}

// Xử lý nút Đăng xuất
const logoutBtn = document.getElementById('logout-btn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
        const wantsToLogout = await showConfirm("Bạn có chắc chắn muốn đăng xuất không?", "Đăng xuất");

        if (wantsToLogout) {
            localStorage.removeItem('currentUser');
            window.location.href = 'CalenderLogin.html';
        }
    });
}

// Dữ liệu trống ban đầu, sẽ được gọi từ API
let appointments = [];

let currentDateView = new Date();

// ==========================================
// HÀM LẤY DỮ LIỆU TỪ BACKEND
// ==========================================
async function fetchAppointments() {
    try {
        const response = await fetch(`${API_BASE_URL}/appointment/user/${currentUser.id}`);
        if (response.ok) {
            appointments = await response.json();
            renderWeekView(); // Render lại lịch sau khi có data
        }
    } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
        showAlert("Không thể kết nối đến máy chủ!", "warning");
    }
}

// Gọi hàm ngay khi vừa vào trang
fetchAppointments();

// ==========================================
// CÁC BIẾN DOM
// ==========================================
const weekHeader = document.getElementById('week-header');
const weekGrid = document.getElementById('week-grid');
const dateRangeLabel = document.getElementById('current-date-range');
const datePicker = document.getElementById('hidden-date-picker');

const modal = document.getElementById('appointment-modal');
const addBtn = document.getElementById('add-btn');
const closeBtn = document.getElementById('close-modal');
const form = document.getElementById('appointment-form');
const deleteBtn = document.getElementById('delete-btn');
const modalTitle = document.getElementById('modal-title');

const idInput = document.getElementById('event-id');
const nameInput = document.getElementById('event-name');
const locationInput = document.getElementById('event-location');
const startInput = document.getElementById('event-start');
const endInput = document.getElementById('event-end');
const reminderInput = document.getElementById('event-reminder');
const typeInput = document.getElementById('event-type');

const customConfirm = document.getElementById('custom-confirm');
const customConfirmMessage = document.getElementById('custom-confirm-message');
const okConfirmBtn = document.getElementById('ok-confirm-btn');
const cancelConfirmBtn = document.getElementById('cancel-confirm-btn');

// ==========================================
// UI LOGIC (TOAST, CONFIRM, RENDER VIEW)
// ==========================================
function showAlert(message, type = 'warning') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    toast.className = `toast ${isSuccess ? 'toast-success' : ''}`;

    toast.innerHTML = `
        <div class="toast-title">${isSuccess ? 'Thành công' : 'Cảnh báo'}</div>
        <div class="toast-message">${message}</div>
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'fadeOutRight 0.4s cubic-bezier(0.25, 0.8, 0.25, 1) forwards';
        setTimeout(() => {
            toast.remove();
        }, 400);
    }, 5000);
}

function showConfirm(message, btnText = 'Tiếp tục') {
    return new Promise((resolve) => {
        customConfirmMessage.textContent = message;
        okConfirmBtn.textContent = btnText;
        customConfirm.classList.remove('hidden');

        const handleOk = () => { cleanup(); resolve(true); };
        const handleCancel = () => { cleanup(); resolve(false); };

        const cleanup = () => {
            okConfirmBtn.removeEventListener('click', handleOk);
            cancelConfirmBtn.removeEventListener('click', handleCancel);
            customConfirm.classList.add('hidden');
        };

        okConfirmBtn.addEventListener('click', handleOk);
        cancelConfirmBtn.addEventListener('click', handleCancel);
    });
}

[nameInput, locationInput, startInput, endInput].forEach(input => {
    if (input) {
        input.addEventListener('mouseenter', () => input.classList.remove('input-error'));
        input.addEventListener('focus', () => input.classList.remove('input-error'));
        input.addEventListener('input', () => input.classList.remove('input-error'));
    }
});

const btnPrev = document.getElementById('btn-prev');
const btnNext = document.getElementById('btn-next');
const btnToday = document.getElementById('btn-today');

if (btnPrev) btnPrev.addEventListener('click', () => {
    currentDateView.setDate(currentDateView.getDate() - 7);
    renderWeekView();
});

if (btnNext) btnNext.addEventListener('click', () => {
    currentDateView.setDate(currentDateView.getDate() + 7);
    renderWeekView();
});

if (btnToday) btnToday.addEventListener('click', () => {
    currentDateView = new Date();
    renderWeekView();
});

if (datePicker) datePicker.addEventListener('change', (e) => {
    if (e.target.value) {
        currentDateView = new Date(e.target.value);
        renderWeekView();
    }
});

function getStartOfWeek(date) {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
}

function updateDateRangeLabel(startOfWeek, endOfWeek) {
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const startMonth = monthNames[startOfWeek.getMonth()];
    const endMonth = monthNames[endOfWeek.getMonth()];
    const year = endOfWeek.getFullYear();

    if (dateRangeLabel) {
        if (startMonth === endMonth) {
            dateRangeLabel.textContent = `${startMonth} ${year}`;
        } else {
            dateRangeLabel.textContent = `${startMonth} – ${endMonth} ${year}`;
        }
    }
}

function renderWeekView() {
    if (!weekHeader || !weekGrid) return;

    const startOfWeek = getStartOfWeek(currentDateView);
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(endOfWeek.getDate() + 6);

    updateDateRangeLabel(startOfWeek, endOfWeek);

    const today = new Date();
    const dayNames = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];

    let headerHTML = `<div class="time-zone-label" style="font-size: 10px; padding: 10px; color: var(--text-muted)">GMT+07</div>`;

    for (let i = 0; i < 7; i++) {
        const currentDay = new Date(startOfWeek);
        currentDay.setDate(currentDay.getDate() + i);

        const isToday = currentDay.getDate() === today.getDate() &&
            currentDay.getMonth() === today.getMonth() &&
            currentDay.getFullYear() === today.getFullYear();

        headerHTML += `
            <div class="day-header ${isToday ? 'today' : ''}">
                <div class="day-name">${dayNames[i]}</div>
                <div class="day-number">${currentDay.getDate()}</div>
            </div>
        `;
    }
    weekHeader.innerHTML = headerHTML;

    let gridHTML = `<div class="time-column">`;
    for (let hour = 0; hour <= 23; hour++) {
        const ampm = hour >= 12 ? 'PM' : 'AM';
        let displayHour = hour > 12 ? hour - 12 : hour;
        if (hour === 0) displayHour = 12; // 0h là 12 AM

        const labelText = hour === 0 ? '' : `${displayHour} ${ampm}`;
        gridHTML += `<div class="time-slot-label">${labelText}</div>`;
    }
    gridHTML += `</div>`;

    for (let i = 0; i < 7; i++) {
        const currentColDate = new Date(startOfWeek);
        currentColDate.setDate(currentColDate.getDate() + i);

        const tzOffset = (currentColDate.getTimezoneOffset() * 60000);
        const localISOTime = (new Date(currentColDate.getTime() - tzOffset)).toISOString().slice(0, 10);

        gridHTML += `<div class="day-column" id="col-${localISOTime}"></div>`;
    }
    weekGrid.innerHTML = gridHTML;

    appointments.forEach(app => {
        const appStart = new Date(app.start);
        const appEnd = new Date(app.end);

        const tzOffset = (appStart.getTimezoneOffset() * 60000);
        const dateString = (new Date(appStart.getTime() - tzOffset)).toISOString().slice(0, 10);

        const col = document.getElementById(`col-${dateString}`);

        if (col) {
            const topPx = (appStart.getHours() * 60) + appStart.getMinutes();
            const heightPx = (appEnd - appStart) / (1000 * 60);

            const participantHTML = app.isGroupMeeting && app.participants && app.participants.length > 0
                ? `<div style="font-size: 10px; margin-top: 2px;">👥 ${app.participants.join(', ')}</div>`
                : '';

            const eventDiv = document.createElement('div');
            eventDiv.className = `event-card-grid ${app.isGroupMeeting ? 'group-meeting' : 'personal-meeting'}`;
            eventDiv.style.top = `${topPx}px`;
            eventDiv.style.height = `${heightPx}px`;

            eventDiv.innerHTML = `
                <div style="font-weight: bold; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;">
                    ${app.isGroupMeeting ? '👥' : '👤'} ${app.name}
                </div>
                <div style="font-size: 10px;">${appStart.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</div>
                ${participantHTML}
            `;

            eventDiv.addEventListener('click', () => openModal(app));
            col.appendChild(eventDiv);
        }
    });
}

function openModal(app = null) {
    modal.classList.remove('hidden');
    [nameInput, locationInput, startInput, endInput].forEach(input => input.classList.remove('input-error'));

    if (app) {
        modalTitle.textContent = "Chỉnh sửa Lịch Hẹn";
        idInput.value = app.id;
        nameInput.value = app.name;
        locationInput.value = app.location;
        startInput.value = app.start;
        endInput.value = app.end;
        if (reminderInput) reminderInput.value = app.reminder || 'none';
        if (typeInput) typeInput.value = app.isGroupMeeting ? "true" : "false";
        deleteBtn.classList.remove('hidden');
    } else {
        modalTitle.textContent = "Thêm Lịch Hẹn Mới";
        form.reset();
        idInput.value = "";
        if (typeInput) typeInput.value = "false";
        deleteBtn.classList.add('hidden');
    }
}

function closeModal() {
    modal.classList.add('hidden');
}

// ==========================================
// XỬ LÝ LƯU (POST/PUT) VÀ CHECK TRÙNG LỊCH
// ==========================================
form.addEventListener('submit', async function (e) {
    e.preventDefault();

    [nameInput, locationInput, startInput, endInput].forEach(input => input.classList.remove('input-error'));

    if (!nameInput.value.trim()) {
        nameInput.classList.add('input-error');
        showAlert("Bạn chưa nhập tên lịch!");
        return;
    }

    if (!locationInput.value.trim()) {
        locationInput.classList.add('input-error');
        showAlert("Bạn chưa nhập địa điểm!");
        return;
    }

    if (!startInput.value) {
        startInput.classList.add('input-error');
        showAlert("Bạn chưa nhập thời gian bắt đầu!");
        return;
    }

    if (!endInput.value) {
        endInput.classList.add('input-error');
        showAlert("Bạn chưa nhập thời gian kết thúc!");
        return;
    }

    const id = idInput.value;
    const name = nameInput.value.trim();
    const location = locationInput.value.trim();
    const start = startInput.value;
    const end = endInput.value;
    const isGroupMeeting = typeInput ? typeInput.value === "true" : false;

    const startDate = new Date(start);
    const endDate = new Date(end);

    if (endDate <= startDate) {
        showAlert("Thời gian kết thúc phải lớn hơn thời gian bắt đầu!");
        startInput.classList.add('input-error');
        endInput.classList.add('input-error');
        return;
    }

    const duration = endDate - startDate;
    const existingAppointments = appointments.filter(a => a.id !== id);
    let conflictingIds = [];

    // Kiểm tra trùng lịch
    for (let a of existingAppointments) {
        const aStart = new Date(a.start);
        const aEnd = new Date(a.end);

        if (a.name === name && (aEnd - aStart) === duration && a.isGroupMeeting) {
            const wantsToJoin = await showConfirm(`Lịch này trùng với cuộc họp nhóm đang có. Bạn có muốn tham gia cùng không?`, 'Tham gia');

            if (wantsToJoin) {
                // Logic tham gia nhóm (Tạm thời FE tự xử lý, nếu muốn lưu DB cần API thêm User vào Take)
                showAlert("Đã thêm bạn vào danh sách tham gia họp nhóm!", 'success');
                closeModal();
                return;
            }
        }

        if (startDate < aEnd && endDate > aStart) {
            conflictingIds.push(a.id);
        }
    }

    // Nếu có lịch bị trùng
    if (conflictingIds.length > 0) {
        const wantsToOverwrite = await showConfirm("Cảnh báo: Bạn đã có lịch hẹn trong khung giờ này! Bạn có muốn thay thế (xóa lịch cũ) bằng lịch mới này không?", 'Thay thế');

        if (!wantsToOverwrite) {
            return; // Hủy lưu
        } else {
            // XÓA các lịch cũ trên Database trước khi tạo mới
            for (let conflictId of conflictingIds) {
                await fetch(`${API_BASE_URL}/appointment/${conflictId}`, {
                    method: 'DELETE'
                });
            }
        }
    }
    const finalReminder = (reminderInput && reminderInput.value !== '') ? reminderInput.value : 'none';
    // Đóng gói dữ liệu gửi xuống API
    const dto = {
        name: name,
        location: location,
        start: start,
        end: end,
        isGroupMeeting: isGroupMeeting,
        userId: currentUser.id,
        reminderValue: finalReminder
    };

    try {
        if (id) {
            // GỌI API SỬA (PUT)
            const response = await fetch(`${API_BASE_URL}/appointment/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dto)
            });
            if (response.ok) {
                showAlert("Cập nhật thành công!", "success");
            }
        } else {
            // GỌI API THÊM MỚI (POST)
            const response = await fetch(`${API_BASE_URL}/appointment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dto)
            });
            if (response.ok) {
                showAlert("Thêm lịch hẹn thành công!", "success");
            }
        }

        closeModal();
        await fetchAppointments(); // Lấy lại dữ liệu mới nhất từ DB

    } catch (error) {
        console.error(error);
        showAlert("Lỗi kết nối máy chủ!", "warning");
    }
});

// ==========================================
// XỬ LÝ XÓA (DELETE)
// ==========================================
deleteBtn.addEventListener('click', async () => {
    const id = document.getElementById('event-id').value;

    const wantsToDelete = await showConfirm("Bạn có chắc chắn muốn xóa lịch hẹn này không?", 'Xóa');

    if (wantsToDelete) {
        try {
            // GỌI API XÓA (DELETE)
            const response = await fetch(`${API_BASE_URL}/appointment/${id}`, {
                method: 'DELETE'
            });

            if (response.ok) {
                showAlert("Đã xóa lịch hẹn thành công!", "success");
                closeModal();
                await fetchAppointments(); // Lấy lại dữ liệu mới nhất từ DB
            } else {
                showAlert("Xóa thất bại!", "warning");
            }
        } catch (error) {
            console.error(error);
            showAlert("Lỗi khi xóa lịch hẹn!", "warning");
        }
    }
});

addBtn.addEventListener('click', () => openModal());
closeBtn.addEventListener('click', closeModal);
window.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
});

renderWeekView();