let currentUser = null;
let currentClientId = 1;
let tasksData = [];
let companiesData = [];
let usersData = [];

function hasAccess(action) {
    if (!currentUser) return false;
    const role = currentUser.role;
    const permissions = {
        'admin': { create_task: true, edit_task: true, delete_task: true, complete_task: true, create_deal: true, edit_deal: true, delete_deal: true, create_client: true, edit_client: true, delete_client: true, view_reports: true, edit_profile: true },
        'manager': { create_task: true, edit_task: true, delete_task: false, complete_task: true, create_deal: true, edit_deal: true, delete_deal: false, create_client: true, edit_client: true, delete_client: false, view_reports: true, edit_profile: true },
        'employee': { create_task: true, edit_task: false, delete_task: false, complete_task: true, create_deal: false, edit_deal: false, delete_deal: false, create_client: false, edit_client: false, delete_client: false, view_reports: false, edit_profile: true }
    };
    return permissions[role]?.[action] || false;
}

function showNotification(title, message, type = 'info', duration = 3000) {
    let container = document.querySelector('.notification-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'notification-container';
        document.body.appendChild(container);
    }
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <div class="notification-icon">${type === 'success' ? '✓' : (type === 'error' ? '✗' : 'ℹ')}</div>
        <div class="notification-content"><div class="notification-title">${title}</div><div class="notification-message">${message}</div></div>
        <button class="notification-close">×</button><div class="notification-progress"></div>
    `;
    container.appendChild(notification);
    setTimeout(() => notification.classList.add('show'), 10);
    const closeBtn = notification.querySelector('.notification-close');
    closeBtn.addEventListener('click', () => { notification.classList.remove('show'); setTimeout(() => notification.remove(), 300); });
    setTimeout(() => { notification.classList.remove('show'); setTimeout(() => notification.remove(), 300); }, duration);
}

function showConfirmDialog(title, message, onConfirm) {
    const modal = document.createElement('div');
    modal.className = 'modal';
    modal.style.display = 'flex';
    modal.innerHTML = `
        <div class="modal-content" style="max-width:400px;"><div class="modal-header"><h3>${title}</h3><button class="modal-close">×</button></div>
        <div class="modal-body"><p>${message}</p><div class="modal-buttons"><button class="btn-secondary" id="confirmCancelBtn">Отмена</button><button class="btn-primary" id="confirmOkBtn">Подтвердить</button></div></div></div>
    `;
    document.body.appendChild(modal);
    const closeBtn = modal.querySelector('.modal-close');
    const cancelBtn = document.getElementById('confirmCancelBtn');
    const okBtn = document.getElementById('confirmOkBtn');
    const closeModal = () => modal.remove();
    closeBtn.addEventListener('click', closeModal);
    cancelBtn.addEventListener('click', closeModal);
    okBtn.addEventListener('click', () => { onConfirm(); closeModal(); });
    modal.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
}

function checkAuth() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) { currentUser = JSON.parse(savedUser); return true; }
    return false;
}

function requireAuth() {
    if (!checkAuth()) { window.location.href = 'login.html'; return false; }
    return true;
}

function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    showNotification('Выход', 'Вы вышли из системы', 'info', 2000);
    setTimeout(() => { window.location.href = 'login.html'; }, 1500);
}

async function login(email, password) {
    if (!email || !password) { showNotification('Ошибка', 'Заполните все поля', 'error', 2000); return false; }
    try {
        const response = await fetch('http://localhost:3001/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }) });
        const data = await response.json();
        if (data.success) {
            currentUser = data.user;
            localStorage.setItem('currentUser', JSON.stringify(currentUser));
            showNotification('Успешный вход', `Добро пожаловать, ${currentUser.username}!`, 'success', 2000);
            setTimeout(() => { window.location.href = 'index.html'; }, 1000);
            return true;
        } else { showNotification('Ошибка входа', data.message, 'error', 3000); return false; }
    } catch (error) { showNotification('Ошибка', 'Сервер не отвечает', 'error', 5000); return false; }
}

async function register(name, email, password, confirmPassword, role) {
    if (!name || !email || !password) { showNotification('Ошибка', 'Заполните все поля', 'error', 2000); return false; }
    if (password !== confirmPassword) { showNotification('Ошибка', 'Пароли не совпадают', 'error', 2000); return false; }
    if (password.length < 4) { showNotification('Ошибка', 'Пароль минимум 4 символа', 'error', 2000); return false; }
    const emailRegex = /^[^\s@]+@([^\s@]+\.)+[^\s@]+$/;
    if (!emailRegex.test(email)) { showNotification('Ошибка', 'Введите корректный email', 'error', 2000); return false; }
    try {
        const response = await fetch('http://localhost:3001/api/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: name, email, password, role }) });
        const data = await response.json();
        if (data.success) {
            showNotification('Успех', 'Регистрация прошла успешно!', 'success', 3000);
            document.getElementById('regName').value = '';
            document.getElementById('regEmail').value = '';
            document.getElementById('regPassword').value = '';
            document.getElementById('regConfirmPassword').value = '';
            const loginTab = document.querySelector('[data-tab="login"]');
            const registerTab = document.querySelector('[data-tab="register"]');
            const loginForm = document.getElementById('loginForm');
            const registerForm = document.getElementById('registerForm');
            if (loginTab && registerTab && loginForm && registerForm) {
                loginTab.classList.add('active');
                registerTab.classList.remove('active');
                loginForm.classList.add('active');
                registerForm.classList.remove('active');
            }
            return true;
        } else { showNotification('Ошибка', data.message, 'error', 3000); return false; }
    } catch (error) { showNotification('Ошибка', 'Сервер не отвечает', 'error', 5000); return false; }
}

function updateUserUI() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) currentUser = JSON.parse(savedUser);
    if (!currentUser) return;
    document.getElementById('userName').textContent = currentUser.username;
    const roleText = currentUser.role === 'admin' ? 'Руководитель' : (currentUser.role === 'manager' ? 'Менеджер' : 'Сотрудник');
    document.getElementById('userRole').textContent = roleText;
    document.getElementById('userAvatar').textContent = currentUser.username.charAt(0).toUpperCase();
    const userInfo = document.getElementById('userInfo');
    if (userInfo) { userInfo.style.cursor = 'pointer'; userInfo.onclick = () => window.location.href = 'profile.html'; }
}

async function loadUsers() {
    try {
        const response = await fetch('http://localhost:3001/api/users');
        const users = await response.json();
        usersData = users;
        
        const assigneeFilter = document.getElementById('assigneeFilter');
        const taskAssignee = document.getElementById('taskAssignee');
        const managerFilter = document.getElementById('managerFilter');
        const clientManagerSelect = document.getElementById('clientManagerSelect');
        
        if (assigneeFilter) {
            assigneeFilter.innerHTML = '<option value="all">Все исполнители</option>';
            users.forEach(user => { const option = document.createElement('option'); option.value = user.username; option.textContent = user.username; assigneeFilter.appendChild(option); });
        }
        if (taskAssignee) {
            taskAssignee.innerHTML = '';
            users.forEach(user => { const option = document.createElement('option'); option.value = user.username; option.textContent = user.username; taskAssignee.appendChild(option); });
        }
        if (managerFilter) {
            managerFilter.innerHTML = '<option value="all">Все менеджеры</option>';
            users.forEach(user => { const option = document.createElement('option'); option.value = user.username; option.textContent = user.username; managerFilter.appendChild(option); });
        }
        if (clientManagerSelect) {
            clientManagerSelect.innerHTML = '';
            users.forEach(user => { const option = document.createElement('option'); option.value = user.username; option.textContent = user.username; clientManagerSelect.appendChild(option); });
        }
        return users;
    } catch (error) { console.error('Ошибка загрузки пользователей:', error); return []; }
}

async function loadCompanies() {
    try {
        const response = await fetch('http://localhost:3001/api/companies');
        const companies = await response.json();
        companiesData = companies;
        const taskClient = document.getElementById('taskClient');
        const dealClient = document.getElementById('dealClient');
        if (taskClient) {
            taskClient.innerHTML = '<option value="">Выберите клиента</option><option value="Без клиента">Без клиента</option>';
            companies.forEach(company => { if (company.name) { const option = document.createElement('option'); option.value = company.name; option.textContent = company.name; taskClient.appendChild(option); } });
        }
        if (dealClient) {
            dealClient.innerHTML = '<option value="">Выберите клиента</option>';
            companies.forEach(company => { if (company.name) { const option = document.createElement('option'); option.value = company.id; option.textContent = company.name; dealClient.appendChild(option); } });
        }
        return companies;
    } catch (error) { console.error('Ошибка загрузки компаний:', error); return []; }
}

// ========== ЗАДАЧИ ==========
async function loadTasksTable() {
    const tbody = document.getElementById('tasksTableBody');
    if (!tbody) return;
    try {
        const response = await fetch('http://localhost:3001/api/tasks');
        const tasks = await response.json();
        tasksData = tasks;
        tbody.innerHTML = '';
        for (const task of tasks) {
            const priorityClass = task.priority === 'high' ? 'priority-high' : (task.priority === 'medium' ? 'priority-medium' : 'priority-low');
            const priorityText = task.priority === 'high' ? 'Высокий' : (task.priority === 'medium' ? 'Средний' : 'Низкий');
            const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : '-';
            const isCompleted = task.status === 'completed';
            // ИСПРАВЛЕНО: используем customer_name вместо customer_company_name
            const customerName = task.customer_name || '-';
            const assigneeName = task.assignee_name || '-';
            
            const row = document.createElement('tr');
            row.style.opacity = isCompleted ? '0.6' : '1';
            row.innerHTML = `
                <td><strong>${task.title}</strong></td>
                <td>${customerName}</td>
                <td>${assigneeName}</td>
                <td>${dueDate}</td>
                <td><span class="task-priority ${priorityClass}">${priorityText}</span></td>
                <td><span class="status-badge ${isCompleted ? 'status-active' : 'status-working'}">${isCompleted ? 'Выполнена' : 'В работе'}</span></td>
                <td class="action-buttons">
                    ${hasAccess('complete_task') ? '<button class="btn-action complete" data-id="' + task.id + '" data-status="' + task.status + '">' + (isCompleted ? 'Вернуть' : 'Выполнить') + '</button>' : ''}
                    ${hasAccess('edit_task') ? '<button class="btn-action edit" data-id="' + task.id + '">Редактировать</button>' : ''}
                    ${hasAccess('delete_task') ? '<button class="btn-action delete" data-id="' + task.id + '">Удалить</button>' : ''}
                </td>
            `;
            tbody.appendChild(row);
        }
        
        document.querySelectorAll('.btn-action.complete').forEach(btn => {
            btn.addEventListener('click', () => toggleTaskStatus(parseInt(btn.dataset.id), btn.dataset.status));
        });
        document.querySelectorAll('.btn-action.edit').forEach(btn => {
            btn.addEventListener('click', () => editTask(parseInt(btn.dataset.id)));
        });
        document.querySelectorAll('.btn-action.delete').forEach(btn => {
            btn.addEventListener('click', () => deleteTask(parseInt(btn.dataset.id)));
        });
    } catch (error) { 
        console.error('Ошибка:', error); 
    }
}

async function toggleTaskStatus(taskId, currentStatus) {
    if (!hasAccess('complete_task')) { 
        showNotification('Ошибка', 'Нет прав на изменение статуса', 'error', 2000); 
        return; 
    }
    const newStatus = currentStatus === 'completed' ? 'pending' : 'completed';
    const message = newStatus === 'completed' ? 'Задача выполнена' : 'Задача возвращена в работу';
    try {
        const response = await fetch(`http://localhost:3001/api/tasks/${taskId}/status`, { 
            method: 'PUT', 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify({ status: newStatus }) 
        });
        if (response.ok) {
            showNotification('Успех', message, 'success', 2000);
            await loadTasksTable();
            await loadDashboardTasks();
        } else {
            showNotification('Ошибка', 'Не удалось изменить статус', 'error', 2000);
        }
    } catch (error) { 
        showNotification('Ошибка', 'Не удалось', 'error', 2000); 
    }
}

