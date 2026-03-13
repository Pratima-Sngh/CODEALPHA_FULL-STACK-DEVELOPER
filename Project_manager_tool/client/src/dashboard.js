// Dashboard JavaScript
let currentUser = null;
let projects = [];

// Initialize dashboard
document.addEventListener('DOMContentLoaded', async () => {
  if (!API.isLoggedIn()) {
    API.redirectToLogin();
    return;
  }

  currentUser = API.getUser();
  updateUserInfo();
  await loadProjects();
});

// Update user info in navbar
function updateUserInfo() {
  const user = API.getUser();
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  
  if (user) {
    if (userAvatar) userAvatar.src = user.avatar;
    if (userName) userName.textContent = user.username;
  }
}

// Load projects
async function loadProjects() {
  try {
    const data = await API.projects.getAll();
    projects = data.projects;
    renderProjects();
  } catch (error) {
    console.error('Error loading projects:', error);
    alert('Failed to load projects');
  }
}

// Render projects
function renderProjects() {
  const grid = document.getElementById('projectsGrid');
  const emptyState = document.getElementById('emptyState');
  
  if (!grid) return;
  
  if (projects.length === 0) {
    grid.innerHTML = '';
    if (emptyState) emptyState.classList.remove('hidden');
    return;
  }
  
  if (emptyState) emptyState.classList.add('hidden');
  
  grid.innerHTML = projects.map(project => {
    const members = project.members || [];
    const displayMembers = members.slice(0, 4);
    const extraCount = members.length > 4 ? members.length - 4 : 0;
    
    return `
      <div class="project-card" data-id="${project._id}">
        <div class="project-card-header">
          <h3>${escapeHtml(project.title)}</h3>
          <div class="project-card-actions">
            <button class="edit-project" title="Edit">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
              </svg>
            </button>
          </div>
        </div>
        <p>${escapeHtml(project.description || 'No description')}</p>
        <div class="project-card-members">
          ${displayMembers.map(m => `
            <img src="${m.user?.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(m.user?.username || 'U')}`}" 
                 class="avatar" 
                 title="${m.user?.username} (${m.role})">
          `).join('')}
          ${extraCount > 0 ? `<span class="more">+${extraCount}</span>` : ''}
        </div>
      </div>
    `;
  }).join('');
  
  // Add click handlers
  grid.querySelectorAll('.project-card').forEach(card => {
    card.addEventListener('click', (e) => {
      if (!e.target.closest('.project-card-actions')) {
        const projectId = card.dataset.id;
        window.location.href = `board.html?projectId=${projectId}`;
      }
    });
  });
  
  grid.querySelectorAll('.edit-project').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const card = btn.closest('.project-card');
      const projectId = card.dataset.id;
      openEditModal(projectId);
    });
  });
}

// New Project Modal
const newProjectBtn = document.getElementById('newProjectBtn');
const emptyNewProjectBtn = document.getElementById('emptyNewProjectBtn');
const newProjectModal = document.getElementById('newProjectModal');
const newProjectForm = document.getElementById('newProjectForm');

if (newProjectBtn) {
  newProjectBtn.addEventListener('click', () => newProjectModal.classList.remove('hidden'));
}

if (emptyNewProjectBtn) {
  emptyNewProjectBtn.addEventListener('click', () => newProjectModal.classList.remove('hidden'));
}

if (document.getElementById('closeProjectModal')) {
  document.getElementById('closeProjectModal').addEventListener('click', () => newProjectModal.classList.add('hidden'));
}

if (document.getElementById('cancelProjectBtn')) {
  document.getElementById('cancelProjectBtn').addEventListener('click', () => newProjectModal.classList.add('hidden'));
}

if (newProjectModal) {
  newProjectModal.querySelector('.modal-backdrop').addEventListener('click', () => newProjectModal.classList.add('hidden'));
}

if (newProjectForm) {
  newProjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const title = document.getElementById('projectTitle').value;
    const description = document.getElementById('projectDescription').value;
    
    try {
      await API.projects.create(title, description);
      newProjectModal.classList.add('hidden');
      newProjectForm.reset();
      await loadProjects();
    } catch (error) {
      alert(error.message);
    }
  });
}

// Edit Project Modal
const editProjectModal = document.getElementById('editProjectModal');
const editProjectForm = document.getElementById('editProjectForm');

function openEditModal(projectId) {
  const project = projects.find(p => p._id === projectId);
  if (!project) return;
  
  document.getElementById('editProjectId').value = projectId;
  document.getElementById('editProjectTitle').value = project.title;
  document.getElementById('editProjectDescription').value = project.description || '';
  
  editProjectModal.classList.remove('hidden');
}

if (document.getElementById('closeEditModal')) {
  document.getElementById('closeEditModal').addEventListener('click', () => editProjectModal.classList.add('hidden'));
}

if (editProjectModal) {
  editProjectModal.querySelector('.modal-backdrop').addEventListener('click', () => editProjectModal.classList.add('hidden'));
}

if (editProjectForm) {
  editProjectForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const projectId = document.getElementById('editProjectId').value;
    const title = document.getElementById('editProjectTitle').value;
    const description = document.getElementById('editProjectDescription').value;
    
    try {
      await API.projects.update(projectId, { title, description });
      editProjectModal.classList.add('hidden');
      await loadProjects();
    } catch (error) {
      alert(error.message);
    }
  });
}

if (document.getElementById('deleteProjectBtn')) {
  document.getElementById('deleteProjectBtn').addEventListener('click', async () => {
    const projectId = document.getElementById('editProjectId').value;
    
    if (confirm('Are you sure you want to delete this project? All tasks will be deleted.')) {
      try {
        await API.projects.delete(projectId);
        editProjectModal.classList.add('hidden');
        await loadProjects();
      } catch (error) {
        alert(error.message);
      }
    }
  });
}

// Invite Modal
const inviteModal = document.getElementById('inviteModal');
const inviteForm = document.getElementById('inviteForm');
const inviteProjectId = document.getElementById('inviteProjectId');

function openInviteModal(projectId) {
  const project = projects.find(p => p._id === projectId);
  if (!project) return;
  
  inviteProjectId.value = projectId;
  document.getElementById('inviteEmail').value = '';
  document.getElementById('inviteRole').value = 'member';
  
  // Show current members
  const membersList = document.getElementById('membersList');
  membersList.innerHTML = (project.members || []).map(m => `
    <div class="member-item">
      <img src="${m.user?.avatar || ''}" class="avatar" alt="">
      <div class="member-info">
        <div class="name">${escapeHtml(m.user?.username || 'Unknown')}</div>
        <div class="role">${m.role}</div>
      </div>
    </div>
  `).join('');
  
  inviteModal.classList.remove('hidden');
}

if (document.getElementById('closeInviteModal')) {
  document.getElementById('closeInviteModal').addEventListener('click', () => inviteModal.classList.add('hidden'));
}

if (document.getElementById('cancelInviteBtn')) {
  document.getElementById('cancelInviteBtn').addEventListener('click', () => inviteModal.classList.add('hidden'));
}

if (inviteModal) {
  inviteModal.querySelector('.modal-backdrop').addEventListener('click', () => inviteModal.classList.add('hidden'));
}

if (inviteForm) {
  inviteForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const projectId = inviteProjectId.value;
    const email = document.getElementById('inviteEmail').value;
    const role = document.getElementById('inviteRole').value;
    
    try {
      await API.projects.invite(projectId, email, role);
      inviteModal.classList.add('hidden');
      await loadProjects();
    } catch (error) {
      alert(error.message);
    }
  });
}

// Utility function to escape HTML
function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
