// Board JavaScript - Kanban Board with Drag & Drop
let currentProject = null;
let tasks = [];
let projectId = null;

// Get project ID from URL
const urlParams = new URLSearchParams(window.location.search);
projectId = urlParams.get('projectId');

if (!projectId) {
  window.location.href = 'dashboard.html';
}

// Initialize board
document.addEventListener('DOMContentLoaded', async () => {
  if (!API.isLoggedIn()) {
    API.redirectToLogin();
    return;
  }

  updateUserInfo();
  await loadProject();
  await loadTasks();
  setupDragAndDrop();
});

// Update user info
function updateUserInfo() {
  const user = API.getUser();
  const userAvatar = document.getElementById('userAvatar');
  
  if (user && userAvatar) {
    userAvatar.src = user.avatar;
  }
}

// Load project details
async function loadProject() {
  try {
    const data = await API.projects.getById(projectId);
    currentProject = data.project;
    document.getElementById('projectTitle').textContent = currentProject.title;
  } catch (error) {
    console.error('Error loading project:', error);
    alert('Failed to load project');
    window.location.href = 'dashboard.html';
  }
}

// Load tasks
async function loadTasks() {
  try {
    const data = await API.tasks.getByProject(projectId);
    tasks = data.tasks;
    renderTasks();
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

// Render tasks in columns
function renderTasks() {
  const columns = {
    todo: document.getElementById('todoColumn'),
    inprogress: document.getElementById('inprogressColumn'),
    inreview: document.getElementById('inreviewColumn'),
    done: document.getElementById('doneColumn')
  };
  
  const counts = {
    todo: 0,
    inprogress: 0,
    inreview: 0,
    done: 0
  };
  
  // Clear columns
  Object.values(columns).forEach(col => {
    if (col) col.innerHTML = '';
  });
  
  // Render tasks
  tasks.forEach(task => {
    const status = task.status || 'todo';
    counts[status]++;
    
    const card = createTaskCard(task);
    if (columns[status]) {
      columns[status].appendChild(card);
    }
  });
  
  // Update counts
  document.getElementById('todoCount').textContent = counts.todo;
  document.getElementById('inprogressCount').textContent = counts.inprogress;
  document.getElementById('inreviewCount').textContent = counts.inreview;
  document.getElementById('doneCount').textContent = counts.done;
}

// Create task card element
function createTaskCard(task) {
  const card = document.createElement('div');
  card.className = 'task-card';
  card.draggable = true;
  card.dataset.taskId = task._id;
  
  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const isOverdue = dueDate && dueDate < new Date() && task.status !== 'done';
  
  card.innerHTML = `
    <div class="task-card-title">${escapeHtml(task.title)}</div>
    <div class="task-card-meta">
      <span class="task-priority ${task.priority}">${task.priority}</span>
      ${dueDate ? `<span class="task-due-date ${isOverdue ? 'overdue' : ''}">${formatDate(dueDate)}</span>` : ''}
      ${task.assignees && task.assignees.length > 0 ? `
        <div class="task-assignees">
          ${task.assignees.slice(0, 3).map(a => `
            <img src="${a.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(a.username || 'U')}`}" class="avatar" title="${a.username}">
          `).join('')}
        </div>
      ` : ''}
    </div>
  `;
  
  // Click to open task modal
  card.addEventListener('click', () => openTaskModal(task._id));
  
  // Drag events
  card.addEventListener('dragstart', handleDragStart);
  card.addEventListener('dragend', handleDragEnd);
  
  return card;
}

// Drag and Drop
let draggedTask = null;

function setupDragAndDrop() {
  const columns = document.querySelectorAll('.column-content');
  
  columns.forEach(column => {
    column.addEventListener('dragover', handleDragOver);
    column.addEventListener('dragenter', handleDragEnter);
    column.addEventListener('dragleave', handleDragLeave);
    column.addEventListener('drop', handleDrop);
  });
}

function handleDragStart(e) {
  draggedTask = e.target;
  e.target.classList.add('dragging');
  e.dataTransfer.effectAllowed = 'move';
}

function handleDragEnd(e) {
  e.target.classList.remove('dragging');
  draggedTask = null;
  
  // Remove drag-over class from all columns
  document.querySelectorAll('.column-content').forEach(col => {
    col.classList.remove('drag-over');
  });
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = 'move';
}

function handleDragEnter(e) {
  e.preventDefault();
  e.currentTarget.classList.add('drag-over');
}

function handleDragLeave(e) {
  e.currentTarget.classList.remove('drag-over');
}

async function handleDrop(e) {
  e.preventDefault();
  e.currentTarget.classList.remove('drag-over');
  
  if (!draggedTask) return;
  
  const taskId = draggedTask.dataset.taskId;
  const newStatus = e.currentTarget.closest('.board-column').dataset.status;
  
  const task = tasks.find(t => t._id === taskId);
  if (!task || task.status === newStatus) return;
  
  // Update task status
  try {
    await API.tasks.updateStatus(taskId, newStatus);
    await loadTasks();
  } catch (error) {
    console.error('Error updating task status:', error);
    alert('Failed to move task');
  }
}

// New Task Modal
const addTaskBtns = document.querySelectorAll('.add-task-btn');
const newTaskModal = document.getElementById('newTaskModal');
const newTaskForm = document.getElementById('newTaskForm');

addTaskBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const status = btn.dataset.status;
    document.getElementById('newTaskStatus').value = status;
    document.getElementById('newTaskTitle').value = '';
    document.getElementById('newTaskDescription').value = '';
    document.getElementById('newTaskPriority').value = 'medium';
    newTaskModal.classList.remove('hidden');
  });
});

if (document.getElementById('closeNewTaskModal')) {
  document.getElementById('closeNewTaskModal').addEventListener('click', () => newTaskModal.classList.add('hidden'));
}

if (document.getElementById('cancelNewTaskBtn')) {
  document.getElementById('cancelNewTaskBtn').addEventListener('click', () => newTaskModal.classList.add('hidden'));
}

if (newTaskModal) {
  newTaskModal.querySelector('.modal-backdrop').addEventListener('click', () => newTaskModal.classList.add('hidden'));
}

if (newTaskForm) {
  newTaskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('newTaskTitle').value;
    const description = document.getElementById('newTaskDescription').value;
    const priority = document.getElementById('newTaskPriority').value;
    const status = document.getElementById('newTaskStatus').value;
    
    try {
      await API.tasks.create(projectId, {
        title,
        description,
        priority,
        status
      });
      newTaskModal.classList.add('hidden');
      newTaskForm.reset();
      await loadTasks();
    } catch (error) {
      alert(error.message);
    }
  });
}

// Invite button
const inviteMemberBtn = document.getElementById('inviteMemberBtn');
if (inviteMemberBtn) {
  inviteMemberBtn.addEventListener('click', () => {
    const email = prompt('Enter member email:');
    if (email) {
      const role = prompt('Enter role (member/admin):', 'member');
      if (role) {
        API.projects.invite(projectId, email, role)
          .then(() => alert('Invitation sent!'))
          .catch(err => alert(err.message));
      }
    }
  });
}

// Utility functions
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatDate(date) {
  const now = new Date();
  const diff = date - now;
  const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
  
  if (days < 0) return `${Math.abs(days)}d overdue`;
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 7) return `${days}d`;
  
  return date.toLocaleDateString();
}

// Make openTaskModal available globally for task.js
window.openTaskModal = async function(taskId) {
  const { openTaskModal: openModal } = await import('./task.js');
  openModal(taskId);
};
