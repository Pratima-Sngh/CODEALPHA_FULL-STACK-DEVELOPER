// Task JavaScript - Task Details and Comments
let currentTask = null;
let projectMembers = [];

// Get project ID from URL
const urlParams = new URLSearchParams(window.location.search);
const projectId = urlParams.get('projectId');

// Task Modal
const taskModal = document.getElementById('taskModal');
const taskForm = document.getElementById('taskForm');
const commentForm = document.getElementById('commentForm');

// Open task modal
export async function openTaskModal(taskId) {
  try {
    const data = await API.tasks.getById(taskId);
    currentTask = data.task;
    
    // Populate form
    document.getElementById('taskId').value = currentTask._id;
    document.getElementById('taskProjectId').value = currentTask.projectId;
    document.getElementById('taskTitle').value = currentTask.title;
    document.getElementById('taskDescription').value = currentTask.description || '';
    document.getElementById('taskPriority').value = currentTask.priority;
    document.getElementById('taskModalTitle').textContent = currentTask.title;
    
    // Due date
    const dueDateInput = document.getElementById('taskDueDate');
    if (currentTask.dueDate) {
      dueDateInput.value = currentTask.dueDate.split('T')[0];
    } else {
      dueDateInput.value = '';
    }
    
    // Render assignees
    renderAssignees();
    
    // Render checklist
    renderChecklist();
    
    // Load comments
    await loadComments();
    
    // Show modal
    taskModal.classList.remove('hidden');
  } catch (error) {
    console.error('Error loading task:', error);
    alert('Failed to load task');
  }
}

// Close task modal
if (document.getElementById('closeTaskModal')) {
  document.getElementById('closeTaskModal').addEventListener('click', () => {
    taskModal.classList.add('hidden');
    currentTask = null;
  });
}

if (taskModal) {
  taskModal.querySelector('.modal-backdrop').addEventListener('click', () => {
    taskModal.classList.add('hidden');
    currentTask = null;
  });
}

// Render assignees
function renderAssignees() {
  const container = document.getElementById('assigneesList');
  if (!container || !currentTask) return;
  
  container.innerHTML = (currentTask.assignees || []).map(a => `
    <div class="assignee-chip">
      <img src="${a.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(a.username || 'U')}`}" class="avatar" alt="">
      <span>${escapeHtml(a.username)}</span>
      <button type="button" class="assignee-remove" data-id="${a._id}">&times;</button>
    </div>
  `).join('');
  
  // Add remove handlers
  container.querySelectorAll('.assignee-remove').forEach(btn => {
    btn.addEventListener('click', async () => {
      const userId = btn.dataset.id;
      const newAssignees = currentTask.assignees
        .filter(a => a._id !== userId)
        .map(a => a._id);
      
      try {
        await API.tasks.assign(currentTask._id, newAssignees);
        await openTaskModal(currentTask._id);
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

// Render checklist
function renderChecklist() {
  const container = document.getElementById('checklist');
  if (!container || !currentTask) return;
  
  container.innerHTML = (currentTask.checklist || []).map((item, index) => `
    <div class="checklist-item ${item.completed ? 'completed' : ''}">
      <input type="checkbox" ${item.completed ? 'checked' : ''} data-index="${index}">
      <span>${escapeHtml(item.text)}</span>
    </div>
  `).join('');
  
  // Add change handlers
  container.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
    checkbox.addEventListener('change', async () => {
      const index = parseInt(checkbox.dataset.index);
      currentTask.checklist[index].completed = checkbox.checked;
      
      try {
        await API.tasks.update(currentTask._id, {
          checklist: currentTask.checklist
        });
        renderChecklist();
      } catch (error) {
        alert(error.message);
      }
    });
  });
}

// Add checklist item
if (document.getElementById('addChecklistItem')) {
  document.getElementById('addChecklistItem').addEventListener('click', async () => {
    const input = document.getElementById('newChecklistItem');
    const text = input.value.trim();
    
    if (!text || !currentTask) return;
    
    currentTask.checklist = currentTask.checklist || [];
    currentTask.checklist.push({ text, completed: false });
    
    try {
      await API.tasks.update(currentTask._id, {
        checklist: currentTask.checklist
      });
      input.value = '';
      renderChecklist();
    } catch (error) {
      alert(error.message);
    }
  });
}

// Save task
if (taskForm) {
  taskForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const taskId = document.getElementById('taskId').value;
    const updates = {
      title: document.getElementById('taskTitle').value,
      description: document.getElementById('taskDescription').value,
      priority: document.getElementById('taskPriority').value,
      dueDate: document.getElementById('taskDueDate').value || null
    };
    
    try {
      await API.tasks.update(taskId, updates);
      alert('Task saved!');
      taskModal.classList.add('hidden');
      
      // Reload board
      if (typeof loadTasks === 'function') {
        loadTasks();
      }
    } catch (error) {
      alert(error.message);
    }
  });
}

// Delete task
if (document.getElementById('deleteTaskBtn')) {
  document.getElementById('deleteTaskBtn').addEventListener('click', async () => {
    if (!currentTask) return;
    
    if (confirm('Are you sure you want to delete this task?')) {
      try {
        await API.tasks.delete(currentTask._id);
        taskModal.classList.add('hidden');
        
        // Reload board
        if (typeof loadTasks === 'function') {
          loadTasks();
        }
      } catch (error) {
        alert(error.message);
      }
    }
  });
}

// Comments
async function loadComments() {
  if (!currentTask) return;
  
  try {
    const data = await API.comments.getByTask(currentTask._id);
    renderComments(data.comments);
  } catch (error) {
    console.error('Error loading comments:', error);
  }
}

function renderComments(comments) {
  const container = document.getElementById('commentsList');
  if (!container) return;
  
  if (comments.length === 0) {
    container.innerHTML = '<p class="no-notifications">No comments yet</p>';
    return;
  }
  
  container.innerHTML = comments.map(comment => `
    <div class="comment-item" data-id="${comment._id}">
      <div class="comment-header">
        <img src="${comment.author?.avatar || ''}" class="avatar" alt="">
        <span class="author">${escapeHtml(comment.author?.username || 'Unknown')}</span>
        <span class="time">${formatTimeAgo(new Date(comment.createdAt))}</span>
      </div>
      <div class="comment-content">${escapeHtml(comment.content)}</div>
    </div>
  `).join('');
}

// Add comment
if (commentForm) {
  commentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const input = document.getElementById('commentInput');
    const content = input.value.trim();
    
    if (!content || !currentTask) return;
    
    try {
      await API.comments.create(currentTask._id, content);
      input.value = '';
      await loadComments();
    } catch (error) {
      alert(error.message);
    }
  });
}

// Utility function
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function formatTimeAgo(date) {
  const now = new Date();
  const diff = now - date;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  
  return date.toLocaleDateString();
}

// Export for board.js
window.openTaskModal = openTaskModal;
