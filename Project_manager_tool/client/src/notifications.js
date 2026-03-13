// Notifications JavaScript
let notifications = [];
let unreadCount = 0;

// Initialize notifications
document.addEventListener('DOMContentLoaded', async () => {
  await loadNotifications();
  setupNotificationListeners();
});

// Load notifications
async function loadNotifications() {
  try {
    const data = await API.notifications.getAll();
    notifications = data.notifications;
    unreadCount = data.unreadCount;
    updateNotificationBadge();
    renderNotifications();
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

// Update notification badge
function updateNotificationBadge() {
  const badge = document.getElementById('notificationBadge');
  if (!badge) return;
  
  if (unreadCount > 0) {
    badge.textContent = unreadCount > 99 ? '99+' : unreadCount;
    badge.classList.remove('hidden');
  } else {
    badge.classList.add('hidden');
  }
}

// Render notifications
function renderNotifications() {
  const container = document.getElementById('notificationsList');
  if (!container) return;
  
  if (notifications.length === 0) {
    container.innerHTML = '<p class="no-notifications">No notifications</p>';
    return;
  }
  
  container.innerHTML = notifications.map(n => `
    <div class="notification-item ${n.read ? '' : 'unread'}" data-id="${n._id}">
      <img src="${n.sender?.avatar || 'https://ui-avatars.com/api/?name=U&background=random'}" class="avatar" alt="">
      <div class="notification-content">
        <p>${escapeHtml(n.message)}</p>
        <span class="time">${formatTimeAgo(new Date(n.createdAt))}</span>
      </div>
    </div>
  `).join('');
  
  // Add click handlers
  container.querySelectorAll('.notification-item').forEach(item => {
    item.addEventListener('click', async () => {
      const id = item.dataset.id;
      await markAsRead(id);
      
      // Navigate to task/project if applicable
      if (n.taskId) {
        window.location.href = `board.html?projectId=${n.projectId}`;
      }
    });
  });
}

// Mark notification as read
async function markAsRead(id) {
  try {
    await API.notifications.markAsRead(id);
    await loadNotifications();
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

// Mark all as read
if (document.getElementById('markAllRead')) {
  document.getElementById('markAllRead').addEventListener('click', async () => {
    try {
      await API.notifications.markAllAsRead();
      await loadNotifications();
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  });
}

// Setup notification dropdown
function setupNotificationListeners() {
  const btn = document.getElementById('notificationBtn');
  const dropdown = document.getElementById('notificationsDropdown');
  
  if (!btn || !dropdown) return;
  
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdown.classList.toggle('hidden');
  });
  
  document.addEventListener('click', (e) => {
    if (!dropdown.contains(e.target) && !btn.contains(e.target)) {
      dropdown.classList.add('hidden');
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
