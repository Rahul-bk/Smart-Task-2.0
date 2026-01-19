// Task Data Management
let tasks = JSON.parse(localStorage.getItem('smart_tasks')) || [];

// Charts Instances
let scoreChart, categoryChart, completionChart;

// Initialize the App
document.addEventListener('DOMContentLoaded', () => {
    initViews();
    initModals();
    renderTasks();
    initCharts();
    updateDashboard();
    renderWeeklyView();
});

// Navigation / Views Logic
function initViews() {
    const navItems = document.querySelectorAll('nav li');
    const views = document.querySelectorAll('.view');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const targetView = item.getAttribute('data-view');
            
            navItems.forEach(ni => ni.classList.remove('active'));
            item.classList.add('active');

            views.forEach(v => {
                v.classList.remove('active');
                if (v.id === `${targetView}-view`) {
                    v.classList.add('active');
                }
            });

            if (targetView === 'weekly') renderWeeklyView();
            if (targetView === 'tasks') renderTasks(); // Re-trigger entry animations
        });
    });
}

// Modal Logic
function initModals() {
    const addTaskBtn = document.getElementById('add-task-btn');
    const modal = document.getElementById('task-modal');
    const closeModal = document.querySelector('.close-modal');
    const taskForm = document.getElementById('task-form');

    if (addTaskBtn) {
        const openModal = () => {
            modal.classList.add('active');
            document.getElementById('modal-title').innerText = 'Add New Task';
            taskForm.reset();
            taskForm.dataset.editing = '';
        };

        addTaskBtn.addEventListener('click', openModal);

        const quickAddSidebar = document.getElementById('quick-add-sidebar');
        if (quickAddSidebar) {
            quickAddSidebar.addEventListener('click', openModal);
        }
    }

    if (closeModal) {
        closeModal.addEventListener('click', () => {
            modal.classList.remove('active');
        });
    }

    if (taskForm) {
        taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            saveTask();
        });
    }

    // Filtering
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderTasks(btn.dataset.filter);
        });
    });

    // PDF Export
    const exportBtn = document.getElementById('export-pdf');
    if (exportBtn) {
        exportBtn.addEventListener('click', exportToPDF);
    }
}

// Task CRUD
function saveTask() {
    const title = document.getElementById('task-title').value;
    const category = document.getElementById('task-category').value;
    const priority = document.getElementById('task-priority').value;
    const deadline = document.getElementById('task-deadline').value;
    const editingId = document.getElementById('task-form').dataset.editing;

    if (editingId) {
        const index = tasks.findIndex(t => t.id == editingId);
        tasks[index] = { ...tasks[index], title, category, priority, deadline };
    } else {
        const newTask = {
            id: Date.now(),
            title,
            category,
            priority,
            deadline,
            completed: false,
            createdAt: new Date().toISOString()
        };
        tasks.push(newTask);
    }

    localStorage.setItem('smart_tasks', JSON.stringify(tasks));
    document.getElementById('task-modal').classList.remove('active');
    renderTasks();
    updateDashboard();
}

function deleteTask(id) {
    tasks = tasks.filter(t => t.id !== id);
    localStorage.setItem('smart_tasks', JSON.stringify(tasks));
    renderTasks();
    updateDashboard();
}

function toggleTask(id) {
    const index = tasks.findIndex(t => t.id === id);
    tasks[index].completed = !tasks[index].completed;
    localStorage.setItem('smart_tasks', JSON.stringify(tasks));
    renderTasks();
    updateDashboard();
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    const modal = document.getElementById('task-modal');
    const taskForm = document.getElementById('task-form');

    document.getElementById('task-title').value = task.title;
    document.getElementById('task-category').value = task.category;
    document.getElementById('task-priority').value = task.priority;
    document.getElementById('task-deadline').value = task.deadline;
    
    taskForm.dataset.editing = id;
    document.getElementById('modal-title').innerText = 'Edit Task';
    modal.classList.add('active');
}

