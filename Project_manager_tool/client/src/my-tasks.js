// My Tasks JavaScript
let myTasks = [];

// Initialize
document.addEventListener('DOMContentLoaded', async () => {
  if (!API.isLoggedIn()) {
    API.redirectToLogin();
    return;
  }

  updateUserInfo();
  await loadTasks();
  setupFilters();
});

// Update user info
function updateUserInfo() {
  const user = API.getUser();
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  
  if (user) {
    if (userAvatar) userAvatar.src = user.avatar;
    if (userName) userName.textContent = user.username;
  }
}

// Load tasks
async function loadTasks() {
  try {
    const status = document.getElementById('statusFilter')?.value || '';
    const priority = document.getElementById('priorityFilter')?.value || '';
    
    const filters = {};
    if (status) filters.status = status;
    if (priority) filters.priority = priority;
    
    const data = await API.tasks.getMyTasks(filters);
    myTasks = data.tasks;
    renderTasks();
  } catch (error) {
    console.error('Error loading tasks:', error);
  }
}

// Render tasks
function renderTasks() {
  const container = document.getElementById('myTasksList');
  const emptyState = document.getElementById('emptyState');
  
  if (!container) return;
  
  if (myTasks.length === 0) {
    container.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }
  
  if (emptyState) emptyState.classList.add('hidden');
  
  container.innerHTML = myTasks.map(task => {
    const dueDate = task.dueDate ? new Date(task.dueDate) : null;
    const isOverdue = dueDate && dueDate < new Date() && task.status !== 'done';
    
    return `
      <div class="my-task-card" data-id="${task._id}">
        <div class="my-task-info">
          <h3>
          <span class="project">${escapeHtml(task.projectId?.title || 'Unknown Project')}</span>
        </div>
        <div class="my-task-meta">
          <span class="task-priority ${task.priority}">${task.priority}</span>
          <span class="my-task-status ${task.status}">${formatStatus(task.status)}</span>
          ${dueDate ? `<span class="task-due-date ${isOverdue ? 'overdue' : ''}">${formatDate(dueDate)}</span>` : ''}
          <div class="task-assignees">
            ${(task.assignees || []).slice(0, 3).map(a => `
              <img src="${a.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(a.username || 'U')}`}" 
                   class="avatar" 
                   title="${a.username}">
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }).join('');
  
  // Add click handlers
  container.querySelectorAll('.my-task-card').forEach(card => {
    card.addEventListener('click', () => {
      const taskId = card.dataset.id;
      const projectId = myTasks.find(t => t._id === taskId)?.projectId?._id;
      if (projectId) {
        window.location.href = `board.html?projectId=${projectId}`;
      }
    });
  });
}

// Setup filters
function setupFilters() {
  const statusFilter = document.getElementById('statusFilter');
  const priorityFilter = document.getElementById('priorityFilter');
  
  if (statusFilter) {
    statusFilter.addEventListener('change', loadTasks);
  }
  
  if (priorityFilter) {
    priorityFilter.addEventListener('change', loadTasks);
  }
}

// Utility functions
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatStatus(status) {
  const statusMap = {
    todo: 'To Do',
    inprogress: 'In Progress',
    inreview: 'In Review',
    done: 'Done'
  };
  return statusMap[status] || status;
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