async function editTask(taskId) {
    if (!hasAccess('edit_task')) { 
        showNotification('Ошибка', 'Нет прав на редактирование', 'error', 2000); 
        return; 
    }
    
    const task = tasksData.find(t => t.id == taskId);
    if (!task) {
        showNotification('Ошибка', 'Задача не найдена', 'error', 2000);
        return;
    }
    
    // Заполняем поля
    document.getElementById('taskName').value = task.title || '';
    document.getElementById('taskDate').value = task.due_date || '';
    document.getElementById('taskPriority').value = task.priority || 'medium';
    document.getElementById('taskAssignee').value = task.assignee_name || '';
    
    // Устанавливаем клиента (по тексту опции)
    const clientSelect = document.getElementById('taskClient');
    if (task.customer_name && task.customer_name !== 'null') {
        let found = false;
        for(let i = 0; i < clientSelect.options.length; i++) {
            if(clientSelect.options[i].text === task.customer_name) {
                clientSelect.selectedIndex = i;
                found = true;
                break;
            }
        }
        if (!found) clientSelect.value = 'Без клиента';
    } else {
        clientSelect.value = 'Без клиента';
    }
    
    window.editingTaskId = taskId;
    
    // Меняем заголовок модалки
    const modalTitle = document.querySelector('#taskModal .modal-header h3');
    if (modalTitle) modalTitle.textContent = 'Редактирование задачи';
    
    openTaskModal();
}