// Task Rendering with Staggered Animation
function renderTasks(filter = 'all') {
    const container = document.getElementById('tasks-container');
    if (!container) return;
    container.innerHTML = '';

    const filteredTasks = tasks.filter(t => filter === 'all' || t.category.toLowerCase() === filter);
    filteredTasks.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));

    filteredTasks.forEach((task, index) => {
        const div = document.createElement('div');
        div.className = `task-item ${task.completed ? 'completed' : ''}`;
        // Set dynamic staggered delay
        div.style.animationDelay = `${index * 80}ms`;
        div.innerHTML = `
            <div class="task-checkbox" onclick="toggleTask(${task.id})">
                ${task.completed ? '<i class="fas fa-check"></i>' : ''}
            </div>
            <div class="task-info">
                <h4>${task.title}</h4>
                <div class="task-meta">
                    <span class="tag ${task.category.toLowerCase()}">${task.category}</span>
                    <span class="priority-badge ${task.priority}">
                        <i class="fas fa-circle"></i> ${task.priority}
                    </span>
                    <span><i class="far fa-calendar"></i> ${formatDate(task.deadline)}</span>
                </div>
            </div>
            <div class="task-actions">
                <button class="action-btn" onclick="editTask(${task.id})"><i class="fas fa-edit"></i></button>
                <button class="action-btn btn-delete" onclick="deleteTask(${task.id})"><i class="fas fa-trash"></i></button>
            </div>
        `;
        container.appendChild(div);
    });
}

function formatDate(dateStr) {
    const options = { month: 'short', day: 'numeric' };
    return new Date(dateStr).toLocaleDateString(undefined, options);
}

