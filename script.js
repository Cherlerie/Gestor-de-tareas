let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentTaskId = null;

document.addEventListener('DOMContentLoaded', function() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('task-due-date').min = today;
    
    document.getElementById('task-form').addEventListener('submit', saveTask);
    document.getElementById('cancel-btn').addEventListener('click', resetForm);
    
    document.getElementById('filter-subject').addEventListener('change', loadTasks);
    document.getElementById('filter-priority').addEventListener('change', loadTasks);
    document.getElementById('sort-by').addEventListener('change', loadTasks);
    
    document.getElementById('close-modal-btn').addEventListener('click', closeModal);
    document.getElementById('edit-modal-btn').addEventListener('click', editFromModal);
    
    document.getElementById('modal').addEventListener('click', function(e) {
        if (e.target === this) closeModal();
    });
    
    if (tasks.length === 0) {
        addExampleTasks();
    }
    
    loadTasks();
});

function saveTask(e) {
    e.preventDefault();
    
    const title = document.getElementById('task-title').value.trim();
    const subject = document.getElementById('task-subject').value;
    const dueDate = document.getElementById('task-due-date').value;
    const priority = document.getElementById('task-priority').value;
    const description = document.getElementById('task-description').value.trim();
    
    if (!title || !subject || !dueDate || !priority) {
        alert('Completa los campos obligatorios (*)');
        return;
    }
    
    const status = getTaskStatus(dueDate);
    const id = currentTaskId || Date.now().toString();
    
    const task = {
        id,
        title,
        subject,
        dueDate,
        priority,
        description,
        status,
        createdAt: currentTaskId ? getTaskById(id).createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString()
    };
    
    if (currentTaskId) {
        const index = tasks.findIndex(t => t.id === currentTaskId);
        tasks[index] = task;
    } else {
        tasks.push(task);
    }
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
    resetForm();
    loadTasks();
}

function getTaskStatus(dueDate) {
    const today = new Date();
    const due = new Date(dueDate);
    today.setHours(0,0,0,0);
    due.setHours(0,0,0,0);
    return today > due ? 'Retrasada' : 'Pendiente';
}

function loadTasks() {
    const subject = document.getElementById('filter-subject').value;
    const priority = document.getElementById('filter-priority').value;
    const sort = document.getElementById('sort-by').value;
    
    let filtered = tasks.filter(task => {
        if (subject && task.subject !== subject) return false;
        if (priority && task.priority !== priority) return false;
        return true;
    });
    
    filtered.sort((a, b) => {
        if (sort === 'date') return new Date(a.dueDate) - new Date(b.dueDate);
        if (sort === 'priority') {
            const order = { 'Alta': 3, 'Media': 2, 'Baja': 1 };
            return order[b.priority] - order[a.priority];
        }
        return 0;
    });
    
    updateStats();
    displayTasks(filtered);
}

function displayTasks(tasksToShow) {
    const grid = document.getElementById('tasks-grid');
    
    if (tasksToShow.length === 0) {
        grid.innerHTML = `
            <div class="empty">
                <p>📭 No hay tareas</p>
                <p>Intenta cambiar los filtros</p>
            </div>
        `;
        return;
    }
    
    grid.innerHTML = '';
    
    tasksToShow.forEach(task => {
        const card = document.createElement('div');
        card.className = `task-card priority-${task.priority.toLowerCase()}`;
        
        const desc = task.description || 'Sin descripción';
        const shortDesc = desc.length > 100 ? desc.substring(0, 100) + '...' : desc;
        
        card.innerHTML = `
            <div class="task-header">
                <span class="task-subject">${task.subject}</span>
                <div class="task-actions">
                    <button onclick="editTask('${task.id}')" title="Editar">✏️</button>
                    <button onclick="deleteTask('${task.id}')" title="Eliminar">🗑️</button>
                </div>
            </div>
            <span class="task-status status-${task.status.toLowerCase()}">${task.status}</span>
            <div class="task-title">${task.title}</div>
            <div class="task-description">${shortDesc}</div>
            ${desc.length > 100 ? '<button class="show-more" onclick="showDetails(\'' + task.id + '\')">Ver más</button>' : ''}
            <div class="task-footer">
                <span>📅 ${formatDate(task.dueDate)}</span>
                <span class="priority-${task.priority.toLowerCase()}">${task.priority}</span>
            </div>
        `;
        
        card.addEventListener('click', function(e) {
            if (!e.target.closest('.task-actions') && !e.target.classList.contains('show-more')) {
                showDetails(task.id);
            }
        });
        
        grid.appendChild(card);
    });
}

