// API Configuration
const API_BASE_URL = 'http://localhost:5001/api';

// Get token from localStorage
function getToken() {
  return localStorage.getItem('token');
}

// Get user from localStorage
function getUser() {
  const user = localStorage.getItem('user');
  return user ? JSON.parse(user) : null;
}

// Save auth data
function saveAuth(token, user) {
  localStorage.setItem('token', token);
  localStorage.setItem('user', JSON.stringify(user));
}

// Clear auth data
function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// Check if user is logged in
function isLoggedIn() {
  return !!getToken();
}

// Redirect to login
function redirectToLogin() {
  clearAuth();
  window.location.href = 'index.html';
}

// API Request wrapper
async function apiRequest(endpoint, options = {}) {
  const token = getToken();
  
  const config = {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers
    }
  };

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API Error:', error);
    throw error;
  }
}

// Auth API
const authAPI = {
  register: (username, email, password) => 
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    }),

  login: (email, password) => 
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  getMe: () => 
    apiRequest('/auth/me'),

  updateProfile: (updates) => 
    apiRequest('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    }),

  logout: () => 
    apiRequest('/auth/logout', { method: 'POST' })
};

// Projects API
const projectsAPI = {
  getAll: () => 
    apiRequest('/projects'),

  getById: (id) => 
    apiRequest(`/projects/${id}`),

  create: (title, description) => 
    apiRequest('/projects', {
      method: 'POST',
      body: JSON.stringify({ title, description })
    }),

  update: (id, updates) => 
    apiRequest(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    }),

  delete: (id) => 
    apiRequest(`/projects/${id}`, { method: 'DELETE' }),

  invite: (projectId, email, role) => 
    apiRequest(`/projects/${projectId}/invite`, {
      method: 'POST',
      body: JSON.stringify({ email, role })
    }),

  removeMember: (projectId, memberId) => 
    apiRequest(`/projects/${projectId}/members/${memberId}`, { method: 'DELETE' })
};

// Tasks API
const tasksAPI = {
  getByProject: (projectId, filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/tasks/project/${projectId}${params ? `?${params}` : ''}`);
  },

  getMyTasks: (filters = {}) => {
    const params = new URLSearchParams(filters).toString();
    return apiRequest(`/tasks/my-tasks${params ? `?${params}` : ''}`);
  },

  getById: (taskId) => 
    apiRequest(`/tasks/${taskId}`),

  create: (projectId, taskData) => 
    apiRequest(`/tasks/project/${projectId}`, {
      method: 'POST',
      body: JSON.stringify(taskData)
    }),

  update: (taskId, updates) => 
    apiRequest(`/tasks/${taskId}`, {
      method: 'PUT',
      body: JSON.stringify(updates)
    }),

  updateStatus: (taskId, status) => 
    apiRequest(`/tasks/${taskId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    }),

  delete: (taskId) => 
    apiRequest(`/tasks/${taskId}`, { method: 'DELETE' }),

  assign: (taskId, assignees) => 
    apiRequest(`/tasks/${taskId}/assign`, {
      method: 'PATCH',
      body: JSON.stringify({ assignees })
    })
};

// Comments API
const commentsAPI = {
  getByTask: (taskId) => 
    apiRequest(`/comments/task/${taskId}`),

  create: (taskId, content) => 
    apiRequest(`/comments/task/${taskId}`, {
      method: 'POST',
      body: JSON.stringify({ content })
    }),

  update: (commentId, content) => 
    apiRequest(`/comments/${commentId}`, {
      method: 'PUT',
      body: JSON.stringify({ content })
    }),

  delete: (commentId) => 
    apiRequest(`/comments/${commentId}`, { method: 'DELETE' })
};

// Notifications API
const notificationsAPI = {
  getAll: (unreadOnly = false) => 
    apiRequest(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),

  getUnreadCount: () => 
    apiRequest('/notifications/unread-count'),

  markAsRead: (id) => 
    apiRequest(`/notifications/${id}/read`, { method: 'PATCH' }),

  markAllAsRead: () => 
    apiRequest('/notifications/read-all', { method: 'PATCH' }),

  delete: (id) => 
    apiRequest(`/notifications/${id}`, { method: 'DELETE' })
};

// Export for use in other files
window.API = {
  auth: authAPI,
  projects: projectsAPI,
  tasks: tasksAPI,
  comments: commentsAPI,
  notifications: notificationsAPI,
  getToken,
  getUser,
  saveAuth,
  clearAuth,
  isLoggedIn,
  redirectToLogin
};