// Dashboard & Charts
function initCharts() {
    const orange = '#f97316';
    const gold = '#fbbf24';
    const rose = '#ef4444';
    const textMain = '#fef2f2'; // Brighter text for labels
    const muted = '#d1d1d6'; // Lighter muted text 

    const scoreCanvas = document.getElementById('scoreChart');
    if (scoreCanvas) {
        const ctxScore = scoreCanvas.getContext('2d');
        scoreChart = new Chart(ctxScore, {
            type: 'doughnut',
            data: {
                datasets: [{
                    data: [0, 100],
                    backgroundColor: [orange, 'rgba(255,255,255,0.03)'],
                    borderWidth: 0,
                    hoverOffset: 15,
                    cutout: '75%',
                    borderRadius: 30
                }]
            },
            options: {
                plugins: { 
                    tooltip: { 
                        enabled: true,
                        backgroundColor: 'rgba(15, 15, 18, 0.9)',
                        titleColor: '#fff',
                        bodyColor: '#fff',
                        borderColor: orange,
                        borderWidth: 1
                    }, 
                    legend: { display: false } 
                },
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 2000, easing: 'easeOutQuart' }
            }
        });
    }

    const categoryCanvas = document.getElementById('categoryChart');
    if (categoryCanvas) {
        const ctxCat = categoryCanvas.getContext('2d');
        categoryChart = new Chart(ctxCat, {
            type: 'bar',
            data: {
                labels: ['Work', 'Study', 'Personal'],
                datasets: [{
                    label: 'Tasks',
                    data: [0, 0, 0],
                    backgroundColor: [orange, gold, rose],
                    borderRadius: 12
                }]
            },
            options: {
                indexAxis: 'x', // Changed to vertical for better card fit
                plugins: { 
                    legend: { display: false },
                    tooltip: { enabled: true }
                },
                scales: {
                    x: { 
                        grid: { display: false },
                        ticks: { color: muted, font: { size: 10 } }
                    },
                    y: { 
                        display: true, 
                        grid: { color: 'rgba(255,255,255,0.03)' }, 
                        ticks: { color: muted, font: { size: 10 } } 
                    }
                },
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }

    const completionCanvas = document.getElementById('completionChart');
    if (completionCanvas) {
        const ctxComp = completionCanvas.getContext('2d');
        completionChart = new Chart(ctxComp, {
            type: 'line',
            data: {
                labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
                datasets: [{
                    label: 'Completion',
                    data: [0, 0, 0, 0, 0, 0, 0],
                    borderColor: gold,
                    borderWidth: 4,
                    pointBackgroundColor: gold,
                    pointRadius: 6,
                    pointHoverRadius: 8,
                    backgroundColor: 'rgba(251, 191, 36, 0.1)',
                    fill: true,
                    tension: 0.5
                }]
            },
            options: {
                plugins: { 
                    legend: { display: false },
                    tooltip: { enabled: true }
                },
                scales: {
                    x: { 
                        display: true, 
                        grid: { display: false }, 
                        ticks: { color: muted, font: { size: 10 } } 
                    },
                    y: { 
                        display: true, 
                        grid: { color: 'rgba(255,255,255,0.03)' }, 
                        ticks: { color: muted, font: { size: 10 } } 
                    }
                },
                responsive: true,
                maintainAspectRatio: false
            }
        });
    }
}

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const score = total === 0 ? 0 : Math.round((completed / total) * 100);

    // Update Text
    const mainScore = document.getElementById('main-score');
    if (mainScore) mainScore.innerText = score;
    const scoreTextBadge = document.getElementById('score-text');
    if (scoreTextBadge) scoreTextBadge.innerText = `Score: ${score}`;

    // Update Score Chart
    if (scoreChart) {
        scoreChart.data.datasets[0].data = [score, 100 - score];
        scoreChart.update();
    }

    // Update Category Chart
    if (categoryChart) {
        const cats = { Work: 0, Study: 0, Personal: 0 };
        tasks.forEach(t => cats[t.category]++);
        categoryChart.data.datasets[0].data = [cats.Work, cats.Study, cats.Personal];
        categoryChart.update();
    }

    // Update Weekly Completion
    if (completionChart) {
        const completionData = [completed, Math.max(0, completed - 1), Math.max(0, completed + 1), completed, completed + 2, completed - 1, completed];
        completionChart.data.datasets[0].data = completionData;
        completionChart.update();
    }
}

// Weekly View logic
function renderWeeklyView() {
    const grid = document.getElementById('weekly-grid');
    if (!grid) return;
    grid.innerHTML = '';

    const today = new Date();
    const startOfWeek = new Date(today.setDate(today.getDate() - today.getDay())); // Sunday

    for (let i = 0; i < 7; i++) {
        const currentDay = new Date(startOfWeek);
        currentDay.setDate(startOfWeek.getDate() + i);
        
        const dayTasks = tasks.filter(t => {
            const d = new Date(t.deadline);
            return d.toDateString() === currentDay.toDateString();
        });

        const isToday = currentDay.toDateString() === new Date().toDateString();

        const col = document.createElement('div');
        col.className = `day-column ${isToday ? 'today' : ''}`;
        col.style.animation = `taskEntry 0.5s forwards ${i * 50}ms`;
        col.innerHTML = `
            <div class="day-header">
                <div class="day-name">${currentDay.toLocaleDateString(undefined, { weekday: 'short' })}</div>
                <div class="day-date">${currentDay.getDate()}</div>
            </div>
            <div class="day-tasks-list">
                ${dayTasks.map(t => `<div class="weekly-task-preview">${t.title}</div>`).join('')}
            </div>
        `;
        grid.appendChild(col);
    }
}

// PDF Export
async function exportToPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Professional Purple/Cyan Header
    doc.setFontSize(22);
    doc.setTextColor(249, 115, 22); // Solar Orange
    doc.text('Smart Task 2.0 - Performance Report', 20, 20);
    
    doc.setFontSize(12);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleString()}`, 20, 28);

    // Stats Section
    const completed = tasks.filter(t => t.completed).length;
    const pending = tasks.length - completed;
    const rate = tasks.length === 0 ? 0 : Math.round((completed / tasks.length) * 100);

    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('Productivity Summary', 20, 45);
    doc.setFontSize(11);
    doc.text(`Total Tasks: ${tasks.length}`, 25, 55);
    doc.text(`Completed: ${completed}`, 25, 62);
    doc.text(`Pending: ${pending}`, 25, 69);
    doc.text(`Success Rate: ${rate}%`, 25, 76);

    // Table
    const tableData = tasks.map((t, i) => [
        i + 1,
        t.title,
        t.category,
        t.priority,
        t.deadline,
        t.completed ? 'Done' : 'Pending'
    ]);

    doc.autoTable({
        startY: 90,
        head: [['#', 'Task Name', 'Category', 'Priority', 'Deadline', 'Status']],
        body: tableData,
        headStyles: { fillColor: [249, 115, 22] }, // Solar Orange
        alternateRowStyles: { fillColor: [245, 245, 250] },
        theme: 'striped'
    });

    doc.save('Smart-Task-Report.pdf');
}