async function deleteTask(id) {
    if (!hasAccess('delete_task')) { 
        showNotification('Ошибка', 'Нет прав на удаление', 'error', 2000); 
        return; 
    }
    showConfirmDialog('Удаление', 'Удалить задачу?', async () => {
        try { 
            await fetch(`http://localhost:3001/api/tasks/${id}`, { method: 'DELETE' }); 
            showNotification('Успех', 'Задача удалена', 'success', 2000); 
            await loadTasksTable(); 
            await loadDashboardTasks(); 
        } catch (error) { 
            showNotification('Ошибка', 'Не удалось удалить', 'error', 2000); 
        }
    });
}

async function saveTask() {
    if (!hasAccess('create_task')) { 
        showNotification('Ошибка', 'Нет прав на создание задач', 'error', 2000); 
        return; 
    }
    
    const taskName = document.getElementById('taskName')?.value;
    if (!taskName) { 
        showNotification('Ошибка', 'Введите название задачи', 'error', 2000); 
        return; 
    }
    
    // Получаем название клиента из текста выбранной опции
    const clientSelect = document.getElementById('taskClient');
    const selectedOption = clientSelect.options[clientSelect.selectedIndex];
    let customer_name = null;
    
    if (selectedOption && selectedOption.value !== 'Без клиента' && selectedOption.value !== '') {
        customer_name = selectedOption.text;
    }
    
    const taskData = {
        title: taskName,
        description: '',
        customer_name: customer_name,
        assignee: document.getElementById('taskAssignee')?.value,
        priority: document.getElementById('taskPriority')?.value || 'medium',
        due_date: document.getElementById('taskDate')?.value
    };
    
    console.log('Отправка:', taskData);
    
    try {
        let url = 'http://localhost:3001/api/tasks';
        let method = 'POST';
        
        if (window.editingTaskId) {
            url = `http://localhost:3001/api/tasks/${window.editingTaskId}`;
            method = 'PUT';
            console.log('Режим: РЕДАКТИРОВАНИЕ ID=' + window.editingTaskId);
        } else {
            console.log('Режим: СОЗДАНИЕ');
        }
        
        const response = await fetch(url, { 
            method: method, 
            headers: { 'Content-Type': 'application/json' }, 
            body: JSON.stringify(taskData) 
        });
        
        const result = await response.json();
        console.log('Ответ:', result);
        
        if (response.ok) {
            showNotification('Успех', window.editingTaskId ? 'Задача обновлена' : 'Задача создана', 'success', 2000);
            
            // Очищаем форму
            document.getElementById('taskName').value = '';
            document.getElementById('taskDate').value = '';
            document.getElementById('taskPriority').value = 'medium';
            document.getElementById('taskAssignee').value = '';
            document.getElementById('taskClient').value = 'Без клиента';
            
            const modalTitle = document.querySelector('#taskModal .modal-header h3');
            if (modalTitle) modalTitle.textContent = 'Создание задачи';
            
            closeTaskModal();
            window.editingTaskId = null;
            
            await loadTasksTable();
            await loadDashboardTasks();
        } else {
            showNotification('Ошибка', result.error || 'Не удалось сохранить', 'error', 2000);
        }
    } catch (error) { 
        console.error('Ошибка:', error);
        showNotification('Ошибка', 'Не удалось сохранить', 'error', 2000); 
    }
}

async function loadDashboardTasks() {
    const taskList = document.getElementById('taskList');
    if (!taskList) return;
    try {
        const response = await fetch('http://localhost:3001/api/tasks');
        const tasks = await response.json();
        const activeTasks = tasks.filter(t => t.status !== 'completed').slice(0, 4);
        taskList.innerHTML = '';
        for (const task of activeTasks) {
            const priorityClass = task.priority === 'high' ? 'priority-high' : (task.priority === 'medium' ? 'priority-medium' : 'priority-low');
            const priorityText = task.priority === 'high' ? 'Высокий' : (task.priority === 'medium' ? 'Средний' : 'Низкий');
            const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : '-';
            const taskDiv = document.createElement('div');
            taskDiv.className = 'task-row';
            taskDiv.innerHTML = `
                <div class="task-info">
                    <div class="task-name">${task.title}</div>
                    <div class="task-meta">${task.assignee || '-'} • ${dueDate}</div>
                </div>
                <div class="task-priority ${priorityClass}">${priorityText}</div>
            `;
            taskList.appendChild(taskDiv);
        }
    } catch (error) { 
        console.error('Ошибка:', error); 
    }
}

