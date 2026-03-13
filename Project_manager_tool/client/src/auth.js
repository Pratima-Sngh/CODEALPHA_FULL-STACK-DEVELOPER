// Check if user is already logged in
document.addEventListener('DOMContentLoaded', () => {
  if (API.isLoggedIn() && window.location.pathname.includes('index.html')) {
    window.location.href = 'dashboard.html';
  }
  
  if (!API.isLoggedIn() && !window.location.pathname.includes('index.html')) {
    API.redirectToLogin();
  }
});

// Tab switching
const tabBtns = document.querySelectorAll('.tab-btn');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    if (tab === 'login') {
      loginForm.classList.remove('hidden');
      registerForm.classList.add('hidden');
    } else {
      loginForm.classList.add('hidden');
      registerForm.classList.remove('hidden');
    }
  });
});

// Login form handler
const loginFormEl = document.getElementById('loginForm');
if (loginFormEl) {
  loginFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const errorEl = document.getElementById('loginError');
    
    errorEl.textContent = '';
    
    try {
      const data = await API.auth.login(email, password);
      API.saveAuth(data.token, data.user);
      window.location.href = 'dashboard.html';
    } catch (error) {
      errorEl.textContent = error.message;
    }
  });
}

// Register form handler
const registerFormEl = document.getElementById('registerForm');
if (registerFormEl) {
  registerFormEl.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const username = document.getElementById('registerUsername').value;
    const email = document.getElementById('registerEmail').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;
    const errorEl = document.getElementById('registerError');
    
    errorEl.textContent = '';
    
    if (password !== confirmPassword) {
      errorEl.textContent = 'Passwords do not match';
      return;
    }
    
    try {
      const data = await API.auth.register(username, email, password);
      API.saveAuth(data.token, data.user);
      window.location.href = 'dashboard.html';
    } catch (error) {
      errorEl.textContent = error.message;
    }
  });
}

// Logout handler (global)
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
  logoutBtn.addEventListener('click', async () => {
    try {
      await API.auth.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      API.clearAuth();
      window.location.href = 'index.html';
    }
  });
}

// Update user info in navbar
function updateUserInfo() {
  const user = API.getUser();
  const userAvatar = document.getElementById('userAvatar');
  const userName = document.getElementById('userName');
  
  if (user) {
    if (userAvatar) userAvatar.src = user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.username)}&background=random&color=fff`;
    if (userName) userName.textContent = user.username;
  }
}

// Initialize user info if on dashboard
if (document.getElementById('userAvatar') || document.getElementById('userName')) {
  updateUserInfo();
}
