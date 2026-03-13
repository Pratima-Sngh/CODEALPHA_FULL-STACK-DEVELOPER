/**
 * Authentication Module
 * Handles login, registration, and session management
 */

// DOM Elements
const authSection = document.getElementById('authSection');
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');

/**
 * Show authentication form (login or register)
 * @param {string} form - 'login' or 'register'
 */
function showAuthForm(form) {
    if (form === 'login') {
        document.getElementById('loginBox').style.display = 'block';
        document.getElementById('registerBox').style.display = 'none';
    } else {
        document.getElementById('loginBox').style.display = 'none';
        document.getElementById('registerBox').style.display = 'block';
    }
}

/**
 * Handle login form submission
 */
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('loginEmail').value;
        const password = document.getElementById('loginPassword').value;

        try {
            showToast('Logging in...', 'info');
            
            const userData = await userAPI.login({ email, password });
            
            // Save session
            saveUserSession(userData);
            
            // Clear form
            loginForm.reset();
            
            // Show main app
            showPage('home');
            
            showToast('Welcome back!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

/**
 * Handle register form submission
 */
if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const username = document.getElementById('registerUsername').value;
        const email = document.getElementById('registerEmail').value;
        const password = document.getElementById('registerPassword').value;

        try {
            showToast('Creating account...', 'info');
            
            const userData = await userAPI.register({ username, email, password });
            
            // Save session
            saveUserSession(userData);
            
            // Clear form
            registerForm.reset();
            
            // Show main app
            showPage('home');
            
            showToast('Account created successfully!', 'success');
        } catch (error) {
            showToast(error.message, 'error');
        }
    });
}

/**
 * Logout user
 */
function logout() {
    clearUserSession();
    showPage('login');
    showToast('Logged out successfully', 'success');
}

/**
 * Check if user is logged in
 * @returns {boolean}
 */
function isLoggedIn() {
    return !!getAuthToken();
}

/**
 * Check authentication and redirect if needed
 */
function checkAuth() {
    if (!isLoggedIn()) {
        showPage('login');
    }
}

// Check auth on page load
document.addEventListener('DOMContentLoaded', () => {
    if (isLoggedIn()) {
        showPage('home');
    } else {
        showPage('login');
    }
});