async function filterTasks() {
    const statusFilter = document.getElementById('statusFilterTasks')?.value;
    const priorityFilter = document.getElementById('priorityFilter')?.value;
    const assigneeFilter = document.getElementById('assigneeFilter')?.value;
    const dateFilter = document.getElementById('dateFilter')?.value;
    try {
        const response = await fetch('http://localhost:3001/api/tasks');
        let tasks = await response.json();
        if (statusFilter === 'pending') tasks = tasks.filter(t => t.status !== 'completed');
        else if (statusFilter === 'completed') tasks = tasks.filter(t => t.status === 'completed');
        if (priorityFilter && priorityFilter !== 'all') tasks = tasks.filter(t => t.priority === priorityFilter);
if (assigneeFilter && assigneeFilter !== 'all') tasks = tasks.filter(t => t.assignee_name === assigneeFilter);        if (dateFilter) tasks = tasks.filter(t => t.due_date && t.due_date <= dateFilter);
        const tbody = document.getElementById('tasksTableBody');
        if (!tbody) return;
        tbody.innerHTML = '';
        for (const task of tasks) {
            const priorityClass = task.priority === 'high' ? 'priority-high' : (task.priority === 'medium' ? 'priority-medium' : 'priority-low');
            const priorityText = task.priority === 'high' ? 'Высокий' : (task.priority === 'medium' ? 'Средний' : 'Низкий');
            const dueDate = task.due_date ? new Date(task.due_date).toLocaleDateString() : '-';
            const isCompleted = task.status === 'completed';
            const row = document.createElement('tr');
            row.style.opacity = isCompleted ? '0.6' : '1';
            row.innerHTML = `
                <td><strong>${task.title}</strong></td>
                <td>${task.customer_name || '-'}</td>
                <td>${task.assignee || '-'}</td>
                <td>${dueDate}</td>
                <td><span class="task-priority ${priorityClass}">${priorityText}</span></td>
                <td><span class="status-badge ${isCompleted ? 'status-active' : 'status-working'}">${isCompleted ? 'Выполнена' : 'В работе'}</span></td>
                <td class="action-buttons">
                    ${hasAccess('complete_task') ? '<button class="btn-action complete" data-id="' + task.id + '" data-status="' + task.status + '">' + (isCompleted ? 'Вернуть' : 'Выполнить') + '</button>' : ''}
                    ${hasAccess('edit_task') ? '<button class="btn-action edit" data-id="' + task.id + '">Редактировать</button>' : ''}
                    ${hasAccess('delete_task') ? '<button class="btn-action delete" data-id="' + task.id + '">Удалить</button>' : ''}
                </td>
            `;
            tbody.appendChild(row);
        }
        document.querySelectorAll('.btn-action.complete').forEach(btn => {
            btn.addEventListener('click', () => toggleTaskStatus(parseInt(btn.dataset.id), btn.dataset.status));
        });
        document.querySelectorAll('.btn-action.edit').forEach(btn => {
            btn.addEventListener('click', () => editTask(parseInt(btn.dataset.id)));
        });
        document.querySelectorAll('.btn-action.delete').forEach(btn => {
            btn.addEventListener('click', () => deleteTask(parseInt(btn.dataset.id)));
        });
    } catch (error) { 
        console.error('Ошибка:', error); 
    }
}

