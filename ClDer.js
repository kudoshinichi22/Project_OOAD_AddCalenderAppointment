const API_BASE_URL = 'https://localhost:7089/api';

const userString = localStorage.getItem('currentUser');
if (!userString) {
    window.location.href = 'CalenderLogin.html';
}

const currentUser = JSON.parse(userString);
const displayUsername = document.getElementById('display-username');
if (displayUsername) {
    displayUsername.textContent = `Xin chào, ${currentUser.name}`;
}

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
            renderWeekView();
        }
    } catch (error) {
        console.error("Lỗi khi tải dữ liệu:", error);
        showAlert("Không thể kết nối đến máy chủ!", "warning");
    }
}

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
function showAlert(message, type = 'warning', duration = 5000, audioObj = null) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const isSuccess = type === 'success';
    toast.className = `toast ${isSuccess ? 'toast-success' : ''}`;

    // Thêm nút X vào HTML của thông báo
    toast.innerHTML = `
        <button class="toast-close-btn" title="Tắt thông báo">&times;</button>
        <div class="toast-title">${isSuccess ? 'Thành công' : 'Cảnh báo'}</div>
        <div class="toast-message">${message}</div>
    `;

    container.appendChild(toast);

    // Hàm xử lý khi tắt thông báo
    const dismissToast = () => {
        toast.style.animation = 'fadeOutRight 0.4s cubic-bezier(0.25, 0.8, 0.25, 1) forwards';

        // Tắt âm thanh nếu có truyền vào
        if (audioObj) {
            audioObj.pause();
            audioObj.currentTime = 0;
        }

        setTimeout(() => {
            toast.remove();
        }, 400);
    };

    // Bắt sự kiện click vào nút X
    toast.querySelector('.toast-close-btn').addEventListener('click', dismissToast);

    // Tự động tắt sau khoảng thời gian duration (Nếu duration = 0 thì sẽ không tự tắt)
    if (duration > 0) {
        setTimeout(dismissToast, duration);
    }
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
        if (hour === 0) displayHour = 12;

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
        if (reminderInput) reminderInput.value = app.reminderValue || '';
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
                showAlert("Đã thêm bạn vào danh sách tham gia họp nhóm!", 'success');
                closeModal();
                return;
            }
        }

        if (startDate < aEnd && endDate > aStart) {
            conflictingIds.push(a.id);
        }
    }

    if (conflictingIds.length > 0) {
        const wantsToOverwrite = await showConfirm("Cảnh báo: Bạn đã có lịch hẹn trong khung giờ này! Bạn có muốn thay thế (xóa lịch cũ) bằng lịch mới này không?", 'Thay thế');

        if (!wantsToOverwrite) {
            return;
        } else {
            for (let conflictId of conflictingIds) {
                await fetch(`${API_BASE_URL}/appointment/${conflictId}`, { method: 'DELETE' });
            }
        }
    }

    const finalReminder = (reminderInput && reminderInput.value !== '') ? reminderInput.value : 'none';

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
            const response = await fetch(`${API_BASE_URL}/appointment/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dto)
            });
            if (response.ok) showAlert("Cập nhật thành công!", "success");
        } else {
            const response = await fetch(`${API_BASE_URL}/appointment`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(dto)
            });
            if (response.ok) showAlert("Thêm lịch hẹn thành công!", "success");
        }

        closeModal();
        await fetchAppointments();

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
            const response = await fetch(`${API_BASE_URL}/appointment/${id}`, { method: 'DELETE' });

            if (response.ok) {
                showAlert("Đã xóa lịch hẹn thành công!", "success");
                closeModal();
                await fetchAppointments();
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

// ==========================================
// CHỨC NĂNG REMINDER (NHẮC NHỞ & ÂM THANH CỐ ĐỊNH)
// ==========================================
const notifiedAppointments = new Set();

function checkReminders() {
    if (!appointments || appointments.length === 0) return;

    const now = new Date();

    appointments.forEach(app => {
        if (!app.reminderValue || app.reminderValue === 'none' || app.reminderValue === '0') return;
        if (notifiedAppointments.has(app.id)) return;

        const startTime = new Date(app.start);
        const reminderMinutes = parseInt(app.reminderValue, 10);
        const notifyTime = new Date(startTime.getTime() - (reminderMinutes * 60000));
        const timeDiff = now.getTime() - notifyTime.getTime();

        // Dung sai 2 phút để bắt thông báo
        if (timeDiff >= 0 && timeDiff < 120000 && now < startTime) {
            showReminderAlert(app, reminderMinutes);
            notifiedAppointments.add(app.id);
        }
    });
}

function playReminderSound() {
    const audioUrl = 'https://actions.google.com/sounds/v1/alarms/digital_watch_alarm_long.ogg';
    const audio = new Audio(audioUrl);

    // Bật chế độ lặp lại (Loop) để chuông kêu liên tục cho đến khi người dùng tắt
    audio.loop = true;

    // Đã thêm: Ép âm lượng lên mức tối đa (100%)
    audio.volume = 1.0;

    audio.play().catch(e => console.log('Không thể phát âm thanh tự động:', e));

    // Trả về object âm thanh để hàm khác có thể điều khiển (tắt nó đi)
    return audio;
}

function showReminderAlert(app, reminderMinutes) {
    const timeString = new Date(app.start).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
    const message = `<strong>[NHẮC NHỞ]</strong> Sự kiện: <strong>${app.name}</strong> lúc ${timeString} (còn ${reminderMinutes} phút).<br>📍 Địa điểm: ${app.location || 'Không xác định'}`;

    // Lấy object âm thanh đang phát
    const currentAudio = playReminderSound();

    // Gọi thông báo: Truyền duration = 0 (hiện mãi mãi) và truyền object âm thanh vào để tắt
    showAlert(message, 'warning', 0, currentAudio);
}

setInterval(checkReminders, 10000);
setTimeout(checkReminders, 2000);

renderWeekView();