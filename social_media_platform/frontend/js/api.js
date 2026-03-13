/**
 * API Utility
 * Handles all HTTP requests to the backend
 */

const API_BASE_URL = 'http://localhost:3000/api';

/**
 * Get authentication token from localStorage
 * @returns {string|null} Auth token
 */
const getAuthToken = () => {
    return localStorage.getItem('token');
};

/**
 * Get current user data from localStorage
 * @returns {object|null} User data
 */
const getCurrentUser = () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
};

/**
 * Save user data and token to localStorage
 * @param {object} userData - User data from API
 */
const saveUserSession = (userData) => {
    localStorage.setItem('token', userData.token);
    localStorage.setItem('user', JSON.stringify(userData));
};

/**
 * Clear user session from localStorage
 */
const clearUserSession = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
};

/**
 * Make API request with authentication
 * @param {string} endpoint - API endpoint
 * @param {object} options - Fetch options
 * @returns {Promise} Response
 */
const apiRequest = async (endpoint, options = {}) => {
    const token = getAuthToken();
    
    const headers = {
        'Content-Type': 'application/json',
        ...(token && { 'Authorization': `Bearer ${token}` }),
        ...options.headers
    };

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || 'Something went wrong');
    }

    return data;
};

/**
 * User API endpoints
 */
const userAPI = {
    // Register new user
    register: (userData) => {
        return apiRequest('/users/register', {
            method: 'POST',
            body: JSON.stringify(userData)
        });
    },

    // Login user
    login: (credentials) => {
        return apiRequest('/users/login', {
            method: 'POST',
            body: JSON.stringify(credentials)
        });
    },

    // Get current user profile
    getProfile: () => {
        return apiRequest('/users/profile');
    },

    // Update current user profile
    updateProfile: (userData) => {
        return apiRequest('/users/profile', {
            method: 'PUT',
            body: JSON.stringify(userData)
        });
    },

    // Get user by ID
    getUserById: (userId) => {
        return apiRequest(`/users/${userId}`);
    },

    // Get all users
    getAllUsers: () => {
        return apiRequest('/users');
    },

    // Follow user
    followUser: (userId) => {
        return apiRequest(`/users/follow/${userId}`, {
            method: 'POST'
        });
    },

    // Unfollow user
    unfollowUser: (userId) => {
        return apiRequest(`/users/unfollow/${userId}`, {
            method: 'POST'
        });
    }
};

/**
 * Post API endpoints
 */
const postAPI = {
    // Create new post
    create: (postData) => {
        return apiRequest('/posts', {
            method: 'POST',
            body: JSON.stringify(postData)
        });
    },

    // Get all posts (feed)
    getAll: () => {
        return apiRequest('/posts');
    },

    // Get feed (posts from followed users)
    getFeed: () => {
        return apiRequest('/posts/feed');
    },

    // Get posts by user
    getUserPosts: (userId) => {
        return apiRequest(`/posts/user/${userId}`);
    },

    // Get single post
    getPostById: (postId) => {
        return apiRequest(`/posts/${postId}`);
    },

    // Update post
    update: (postId, postData) => {
        return apiRequest(`/posts/${postId}`, {
            method: 'PUT',
            body: JSON.stringify(postData)
        });
    },

    // Delete post
    delete: (postId) => {
        return apiRequest(`/posts/${postId}`, {
            method: 'DELETE'
        });
    },

    // Like post
    like: (postId) => {
        return apiRequest(`/posts/${postId}/like`, {
            method: 'PUT'
        });
    },

    // Unlike post
    unlike: (postId) => {
        return apiRequest(`/posts/${postId}/unlike`, {
            method: 'PUT'
        });
    }
};

/**
 * Comment API endpoints
 */
const commentAPI = {
    // Create comment
    create: (commentData) => {
        return apiRequest('/comments', {
            method: 'POST',
            body: JSON.stringify(commentData)
        });
    },

    // Get comments for post
    getPostComments: (postId) => {
        return apiRequest(`/comments/post/${postId}`);
    },

    // Update comment
    update: (commentId, commentData) => {
        return apiRequest(`/comments/${commentId}`, {
            method: 'PUT',
            body: JSON.stringify(commentData)
        });
    },

    // Delete comment
    delete: (commentId) => {
        return apiRequest(`/comments/${commentId}`, {
            method: 'DELETE'
        });
    }
};