async function loadClientsTable() {
    const tbody = document.getElementById('clientsTableBody');
    if (!tbody) return;
    try {
        const response = await fetch('http://localhost:3001/api/companies');
        const companies = await response.json();
        tbody.innerHTML = '';
        for (const company of companies) {
            const statusClass = company.status === 'active' ? 'status-active' : (company.status === 'working' ? 'status-working' : 'status-inactive');
            const statusText = company.status === 'active' ? 'Активный' : (company.status === 'working' ? 'В работе' : 'Неактивный');
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${company.name}</strong></td>
                <td>${company.phone || '-'}</td>
                <td>${company.email || '-'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${company.manager || '-'}</td>
                <td>${new Date(company.created_at).toLocaleDateString()}</td>
                <td class="action-buttons">
                    <button class="btn-action view" data-id="${company.id}">Открыть</button>
                    ${hasAccess('edit_client') ? '<button class="btn-action edit" data-id="' + company.id + '">Ред</button>' : ''}
                    ${hasAccess('delete_client') ? '<button class="btn-action delete" data-id="' + company.id + '">Уд</button>' : ''}
                </td>
            `;
            tbody.appendChild(row);
        }
        document.querySelectorAll('.btn-action.view').forEach(btn => {
            btn.addEventListener('click', () => openClientCard(parseInt(btn.dataset.id)));
        });
        document.querySelectorAll('.btn-action.edit').forEach(btn => {
            btn.addEventListener('click', () => editCompany(parseInt(btn.dataset.id)));
        });
        document.querySelectorAll('.btn-action.delete').forEach(btn => {
            btn.addEventListener('click', () => deleteCompany(parseInt(btn.dataset.id)));
        });
    } catch (error) { 
        console.error('Ошибка:', error); 
        tbody.innerHTML = '<tr><td colspan="7">Ошибка загрузки данных</td></tr>';
    }
}

async function filterClientsTable() {
    const statusFilter = document.getElementById('statusFilter')?.value || 'all';
    const managerFilter = document.getElementById('managerFilter')?.value || 'all';
    const searchText = document.getElementById('searchInput')?.value?.toLowerCase() || '';
    try {
        const response = await fetch('http://localhost:3001/api/companies');
        let companies = await response.json();
        if (statusFilter !== 'all') companies = companies.filter(c => c.status === statusFilter);
        if (managerFilter !== 'all') companies = companies.filter(c => c.manager === managerFilter);
        if (searchText) companies = companies.filter(c => (c.name && c.name.toLowerCase().includes(searchText)) || (c.phone && c.phone.includes(searchText)) || (c.email && c.email.toLowerCase().includes(searchText)));
        const tbody = document.getElementById('clientsTableBody');
        if (!tbody) return;
        tbody.innerHTML = '';
        for (const company of companies) {
            const statusClass = company.status === 'active' ? 'status-active' : (company.status === 'working' ? 'status-working' : 'status-inactive');
            const statusText = company.status === 'active' ? 'Активный' : (company.status === 'working' ? 'В работе' : 'Неактивный');
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><strong>${company.name}</strong></td>
                <td>${company.phone || '-'}</td>
                <td>${company.email || '-'}</td>
                <td><span class="status-badge ${statusClass}">${statusText}</span></td>
                <td>${company.manager || '-'}</td>
                <td>${new Date(company.created_at).toLocaleDateString()}</td>
                <td class="action-buttons">
                    <button class="btn-action view" data-id="${company.id}">Открыть</button>
                    ${hasAccess('edit_client') ? '<button class="btn-action edit" data-id="' + company.id + '">Ред</button>' : ''}
                    ${hasAccess('delete_client') ? '<button class="btn-action delete" data-id="' + company.id + '">Уд</button>' : ''}
                </td>
            `;
            tbody.appendChild(row);
        }
        document.querySelectorAll('.btn-action.view').forEach(btn => btn.addEventListener('click', () => openClientCard(parseInt(btn.dataset.id))));
        document.querySelectorAll('.btn-action.edit').forEach(btn => btn.addEventListener('click', () => editCompany(parseInt(btn.dataset.id))));
        document.querySelectorAll('.btn-action.delete').forEach(btn => btn.addEventListener('click', () => deleteCompany(parseInt(btn.dataset.id))));
    } catch (error) { console.error('Ошибка фильтрации:', error); }
}

// Сохраняем исправленную функцию
window.editCompany = async function(id) {
    console.log('Редактирование компании ID:', id);
    const company = companiesData.find(c => c.id == id);
    if (company) {
        document.getElementById('clientModalTitle').textContent = 'Редактирование клиента';
        document.getElementById('clientName').value = company.name || '';
        document.getElementById('clientPhoneInput').value = company.phone || '';
        document.getElementById('clientEmailInput').value = company.email || '';
        document.getElementById('clientManagerSelect').value = company.manager || '';
        document.getElementById('clientStatusSelect').value = company.status || 'active';
        window.editingCompanyId = id;
        openClientModal();
    } else {
        console.error('Компания не найдена');
        showNotification('Ошибка', 'Компания не найдена', 'error');
    }
};

async function deleteCompany(id) {
    if (!hasAccess('delete_client')) { showNotification('Ошибка', 'Нет прав на удаление', 'error', 2000); return; }
    showConfirmDialog('Удаление', 'Удалить компанию?', async () => {
        try { 
            await fetch(`http://localhost:3001/api/companies/${id}`, { method: 'DELETE' }); 
            showNotification('Успех', 'Компания удалена', 'success', 2000); 
            loadClientsTable(); 
            loadCompanies(); 
        } catch (error) { 
            showNotification('Ошибка', 'Не удалось удалить', 'error', 2000); 
        }
    });
}

function openClientCard(id) { 
    currentClientId = id; 
    localStorage.setItem('selectedClientId', id); 
    window.location.href = 'client-card.html'; 
}

async function saveClient() {
    if (!hasAccess('create_client') && !window.editingCompanyId) { 
        showNotification('Ошибка', 'Нет прав на добавление клиентов', 'error', 2000); 
        return; 
    }
    if (!hasAccess('edit_client') && window.editingCompanyId) {
        showNotification('Ошибка', 'Нет прав на редактирование', 'error', 2000);
        return;
    }
    const clientName = document.getElementById('clientName')?.value;
    if (!clientName) { 
        showNotification('Ошибка', 'Введите название компании', 'error', 2000); 
        return;
    }
    const clientData = {
        name: clientName,
        phone: document.getElementById('clientPhoneInput')?.value || '',
email: document.getElementById('clientEmailInput')?.value || '',
manager: document.getElementById('clientManagerSelect')?.value || currentUser?.username,
        status: document.getElementById('clientStatusSelect')?.value || 'active'
    };
    try {
        if (window.editingCompanyId) {
            await fetch(`http://localhost:3001/api/companies/${window.editingCompanyId}`, { 
                method: 'PUT', headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(clientData)
            });
            showNotification('Успех', 'Компания обновлена', 'success', 2000);
            delete window.editingCompanyId;
        } else {
            await fetch('http://localhost:3001/api/companies', { 
                method: 'POST', headers: { 'Content-Type': 'application/json' }, 
                body: JSON.stringify(clientData)
            });
            showNotification('Успех', 'Клиент добавлен', 'success', 2000);
        }
        document.getElementById('clientModalTitle').textContent = 'Добавление клиента';
        document.getElementById('clientName').value = '';
        document.getElementById('clientPhoneInput').value = '';
document.getElementById('clientEmailInput').value = '';
        closeClientModal();
        loadClientsTable();
        loadCompanies();
    } catch (error) { 
        showNotification('Ошибка', 'Не удалось сохранить', 'error', 2000); 
    }
}

async function loadDealsTable(clientId) {
    const dealsContainer = document.getElementById('dealsList');
    if (!dealsContainer) return;
    try {
        const response = await fetch('http://localhost:3001/api/deals');
        const deals = await response.json();
        const clientDeals = deals.filter(d => d.company_id == clientId);
        if (clientDeals.length === 0) { dealsContainer.innerHTML = '<div class="empty-deals">Нет сделок</div>'; return; }
        dealsContainer.innerHTML = '';
        for (const deal of clientDeals) {
            const dealCard = document.createElement('div');
            dealCard.className = 'deal-card-enhanced';
            dealCard.innerHTML = `
                <div class="deal-card-header"><div class="deal-name"><strong>${deal.title}</strong></div><span class="status-badge status-working">${deal.stage || 'new'}</span></div>
                <div class="deal-card-body"><div class="deal-detail-item"><span class="deal-detail-label">Сумма:</span><span class="deal-detail-value">${deal.amount?.toLocaleString() || 0} ₽</span></div><div class="deal-detail-item"><span class="deal-detail-label">Статус:</span><span class="deal-detail-value">${deal.status || 'active'}</span></div></div>
                <div class="deal-card-actions">
                    ${hasAccess('edit_deal') ? '<button class="btn-secondary small btn-edit-deal" data-id="' + deal.id + '">Редактировать</button>' : ''}
                    ${hasAccess('delete_deal') ? '<button class="btn-secondary small btn-delete-deal" data-id="' + deal.id + '">Удалить</button>' : ''}
                </div>
            `;
            dealsContainer.appendChild(dealCard);
        }
        document.querySelectorAll('.btn-edit-deal').forEach(btn => btn.addEventListener('click', () => editDeal(parseInt(btn.dataset.id))));
        document.querySelectorAll('.btn-delete-deal').forEach(btn => btn.addEventListener('click', () => deleteDeal(parseInt(btn.dataset.id))));
    } catch (error) { console.error('Ошибка:', error); }
}

async function editDeal(dealId) {
    const response = await fetch(`http://localhost:3001/api/deals/${dealId}`);
    const deal = await response.json();
    if (deal) {
        document.getElementById('dealName').value = deal.title;
        document.getElementById('dealAmount').value = deal.amount;
        document.getElementById('dealStatus').value = deal.stage || 'new';
        window.editingDealId = dealId;
        openDealModal();
    }
}

async function deleteDeal(dealId) {
    if (!hasAccess('delete_deal')) { showNotification('Ошибка', 'Нет прав', 'error', 2000); return; }
    showConfirmDialog('Удаление', 'Удалить сделку?', async () => {
        try { await fetch(`http://localhost:3001/api/deals/${dealId}`, { method: 'DELETE' }); showNotification('Успех', 'Сделка удалена', 'success', 2000); loadDealsTable(currentClientId); }
        catch (error) { showNotification('Ошибка', 'Не удалось', 'error', 2000); }
    });
}

async function saveDeal() {
    if (!hasAccess('create_deal')) { showNotification('Ошибка', 'Нет прав', 'error', 2000); return; }
    const dealName = document.getElementById('dealName')?.value;
    const dealAmount = document.getElementById('dealAmount')?.value;
    if (!dealName || !dealAmount) { showNotification('Ошибка', 'Заполните поля', 'error', 2000); return; }
    const clientSelect = document.getElementById('dealClient');
    const selectedCompany = companiesData.find(c => c.id == clientSelect.value);
    try {
        if (window.editingDealId) {
            await fetch(`http://localhost:3001/api/deals/${window.editingDealId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: dealName, amount: parseFloat(dealAmount), stage: document.getElementById('dealStatus')?.value || 'new' }) });
            showNotification('Успех', 'Сделка обновлена', 'success', 2000);
            delete window.editingDealId;
        } else {
            await fetch('http://localhost:3001/api/deals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: dealName, amount: parseFloat(dealAmount), company_id: clientSelect.value || null, company_name: selectedCompany?.name || null, stage: document.getElementById('dealStatus')?.value || 'new' }) });
            showNotification('Успех', 'Сделка создана', 'success', 2000);
        }
        document.getElementById('dealName').value = '';
        document.getElementById('dealAmount').value = '';
        closeDealModal();
        loadDealsTable(currentClientId);
    } catch (error) { showNotification('Ошибка', 'Не удалось', 'error', 2000); }
}

async function updateProfileUI() {
    const savedUser = localStorage.getItem('currentUser');
    if (savedUser) currentUser = JSON.parse(savedUser);
    if (!currentUser) return;
    document.getElementById('userName').textContent = currentUser.username;
    const roleText = currentUser.role === 'admin' ? 'Руководитель' : (currentUser.role === 'manager' ? 'Менеджер' : 'Сотрудник');
    document.getElementById('userRole').textContent = roleText;
    document.getElementById('userAvatar').textContent = currentUser.username.charAt(0).toUpperCase();
    document.getElementById('profileAvatar').textContent = currentUser.username.charAt(0).toUpperCase();
    if (document.getElementById('fullName')) document.getElementById('fullName').value = currentUser.username;
    if (document.getElementById('email')) document.getElementById('email').textContent = currentUser.email;
    if (document.getElementById('phone')) document.getElementById('phone').value = currentUser.phone || '';
    if (document.getElementById('department')) document.getElementById('department').value = currentUser.department || '';
    if (document.getElementById('systemRole')) document.getElementById('systemRole').textContent = roleText;
    if (document.getElementById('position')) document.getElementById('position').textContent = roleText;
    if (document.getElementById('regDate')) document.getElementById('regDate').textContent = currentUser.createdAt ? new Date(currentUser.createdAt).toLocaleDateString() : '2024-01-01';
    if (document.getElementById('lastLogin')) document.getElementById('lastLogin').textContent = new Date().toLocaleDateString() + ', ' + new Date().toLocaleTimeString();
    
    const permissionsList = document.getElementById('permissionsList');
    if (permissionsList) {
        let permissions = [];
        if (currentUser.role === 'admin') permissions = [{ name: 'Все права', available: true }];
        else if (currentUser.role === 'manager') permissions = [{ name: 'Управление сделками и отчетами', available: true }, { name: 'Управление пользователями', available: false }];
        else permissions = [{ name: 'Только свои задачи', available: true }, { name: 'Создание и выполнение задач', available: true }, { name: 'Остальные функции', available: false }];
        permissionsList.innerHTML = permissions.map(p => `<div class="permission-item"><span>${p.name}</span><span class="permission-badge ${p.available ? 'allowed' : 'admin-only'}">${p.available ? 'Доступно' : 'Нет доступа'}</span></div>`).join('');
    }
    const adminActions = document.getElementById('adminActions');
    if (adminActions) adminActions.style.display = currentUser.role === 'admin' ? 'flex' : 'none';
}

async function saveProfile() {
    const username = document.getElementById('fullName')?.value;
    const phone = document.getElementById('phone')?.value;
    const department = document.getElementById('department')?.value;
    try {
        const response = await fetch(`http://localhost:3001/api/users/${currentUser.id}`, {
            method: 'PUT', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, phone, department })
        });
        const updatedUser = await response.json();
        currentUser.username = updatedUser.username;
        currentUser.phone = updatedUser.phone;
        currentUser.department = updatedUser.department;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        showNotification('Успех', 'Профиль обновлен', 'success', 2000);
        updateUserUI();
    } catch (error) { showNotification('Ошибка', 'Не удалось обновить', 'error', 2000); }
}