function showDetails(id) {
    const task = getTaskById(id);
    if (!task) return;
    
    const modal = document.getElementById('modal');
    const modalBody = document.getElementById('modal-body');
    
    document.getElementById('modal-title').textContent = task.title;
    document.getElementById('edit-modal-btn').setAttribute('data-id', id);
    
    modalBody.innerHTML = `
        <p><strong>Materia:</strong> ${task.subject}</p>
        <p><strong>Fecha:</strong> ${formatDate(task.dueDate, true)}</p>
        <p><strong>Prioridad:</strong> ${task.priority}</p>
        <p><strong>Estado:</strong> ${task.status}</p>
        <p><strong>Descripción:</strong></p>
        <p>${task.description || 'Sin descripción'}</p>
    `;
    
    modal.classList.add('active');
}

function editFromModal() {
    const id = document.getElementById('edit-modal-btn').getAttribute('data-id');
    editTask(id);
    closeModal();
}

function editTask(id) {
    const task = getTaskById(id);
    if (!task) return;
    
    currentTaskId = task.id;
    document.getElementById('task-id').value = task.id;
    document.getElementById('task-title').value = task.title;
    document.getElementById('task-subject').value = task.subject;
    document.getElementById('task-due-date').value = task.dueDate;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-description').value = task.description;
    
    document.getElementById('save-btn').textContent = '💾 Actualizar';
    document.querySelector('.left-panel').scrollIntoView({ behavior: 'smooth' });
}

function deleteTask(id) {
    if (confirm('¿Eliminar esta tarea?')) {
        tasks = tasks.filter(task => task.id !== id);
        localStorage.setItem('tasks', JSON.stringify(tasks));
        loadTasks();
    }
}

function getTaskById(id) {
    return tasks.find(task => task.id === id);
}

function resetForm() {
    document.getElementById('task-form').reset();
    document.getElementById('task-id').value = '';
    document.getElementById('save-btn').textContent = '💾 Guardar';
    currentTaskId = null;
}

function closeModal() {
    document.getElementById('modal').classList.remove('active');
}

function updateStats() {
    document.getElementById('total-tasks').textContent = tasks.length;
    document.getElementById('pending-tasks').textContent = tasks.filter(t => t.status === 'Pendiente').length;
    document.getElementById('high-priority').textContent = tasks.filter(t => t.priority === 'Alta').length;
}

function formatDate(dateStr, full = false) {
    const date = new Date(dateStr);
    const today = new Date();
    
    if (date.toDateString() === today.toDateString()) return 'Hoy';
    
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);
    if (date.toDateString() === tomorrow.toDateString()) return 'Mañana';
    
    return date.toLocaleDateString('es-ES', {
        day: 'numeric',
        month: full ? 'long' : 'short',
        year: 'numeric'
    });
}

function addExampleTasks() {
    tasks = [
        {
            id: '1',
            title: 'Ensayo de Historia',
            subject: 'Historia',
            dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            priority: 'Alta',
            description: 'Redactar ensayo sobre la Revolución Industrial',
            status: 'Pendiente',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: '2',
            title: 'Ejercicios de Matemáticas',
            subject: 'Matemáticas',
            dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
            priority: 'Media',
            description: 'Resolver problemas de álgebra',
            status: 'Pendiente',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        },
        {
            id: '3',
            title: 'Análisis literario',
            subject: 'Literatura',
            dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0],
            priority: 'Alta',
            description: 'Analizar obra Hamlet de Shakespeare',
            status: 'Retrasada',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        }
    ];
    
    localStorage.setItem('tasks', JSON.stringify(tasks));
}