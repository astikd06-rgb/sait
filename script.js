// ========== ИНИЦИАЛИЗАЦИЯ ==========
function initDB() {
    let users = localStorage.getItem('users') ? JSON.parse(localStorage.getItem('users')) : [];
    
    const adminUser = { 
        login: 'admin', 
        password: '1234', 
        fio: 'Администратор Системы', 
        phone: '88005553535', 
        email: 'admin@funeral.ru',
        isAdmin: true
    };
    
    const adminIndex = users.findIndex(u => u.login === 'admin');
    if (adminIndex === -1) {
        users.push(adminUser);
    } else {
        users[adminIndex] = adminUser;
    }
    
    localStorage.setItem('users', JSON.stringify(users));
    
    if (!localStorage.getItem('requests')) {
        localStorage.setItem('requests', JSON.stringify([]));
    }
}

let currentUser = null;

function getUsers() { return JSON.parse(localStorage.getItem('users')); }
function saveUsers(users) { localStorage.setItem('users', JSON.stringify(users)); }
function getRequests() { return JSON.parse(localStorage.getItem('requests')); }
function saveRequests(requests) { localStorage.setItem('requests', JSON.stringify(requests)); }

function showMessage(msg, type) {
    const content = document.getElementById('contentArea');
    if (!content) {
        alert(msg);
        return;
    }
    const existingMsg = content.querySelector('.message');
    if (existingMsg) existingMsg.remove();
    
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${type}`;
    msgDiv.style.padding = '12px';
    msgDiv.style.borderRadius = '10px';
    msgDiv.style.margin = '1rem 0';
    msgDiv.style.background = type === 'error' ? '#fdeaea' : '#e8f5e9';
    msgDiv.style.color = type === 'error' ? '#a33' : '#2c6e2f';
    msgDiv.style.border = `1px solid ${type === 'error' ? '#f5c6cb' : '#c8e6c9'}`;
    msgDiv.innerText = msg;
    content.insertBefore(msgDiv, content.firstChild);
    setTimeout(() => msgDiv.remove(), 3000);
}

function getUserName(login) {
    const users = getUsers();
    const user = users.find(u => u.login === login);
    return user ? user.fio : login;
}

function updateRequestStatus(requestId, newStatus) {
    const requests = getRequests();
    const requestIndex = requests.findIndex(r => r.id === parseInt(requestId));
    if (requestIndex !== -1) {
        requests[requestIndex].status = newStatus;
        saveRequests(requests);
        showMessage(`Заявка ${newStatus === 'accepted' ? 'принята' : 'отклонена'}`, 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    }
}

function deleteRequest(requestId) {
    if (confirm('Удалить эту заявку?')) {
        const requests = getRequests();
        saveRequests(requests.filter(r => r.id !== parseInt(requestId)));
        showMessage('Заявка удалена', 'success');
        setTimeout(() => {
            window.location.href = 'dashboard.html';
        }, 1000);
    }
}

function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

function checkAuthAndRedirect() {
    const userData = sessionStorage.getItem('currentUser');
    if (!userData) {
        window.location.href = 'login.html';
        return false;
    }
    currentUser = JSON.parse(userData);
    return true;
}

// ========== РЕГИСТРАЦИЯ ==========
if (document.getElementById('registerForm')) {
    document.getElementById('registerForm').onsubmit = (e) => {
        e.preventDefault();
        const login = document.getElementById('regLogin').value.trim();
        const password = document.getElementById('regPass').value;
        const fio = document.getElementById('regFio').value.trim();
        const phone = document.getElementById('regPhone').value.trim();
        const email = document.getElementById('regEmail').value.trim();
        
        if (!login || !password || !fio || !phone || !email) {
            alert('Ошибка: Все поля обязательны для заполнения');
            return;
        }
        
        if (login === 'admin') {
            alert('Ошибка: Логин "admin" зарезервирован');
            return;
        }
        
        const users = getUsers();
        if (users.find(u => u.login === login)) {
            alert('Ошибка: Пользователь с таким логином уже существует');
            return;
        }
        
        users.push({ login, password, fio, phone, email, isAdmin: false });
        saveUsers(users);
        alert('Регистрация успешна! Теперь войдите в систему.');
        window.location.href = 'login.html';
    };
}

// ========== АВТОРИЗАЦИЯ ==========
if (document.getElementById('loginForm')) {
    document.getElementById('loginForm').onsubmit = (e) => {
        e.preventDefault();
        const login = document.getElementById('loginLogin').value.trim();
        const password = document.getElementById('loginPassword').value;
        
        const users = getUsers();
        const user = users.find(u => u.login === login && u.password === password);
        
        if (user) {
            sessionStorage.setItem('currentUser', JSON.stringify(user));
            alert(`Добро пожаловать, ${user.fio}`);
            window.location.href = 'dashboard.html';
        } else {
            alert('Ошибка: Неверный логин или пароль');
        }
    };
}

// ========== DASHBOARD ==========
if (window.location.pathname.includes('dashboard.html')) {
    if (!checkAuthAndRedirect()) {
        // редирект
    } else {
        renderDashboardContent();
    }
}

function renderDashboardContent() {
    const contentDiv = document.getElementById('contentArea');
    if (!contentDiv) return;
    
    let requests = [];
    let isAdmin = currentUser.isAdmin === true;
    
    if (isAdmin) {
        requests = getRequests();
    } else {
        requests = getRequests().filter(r => r.userLogin === currentUser.login);
    }
    
    requests.sort((a, b) => b.id - a.id);
    
    let tableHtml = '';
    if (requests.length === 0) {
        tableHtml = '<div style="text-align:center; padding:2rem; background:#f8f9fa; border-radius:12px;">Заявок пока нет</div>';
    } else {
        tableHtml = `
            <table class="requests-table">
                <thead>
                    <tr>
                        ${isAdmin ? '<th>Клиент</th>' : ''}
                        <th>Адрес</th>
                        <th>Телефон</th>
                        <th>Дата и время</th>
                        <th>Услуга</th>
                        <th>Оплата</th>
                        <th>Статус</th>
                        ${isAdmin ? '<th>Действия</th>' : ''}
                    </tr>
                </thead>
                <tbody>
                    ${requests.map(req => {
                        let statusClass = '';
                        let statusText = '';
                        if (req.status === 'accepted') {
                            statusClass = 'status-accepted';
                            statusText = 'Принята';
                        } else if (req.status === 'rejected') {
                            statusClass = 'status-rejected';
                            statusText = 'Отклонена';
                        } else {
                            statusClass = 'status-pending';
                            statusText = 'Ожидает';
                        }
                        
                        let actionsHtml = '';
                        if (isAdmin && (!req.status || req.status === 'pending')) {
                            actionsHtml = `
                                <button class="action-btn" onclick="updateRequestStatus(${req.id}, 'accepted')" style="background:#5a9e6e; color:white;">Принять</button>
                                <button class="action-btn" onclick="updateRequestStatus(${req.id}, 'rejected')" style="background:#c0392b; color:white;">Отклонить</button>
                            `;
                        } else if (isAdmin) {
                            actionsHtml = `<button class="action-btn" onclick="deleteRequest(${req.id})" style="background:#8e9eae; color:white;">Удалить</button>`;
                        }
                        
                        return `
                            <tr>
                                ${isAdmin ? `<td><strong>${escapeHtml(getUserName(req.userLogin))}</strong><br><small style="color:#7f8c8d;">${escapeHtml(req.userLogin)}</small></td>` : ''}
                                <td>${escapeHtml(req.address)}</td>
                                <td>${escapeHtml(req.contactPhone)}</td>
                                <td>${escapeHtml(req.dateTime)}</td>
                                <td>${escapeHtml(req.serviceType)}</td>
                                <td>${escapeHtml(req.paymentType)}</td>
                                <td class="${statusClass}">${statusText}</td>
                                ${isAdmin ? `<td>${actionsHtml}</td>` : ''}
                            </tr>
                        `;
                    }).join('')}
                </tbody>
            </table>
        `;
    }
    
    let adminStats = '';
    if (isAdmin) {
        const allUsers = getUsers().filter(u => u.login !== 'admin');
        const pendingCount = getRequests().filter(r => !r.status || r.status === 'pending').length;
        const acceptedCount = getRequests().filter(r => r.status === 'accepted').length;
        const rejectedCount = getRequests().filter(r => r.status === 'rejected').length;
        
        adminStats = `
            <div class="stats-panel">
                <div>Клиентов: ${allUsers.length}</div>
                <div>Всего заявок: ${requests.length}</div>
                <div>Ожидают: ${pendingCount}</div>
                <div>Приняты: ${acceptedCount}</div>
                <div>Отклонены: ${rejectedCount}</div>
            </div>
        `;
    }
    
    let newRequestButton = '';
    if (!isAdmin) {
        newRequestButton = `<a href="new-request.html" class="btn-primary" style="display:inline-block; margin-top:20px;">Создать новую заявку</a>`;
    }
    
    contentDiv.innerHTML = `
        <h1>${isAdmin ? 'Панель администратора' : 'Личный кабинет'}</h1>
        <div style="background:#f0f2f5; padding:12px 20px; border-radius:12px; margin-bottom:20px;">
            <strong>Вы авторизованы как:</strong> ${escapeHtml(currentUser.fio)} (${escapeHtml(currentUser.login)})
        </div>
        ${adminStats}
        <h2>${isAdmin ? 'Все заявки клиентов' : 'История ваших заявок'}</h2>
        ${tableHtml}
        <div style="display:flex; gap:10px; margin-top:20px; flex-wrap:wrap;">
            ${newRequestButton}
            <a href="logout.html"><button class="btn-danger" style="background:#c0392b; padding:10px 20px; border-radius:40px; border:none; color:white; cursor:pointer;">Выйти</button></a>
        </div>
    `;
}

// ========== НОВАЯ ЗАЯВКА ==========
if (window.location.pathname.includes('new-request.html')) {
    if (!checkAuthAndRedirect()) {
        // редирект
    } else {
        if (currentUser.isAdmin) {
            alert('Администратор не может создавать заявки');
            window.location.href = 'dashboard.html';
        } else {
            renderNewRequestForm();
        }
    }
}

function renderNewRequestForm() {
    const contentDiv = document.getElementById('contentArea');
    if (!contentDiv) return;
    
    contentDiv.innerHTML = `
        <h1>Новая заявка на услугу</h1>
        <p class="form-description">Все поля обязательны для заполнения</p>
        
        <form id="newRequestForm">
            <div class="form-group">
                <label>Ваш адрес</label>
                <input type="text" id="reqAddress" required placeholder="г. Москва, ул. Примерная, д.1">
            </div>
            <div class="form-group">
                <label>Контактный телефон</label>
                <input type="tel" id="reqPhone" value="${escapeHtml(currentUser.phone)}" required>
            </div>
            <div class="form-group">
                <label>Желаемая дата и время</label>
                <input type="datetime-local" id="reqDateTime" required>
            </div>
            <div class="form-group">
                <label>Вид услуги</label>
                <select id="reqService" required>
                    <option value="">Выберите услугу</option>
                    <option value="Организация похорон">Организация похорон под ключ</option>
                    <option value="Кремация">Кремация</option>
                    <option value="Ритуальный транспорт">Ритуальный транспорт</option>
                    <option value="Венки и цветы">Венки и цветы</option>
                    <option value="Изготовление памятника">Изготовление памятника</option>
                    <option value="Оформление документов">Оформление документов</option>
                </select>
            </div>
            <div class="form-group">
                <label>Тип оплаты</label>
                <select id="reqPayment" required>
                    <option value="">Выберите оплату</option>
                    <option value="Наличные">Наличные</option>
                    <option value="Банковская карта">Банковская карта</option>
                </select>
            </div>
            <button type="submit" class="btn-primary">Создать заявку</button>
            <a href="dashboard.html"><button type="button" class="btn-danger" style="background:#c0392b; margin-left:10px;">Отмена</button></a>
        </form>
    `;
    
    document.getElementById('newRequestForm').onsubmit = (e) => {
        e.preventDefault();
        
        const address = document.getElementById('reqAddress').value.trim();
        const phone = document.getElementById('reqPhone').value.trim();
        const dateTime = document.getElementById('reqDateTime').value;
        const serviceType = document.getElementById('reqService').value;
        const paymentType = document.getElementById('reqPayment').value;
        
        if (!address || !phone || !dateTime || !serviceType || !paymentType) {
            alert('Ошибка: Все поля обязательны для заполнения');
            return;
        }
        
        const newRequest = {
            id: Date.now(),
            userLogin: currentUser.login,
            address: address,
            contactPhone: phone,
            dateTime: dateTime,
            serviceType: serviceType,
            paymentType: paymentType,
            createdAt: new Date().toLocaleString(),
            status: 'pending'
        };
        
        const requests = getRequests();
        requests.push(newRequest);
        saveRequests(requests);
        
        alert('Заявка успешно создана');
        window.location.href = 'dashboard.html';
    };
}

// ========== ВЫХОД ==========
if (window.location.pathname.includes('logout.html')) {
    sessionStorage.removeItem('currentUser');
    setTimeout(() => {
        window.location.href = 'index.html';
    }, 2000);
}

// ========== ЗАПУСК ==========
initDB();

window.updateRequestStatus = updateRequestStatus;
window.deleteRequest = deleteRequest;