async function openTaskModal() { 
    await loadCompanies(); 
    await loadUsers(); 
    
    // Если это НЕ редактирование (нет editingTaskId), очищаем форму
    if (!window.editingTaskId) {
        document.getElementById('taskName').value = '';
        document.getElementById('taskDate').value = '';
        document.getElementById('taskPriority').value = 'medium';
        document.getElementById('taskAssignee').value = '';
        document.getElementById('taskClient').value = 'Без клиента';
        
        const modalTitle = document.querySelector('#taskModal .modal-header h3');
        if (modalTitle) modalTitle.textContent = 'Создание задачи';
    }
    
    document.getElementById('taskModal').style.display = 'flex'; 
}

function closeTaskModal() { 
    document.getElementById('taskModal').style.display = 'none';
    // Сбрасываем ID редактирования при закрытии
    window.editingTaskId = null;
    // Возвращаем заголовок
    const modalTitle = document.querySelector('#taskModal .modal-header h3');
    if (modalTitle) modalTitle.textContent = 'Создание задачи';
}

async function openDealModal() { 
    if (!hasAccess('create_deal')) { 
        showNotification('Ошибка', 'Нет прав', 'error', 2000); 
        return; 
    } 
    await loadCompanies(); 
    document.getElementById('dealModal').style.display = 'flex'; 
    window.editingDealId = null; 
}

function closeDealModal() { 
    document.getElementById('dealModal').style.display = 'none'; 
}

function openClientModal() { 
    if (!hasAccess('create_client') && !window.editingCompanyId) { 
        showNotification('Ошибка', 'Нет прав на добавление клиентов', 'error', 2000); 
        return; 
    }
    document.getElementById('clientModal').style.display = 'flex'; 
}

function closeClientModal() { 
    document.getElementById('clientModal').style.display = 'none';
    document.getElementById('clientModalTitle').textContent = 'Добавление клиента';
    window.editingCompanyId = null;
}

function closeTaskModal() { 
    document.getElementById('taskModal').style.display = 'none';
    // Сбрасываем ID редактирования при закрытии
    window.editingTaskId = null;
    // Возвращаем заголовок
    const modalTitle = document.querySelector('#taskModal .modal-header h3');
    if (modalTitle) modalTitle.textContent = 'Создание задачи';
}

async function openDealModal() { 
    if (!hasAccess('create_deal')) { 
        showNotification('Ошибка', 'Нет прав', 'error', 2000); 
        return; 
    } 
    await loadCompanies(); 
    document.getElementById('dealModal').style.display = 'flex'; 
    window.editingDealId = null; 
}

function closeDealModal() { 
    document.getElementById('dealModal').style.display = 'none'; 
}

function openClientModal() { 
    if (!hasAccess('create_client') && !window.editingCompanyId) { 
        showNotification('Ошибка', 'Нет прав на добавление клиентов', 'error', 2000); 
        return; 
    }
    document.getElementById('clientModal').style.display = 'flex'; 
}

function closeClientModal() { 
    document.getElementById('clientModal').style.display = 'none';
    document.getElementById('clientModalTitle').textContent = 'Добавление клиента';
    window.editingCompanyId = null;
}

function initLoginPage() {
    const loginTab = document.querySelector('[data-tab="login"]');
    const registerTab = document.querySelector('[data-tab="register"]');
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    if (loginTab && registerTab) {
        loginTab.onclick = () => { loginTab.classList.add('active'); registerTab.classList.remove('active'); loginForm.classList.add('active'); registerForm.classList.remove('active'); };
        registerTab.onclick = () => { registerTab.classList.add('active'); loginTab.classList.remove('active'); registerForm.classList.add('active'); loginForm.classList.remove('active'); };
    }
    document.getElementById('doLoginBtn')?.addEventListener('click', () => login(document.getElementById('loginEmail')?.value, document.getElementById('loginPassword')?.value));
    document.getElementById('doRegisterBtn')?.addEventListener('click', () => register(document.getElementById('regName')?.value, document.getElementById('regEmail')?.value, document.getElementById('regPassword')?.value, document.getElementById('regConfirmPassword')?.value, document.getElementById('regRole')?.value));
}

function initTabs() {
    document.querySelectorAll('.tab-btn').forEach(tab => {
        tab.addEventListener('click', () => {
            const tabId = tab.getAttribute('data-tab');
            document.querySelectorAll('.tab-btn').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tabId)?.classList.add('active');
        });
    });
}

function initMobileMenu() {
    const toggleBtn = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (toggleBtn && sidebar) toggleBtn.onclick = () => sidebar.classList.toggle('open');
}

document.addEventListener('DOMContentLoaded', async () => {
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    if (['index.html', 'clients.html', 'client-card.html', 'tasks.html', 'reports.html', 'profile.html'].includes(currentPage)) {
        if (!requireAuth()) return;
        updateUserUI();
    }
    if (currentPage === 'login.html') { initLoginPage(); return; }
    if (currentPage === 'profile.html') { await updateProfileUI(); document.getElementById('saveProfileBtn')?.addEventListener('click', saveProfile); }
if (currentPage === 'index.html') { 
    await loadDashboardKPI();
    await loadDashboardFunnel();
    await loadDashboardTasks(); 
    if (typeof createSalesChart === 'function') createSalesChart(); 
}    if (currentPage === 'clients.html') { 
        await loadUsers(); 
        await loadClientsTable(); 
        await loadCompanies();
        const searchInput = document.getElementById('searchInput');
        const statusFilter = document.getElementById('statusFilter');
        const managerFilter = document.getElementById('managerFilter');
        if (searchInput) searchInput.addEventListener('input', () => filterClientsTable());
        if (statusFilter) statusFilter.addEventListener('change', () => filterClientsTable());
        if (managerFilter) managerFilter.addEventListener('change', () => filterClientsTable());
    }
    if (currentPage === 'tasks.html') { 
        await loadUsers(); 
        await loadTasksTable(); 
        await loadCompanies(); 
        document.getElementById('statusFilterTasks')?.addEventListener('change', () => filterTasks());
        document.getElementById('priorityFilter')?.addEventListener('change', () => filterTasks());
        document.getElementById('assigneeFilter')?.addEventListener('change', () => filterTasks());
        document.getElementById('dateFilter')?.addEventListener('change', () => filterTasks());
    }
    if (currentPage === 'client-card.html') {
    const clientId = parseInt(localStorage.getItem('selectedClientId')) || 1;
    currentClientId = clientId;
    try {
        const response = await fetch(`http://localhost:3001/api/companies/${clientId}`);
        const company = await response.json();
        
        document.getElementById('clientNameTitle').textContent = company.name || 'Клиент';
        document.getElementById('clientDate').textContent = company.created_at ? new Date(company.created_at).toLocaleDateString() : '-';
        document.getElementById('clientManager').textContent = company.manager || '-';
        document.getElementById('clientPhone').textContent = company.phone || '-';
        document.getElementById('clientEmail').textContent = company.email || '-';
        
        const statusElement = document.getElementById('clientStatus');
        if (statusElement) {
            const statusText = company.status === 'active' ? 'Активный' : (company.status === 'working' ? 'В работе' : 'Неактивный');
            statusElement.textContent = statusText;
        }
    } catch(e) { 
        console.error(e); 
    }
    await loadDealsTable(clientId);
    initTabs();
    }
    if (currentPage === 'reports.html') { if (typeof createReportCharts === 'function') createReportCharts(); }
    initMobileMenu();
    document.getElementById('logoutBtn')?.addEventListener('click', logout);
    document.getElementById('createTaskBtn')?.addEventListener('click', openTaskModal);
    document.getElementById('createTaskBtnClient')?.addEventListener('click', openTaskModal);
    document.getElementById('addDealBtnClient')?.addEventListener('click', openDealModal);
    document.getElementById('addTaskInCardBtn')?.addEventListener('click', openTaskModal);
    document.getElementById('addTaskRightbarBtn')?.addEventListener('click', openTaskModal);
    document.getElementById('saveTaskModalBtn')?.addEventListener('click', saveTask);
    document.getElementById('cancelTaskModalBtn')?.addEventListener('click', closeTaskModal);
    document.getElementById('closeTaskModalBtn')?.addEventListener('click', closeTaskModal);
    document.getElementById('saveDealModalBtn')?.addEventListener('click', saveDeal);
    document.getElementById('cancelDealModalBtn')?.addEventListener('click', closeDealModal);
    document.getElementById('closeDealModalBtn')?.addEventListener('click', closeDealModal);
    document.getElementById('addClientBtn')?.addEventListener('click', openClientModal);
    document.getElementById('saveClientModalBtn')?.addEventListener('click', saveClient);
    document.getElementById('cancelClientModalBtn')?.addEventListener('click', closeClientModal);
    document.getElementById('closeClientModalBtn')?.addEventListener('click', closeClientModal);
});
async function loadDashboardKPI() {
    try {
        // Получаем текущий и предыдущий месяц
        const now = new Date();
        const currentMonth = now.toLocaleString('ru', { month: 'long' });
        
        const prevDate = new Date();
        prevDate.setMonth(prevDate.getMonth() - 1);
        const previousMonth = prevDate.toLocaleString('ru', { month: 'long' });
        
        // Получаем начало года для сравнения
        const yearStart = new Date(now.getFullYear(), 0, 1);
        const yearStartMonth = yearStart.toLocaleString('ru', { month: 'long' });
        
        // 1. Активные клиенты
        const companiesResponse = await fetch('http://localhost:3001/api/companies');
        const companies = await companiesResponse.json();
        const activeClients = companies.filter(c => c.status === 'active').length;
        const activeClientsElement = document.getElementById('activeClientsCount');
        if (activeClientsElement) activeClientsElement.textContent = activeClients;
        
        // Активные клиенты - динамический месяц
        const activeClientsChange = document.querySelector('.kpi-card:first-child .kpi-change');
        if (activeClientsChange) {
            activeClientsChange.innerHTML = `↑ +12 с ${yearStartMonth}`;
        }
        
        // 2. Сумма сделок в воронке
        const dealsResponse = await fetch('http://localhost:3001/api/deals');
        const deals = await dealsResponse.json();
        const pipelineTotal = deals
            .filter(d => d.status !== 'won' && d.status !== 'lost' && d.stage !== 'closed')
            .reduce((sum, d) => sum + (parseFloat(d.amount) || 0), 0);
        const dealsTotalElement = document.getElementById('dealsTotal');
        if (dealsTotalElement) dealsTotalElement.textContent = pipelineTotal.toLocaleString() + ' ₽';
        
        // Сумма сделок - предыдущий месяц
        const dealsChange = document.querySelector('.kpi-card:nth-child(2) .kpi-change');
        if (dealsChange) {
            dealsChange.innerHTML = `↑ +8% к ${previousMonth}`;
        }
        
        // 3. Конверсия лид → клиент
        const funnelResponse = await fetch('http://localhost:3001/api/stats/funnel');
        const funnel = await funnelResponse.json();
        const conversionRate = funnel.new > 0 ? Math.round((funnel.closed / funnel.new) * 100) : 0;
        const conversionRateElement = document.getElementById('conversionRate');
        if (conversionRateElement) conversionRateElement.textContent = conversionRate + '%';
        
        // Конверсия - с января
        const conversionChange = document.querySelector('.kpi-card:nth-child(3) .kpi-change');
        if (conversionChange) {
            conversionChange.innerHTML = `↑ +3% с ${yearStartMonth}`;
        }
        
        // 4. Выполнение плана
        let planCompletion = 0;
        try {
            const salesResponse = await fetch('http://localhost:3001/api/stats/sales');
            const salesData = await salesResponse.json();
            
            if (salesData && Array.isArray(salesData) && salesData.length > 0) {
                let totalSales = 0;
                for (let i = 0; i < salesData.length; i++) {
                    totalSales += parseFloat(salesData[i].total) || 0;
                }
                const quarterlyPlan = 1000000;
                planCompletion = Math.min(Math.round((totalSales / quarterlyPlan) * 100), 100);
            }
        } catch (error) {
            console.error('Ошибка загрузки данных для плана:', error);
        }
        
        const planCompletionElement = document.getElementById('planCompletion');
        if (planCompletionElement) planCompletionElement.textContent = (isNaN(planCompletion) ? 0 : planCompletion) + '%';
        
        // Выполнение плана - текущий месяц
        const planChange = document.querySelector('.kpi-card:nth-child(4) .kpi-change');
        if (planChange) {
            planChange.innerHTML = `↑ +5% к плану ${currentMonth}`;
        }
        
        console.log('KPI обновлены:', { activeClients, pipelineTotal, conversionRate, planCompletion, currentMonth, previousMonth });
    } catch (error) {
        console.error('Ошибка загрузки KPI:', error);
    }
}
async function loadDashboardFunnel() {
    try {
        const response = await fetch('http://localhost:3001/api/stats/funnel');
        const funnel = await response.json();
        
        const funnelLeads = document.getElementById('funnelLeads');
        const funnelQualification = document.getElementById('funnelQualification');
        const funnelNegotiation = document.getElementById('funnelNegotiation');
        const funnelClosed = document.getElementById('funnelClosed');
        
        if (funnelLeads) funnelLeads.textContent = funnel.new || 0;
        if (funnelQualification) funnelQualification.textContent = funnel.qualification || 0;
        if (funnelNegotiation) funnelNegotiation.textContent = funnel.negotiation || 0;
        if (funnelClosed) funnelClosed.textContent = funnel.closed || 0;
        
        // Обновляем числа справа
        const funnelLeadsCount = document.getElementById('funnelLeadsCount');
        const funnelQualificationCount = document.getElementById('funnelQualificationCount');
        const funnelNegotiationCount = document.getElementById('funnelNegotiationCount');
        const funnelClosedCount = document.getElementById('funnelClosedCount');
        
        if (funnelLeadsCount) funnelLeadsCount.textContent = funnel.new || 0;
        if (funnelQualificationCount) funnelQualificationCount.textContent = funnel.qualification || 0;
        if (funnelNegotiationCount) funnelNegotiationCount.textContent = funnel.negotiation || 0;
        if (funnelClosedCount) funnelClosedCount.textContent = funnel.closed || 0;
        
        // Обновляем ширину баров
        const maxValue = Math.max(funnel.new, funnel.qualification, funnel.negotiation, funnel.closed);
        if (maxValue > 0) {
            const stage1Fill = document.querySelector('.stage-fill.stage-1');
            const stage2Fill = document.querySelector('.stage-fill.stage-2');
            const stage3Fill = document.querySelector('.stage-fill.stage-3');
            const stage4Fill = document.querySelector('.stage-fill.stage-4');
            
            if (stage1Fill) stage1Fill.style.width = (funnel.new / maxValue * 100) + '%';
            if (stage2Fill) stage2Fill.style.width = (funnel.qualification / maxValue * 100) + '%';
            if (stage3Fill) stage3Fill.style.width = (funnel.negotiation / maxValue * 100) + '%';
            if (stage4Fill) stage4Fill.style.width = (funnel.closed / maxValue * 100) + '%';
        }
        
        console.log('Воронка обновлена:', funnel);
    } catch (error) {
        console.error('Ошибка загрузки воронки:', error);
    }
}