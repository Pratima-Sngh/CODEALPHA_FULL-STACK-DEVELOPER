/**
 * Main Application Module
 * Handles UI logic, navigation, and user interactions
 */

// Global variables
let currentUser = null;
let viewedUserId = null;
let currentPostImage = null;

/**
 * Show toast notification
 * @param {string} message - Message to display
 * @param {string} type - 'success', 'error', or 'info'
 */
function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.className = `toast ${type} show`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

/**
 * Show specific page
 * @param {string} page - Page name ('login', 'home', 'explore', 'profile')
 */
function showPage(page) {
    // Hide all sections
    document.getElementById('authSection').style.display = 'none';
    document.getElementById('homePage').style.display = 'none';
    document.getElementById('explorePage').style.display = 'none';
    document.getElementById('profilePage').style.display = 'none';
    document.getElementById('otherProfilePage').style.display = 'none';
    
    // Remove active class from nav links
    document.querySelectorAll('.nav-link').forEach(link => {
        link.classList.remove('active');
    });

    if (page === 'login') {
        document.getElementById('authSection').style.display = 'flex';
    } else if (page === 'home') {
        if (!isLoggedIn()) {
            showPage('login');
            return;
        }
        document.getElementById('homePage').style.display = 'block';
        document.getElementById('navHome').classList.add('active');
        loadFeed();
    } else if (page === 'explore') {
        if (!isLoggedIn()) {
            showPage('login');
            return;
        }
        document.getElementById('explorePage').style.display = 'block';
        document.getElementById('navExplore').classList.add('active');
        loadAllPosts();
    } else if (page === 'profile') {
        if (!isLoggedIn()) {
            showPage('login');
            return;
        }
        document.getElementById('profilePage').style.display = 'block';
        document.getElementById('navProfile').classList.add('active');
        loadProfile();
    }
}

/**
 * Toggle mobile menu
 */
function toggleMobileMenu() {
    document.getElementById('navLinks').classList.toggle('active');
}

/**
 * Format relative time
 * @param {Date} date - Date to format
 * @returns {string} Formatted time
 */
function formatTimeAgo(date) {
    const now = new Date();
    const postDate = new Date(date);
    const seconds = Math.floor((now - postDate) / 1000);
    
    if (seconds < 60) return 'Just now';
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
    
    return postDate.toLocaleDateString();
}

/**
 * Load user session
 */
async function loadUserSession() {
    currentUser = getCurrentUser();
    if (currentUser) {
        try {
            const freshUser = await userAPI.getProfile();
            localStorage.setItem('user', JSON.stringify(freshUser));
            currentUser = freshUser;
            updateUserAvatar();
        } catch (error) {
            console.error('Error refreshing user:', error);
        }
    }
}

/**
 * Update user avatar in UI
 */
function updateUserAvatar() {
    const avatars = document.querySelectorAll('#currentUserAvatar');
    avatars.forEach(avatar => {
        avatar.src = currentUser?.profilePicture || 'images/default-avatar.png';
    });
}

/**
 * Load feed (posts from followed users)
 */
async function loadFeed() {
    const feedContainer = document.getElementById('feedPosts');
    feedContainer.innerHTML = '<div class="loading"></div>';
    
    try {
        await loadUserSession();
        
        const posts = await postAPI.getFeed();
        
        if (posts.length === 0) {
            feedContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-rss"></i>
                    <h3>Your feed is empty</h3>
                    <p>Follow other users to see their posts here!</p>
                </div>
            `;
        } else {
            feedContainer.innerHTML = posts.map(post => createPostCard(post)).join('');
        }
        
        // Load suggested users
        loadSuggestedUsers();
    } catch (error) {
        feedContainer.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-exclamation-circle"></i>
                <p>Error loading feed: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Load all posts (explore page)
 */
async function loadAllPosts() {
    const exploreContainer = document.getElementById('explorePosts');
    exploreContainer.innerHTML = '<div class="loading"></div>';
    
    try {
        const posts = await postAPI.getAll();
        
        if (posts.length === 0) {
            exploreContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-post"></i>
                    <h3>No posts yet</h3>
                    <p>Be the first to create a post!</p>
                </div>
            `;
        } else {
            exploreContainer.innerHTML = posts.map(post => createPostCard(post)).join('');
        }
    } catch (error) {
        exploreContainer.innerHTML = `
            <div class="empty-state">
                <p>Error loading posts: ${error.message}</p>
            </div>
        `;
    }
}

/**
 * Create post card HTML
 * @param {object} post - Post data
 * @returns {string} HTML string
 */
function createPostCard(post) {
    const user = post.userId;
    const isLiked = post.likes?.some(like => like._id === currentUser?._id);
    const isOwner = user._id === currentUser?._id;
    
    let avatarUrl = user.profilePicture;
    if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
        avatarUrl = 'images/default-avatar.png';
    }
    
    return `
        <div class="post-card" data-post-id="${post._id}">
            <div class="post-header">
                <img src="${avatarUrl}" alt="${user.username}" class="post-user-avatar" onclick="viewUserProfile('${user._id}')">
                <div class="post-user-info">
                    <h4 onclick="viewUserProfile('${user._id}')">${user.username}</h4>
                    <span>${formatTimeAgo(post.createdAt)}</span>
                </div>
                ${isOwner ? `
                    <div class="post-menu">
                        <button class="post-menu-btn" onclick="togglePostMenu('${post._id}')">
                            <i class="fas fa-ellipsis-h"></i>
                        </button>
                        <div class="post-menu-dropdown" id="menu-${post._id}">
                            <button onclick="editPost('${post._id}', '${encodeURIComponent(post.content)}')">
                                <i class="fas fa-edit"></i> Edit
                            </button>
                            <button class="delete-btn" onclick="deletePost('${post._id}')">
                                <i class="fas fa-trash"></i> Delete
                            </button>
                        </div>
                    </div>
                ` : ''}
            </div>
            <div class="post-content">${post.content}</div>
            ${post.image ? `<img src="${post.image}" alt="Post image" class="post-image">` : ''}
            <div class="post-actions">
                <div class="post-action ${isLiked ? 'liked' : ''}" onclick="toggleLike('${post._id}')">
                    <i class="${isLiked ? 'fas' : 'far'} fa-heart"></i>
                    <span>${post.likes?.length || 0}</span>
                </div>
                <div class="post-action" onclick="openPostModal('${post._id}')">
                    <i class="far fa-comment"></i>
                    <span>Comment</span>
                </div>
            </div>
            <div class="comments-section" id="comments-${post._id}">
                <div class="comment-input">
                    <input type="text" placeholder="Write a comment..." id="comment-input-${post._id}" onkeypress="handleCommentKeyPress(event, '${post._id}')">
                    <button class="btn btn-sm btn-primary" onclick="addComment('${post._id}')">Post</button>
                </div>
                <div class="comments-list" id="comments-list-${post._id}">
                    <!-- Comments will be loaded here -->
                </div>
            </div>
        </div>
    `;
}

/**
 * Toggle post menu dropdown
 * @param {string} postId - Post ID
 */
function togglePostMenu(postId) {
    const menu = document.getElementById(`menu-${postId}`);
    if (menu) {
        menu.classList.toggle('show');
    }
}

// Close menus when clicking outside
document.addEventListener('click', (e) => {
    if (!e.target.classList.contains('post-menu-btn')) {
        document.querySelectorAll('.post-menu-dropdown').forEach(menu => {
            menu.classList.remove('show');
        });
    }
});

/**
 * Create new post
 */
async function createPost() {
    const content = document.getElementById('postContent').value.trim();
    
    if (!content) {
        showToast('Please write something', 'error');
        return;
    }
    
    try {
        const postData = {
            content,
            image: currentPostImage || ''
        };
        
        await postAPI.create(postData);
        
        // Clear form
        document.getElementById('postContent').value = '';
        removePostImage();
        
        // Reload feed
        loadFeed();
        
        showToast('Post created successfully!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Handle post image selection
 */
document.getElementById('postImage')?.addEventListener('change', function(e) {
    const file = e.target.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            currentPostImage = e.target.result;
            const preview = document.getElementById('postImagePreview');
            preview.querySelector('img').src = currentPostImage;
            preview.style.display = 'block';
        };
        reader.readAsDataURL(file);
    }
});

/**
 * Remove post image
 */
function removePostImage() {
    currentPostImage = null;
    document.getElementById('postImage').value = '';
    document.getElementById('postImagePreview').style.display = 'none';
}

/**
 * Toggle like on post
 * @param {string} postId - Post ID
 */
async function toggleLike(postId) {
    try {
        const postElement = document.querySelector(`[data-post-id="${postId}"]`);
        const isLiked = postElement.querySelector('.post-action.liked');
        
        if (isLiked) {
            await postAPI.unlike(postId);
        } else {
            await postAPI.like(postId);
        }
        
        // Reload current page
        if (document.getElementById('homePage').style.display !== 'none') {
            loadFeed();
        } else if (document.getElementById('explorePage').style.display !== 'none') {
            loadAllPosts();
        } else if (document.getElementById('profilePage').style.display !== 'none') {
            loadProfile();
        } else if (document.getElementById('otherProfilePage').style.display !== 'none') {
            loadOtherProfile(viewedUserId);
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Delete post
 * @param {string} postId - Post ID
 */
async function deletePost(postId) {
    if (!confirm('Are you sure you want to delete this post?')) {
        return;
    }
    
    try {
        await postAPI.delete(postId);
        showToast('Post deleted', 'success');
        loadFeed();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Edit post
 * @param {string} postId - Post ID
 * @param {string} content - Current content
 */
function editPost(postId, content) {
    const newContent = prompt('Edit your post:', decodeURIComponent(content));
    if (newContent !== null && newContent.trim() !== '') {
        postAPI.update(postId, { content: newContent.trim() })
            .then(() => {
                showToast('Post updated', 'success');
                loadFeed();
            })
            .catch(error => {
                showToast(error.message, 'error');
            });
    }
}

/**
 * Handle comment key press
 * @param {Event} e - Event
 * @param {string} postId - Post ID
 */
function handleCommentKeyPress(e, postId) {
    if (e.key === 'Enter') {
        addComment(postId);
    }
}

/**
 * Add comment to post
 * @param {string} postId - Post ID
 */
async function addComment(postId) {
    const input = document.getElementById(`comment-input-${postId}`);
    const comment = input.value.trim();
    
    if (!comment) {
        return;
    }
    
    try {
        await commentAPI.create({ postId, comment });
        input.value = '';
        loadPostComments(postId);
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Load comments for a post
 * @param {string} postId - Post ID
 */
async function loadPostComments(postId) {
    const commentsList = document.getElementById(`comments-list-${postId}`);
    
    try {
        const comments = await commentAPI.getPostComments(postId);
        
        if (comments.length === 0) {
            commentsList.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.9rem;">No comments yet</p>';
        } else {
            commentsList.innerHTML = comments.map(comment => {
                const isOwner = comment.userId._id === currentUser?._id;
                let avatarUrl = comment.userId.profilePicture;
                if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
                    avatarUrl = 'images/default-avatar.png';
                }
                
                return `
                    <div class="comment">
                        <img src="${avatarUrl}" alt="${comment.userId.username}" class="comment-avatar">
                        <div class="comment-content">
                            <strong onclick="viewUserProfile('${comment.userId._id}')">${comment.userId.username}</strong>
                            <p>${comment.comment}</p>
                            <div class="comment-time">${formatTimeAgo(comment.createdAt)}</div>
                            ${isOwner ? `
                                <div class="comment-actions">
                                    <button onclick="deleteComment('${comment._id}', '${postId}')">Delete</button>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (error) {
        console.error('Error loading comments:', error);
    }
}

/**
 * Delete comment
 * @param {string} commentId - Comment ID
 * @param {string} postId - Post ID
 */
async function deleteComment(commentId, postId) {
    if (!confirm('Delete this comment?')) {
        return;
    }
    
    try {
        await commentAPI.delete(commentId);
        loadPostComments(postId);
        showToast('Comment deleted', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Open post modal
 * @param {string} postId - Post ID
 */
async function openPostModal(postId) {
    const modal = document.getElementById('postModal');
    const modalBody = document.getElementById('postModalBody');
    
    modalBody.innerHTML = '<div class="loading"></div>';
    modal.style.display = 'block';
    
    try {
        const post = await postAPI.getPostById(postId);
        
        let avatarUrl = post.userId.profilePicture;
        if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
            avatarUrl = 'images/default-avatar.png';
        }
        
        modalBody.innerHTML = `
            <div class="post-modal-post">
                <div class="post-header">
                    <img src="${avatarUrl}" alt="${post.userId.username}" class="post-user-avatar">
                    <div class="post-user-info">
                        <h4>${post.userId.username}</h4>
                        <span>${formatTimeAgo(post.createdAt)}</span>
                    </div>
                </div>
                <div class="post-content">${post.content}</div>
                ${post.image ? `<img src="${post.image}" alt="Post image" class="post-image">` : ''}
                <div class="post-actions">
                    <div class="post-action">
                        <i class="far fa-heart"></i>
                        <span>${post.likes?.length || 0} likes</span>
                    </div>
                </div>
            </div>
            <div class="post-modal-comments">
                <h4>Comments</h4>
                <div class="comment-input">
                    <input type="text" placeholder="Write a comment..." id="modal-comment-${postId}" onkeypress="handleCommentKeyPress(event, '${postId}')">
                    <button class="btn btn-sm btn-primary" onclick="addComment('${postId}')">Post</button>
                </div>
                <div class="comments-list" id="modal-comments-list-${postId}">
                    <!-- Comments will be loaded here -->
                </div>
            </div>
        `;
        
        // Load comments
        const commentsList = document.getElementById(`modal-comments-list-${postId}`);
        const comments = await commentAPI.getPostComments(postId);
        
        if (comments.length === 0) {
            commentsList.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.9rem;">No comments yet</p>';
        } else {
            commentsList.innerHTML = comments.map(comment => {
                const isOwner = comment.userId._id === currentUser?._id;
                let avatarUrl = comment.userId.profilePicture;
                if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
                    avatarUrl = 'images/default-avatar.png';
                }
                
                return `
                    <div class="comment">
                        <img src="${avatarUrl}" alt="${comment.userId.username}" class="comment-avatar">
                        <div class="comment-content">
                            <strong>${comment.userId.username}</strong>
                            <p>${comment.comment}</p>
                            <div class="comment-time">${formatTimeAgo(comment.createdAt)}</div>
                            ${isOwner ? `
                                <div class="comment-actions">
                                    <button onclick="deleteComment('${comment._id}', '${postId}')">Delete</button>
                                </div>
                            ` : ''}
                        </div>
                    </div>
                `;
            }).join('');
        }
    } catch (error) {
        modalBody.innerHTML = `<p>Error loading post: ${error.message}</p>`;
    }
}

/**
 * Close post modal
 */
function closePostModal() {
    document.getElementById('postModal').style.display = 'none';
}

// Close modal when clicking outside
document.getElementById('postModal')?.addEventListener('click', function(e) {
    if (e.target === this) {
        closePostModal();
    }
});

/**
 * Load suggested users
 */
async function loadSuggestedUsers() {
    const container = document.getElementById('suggestedUsers');
    
    try {
        const users = await userAPI.getAllUsers();
        const followingIds = currentUser?.following?.map(f => f._id || f) || [];
        
        // Filter out current user and already following
        const suggestions = users
            .filter(u => u._id !== currentUser?._id && !followingIds.includes(u._id))
            .slice(0, 5);
        
        if (suggestions.length === 0) {
            container.innerHTML = '<p style="color: var(--text-secondary);">No suggestions</p>';
            return;
        }
        
        container.innerHTML = suggestions.map(user => {
            let avatarUrl = user.profilePicture;
            if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
                avatarUrl = 'images/default-avatar.png';
            }
            
            return `
                <div class="suggested-user">
                    <img src="${avatarUrl}" alt="${user.username}" onclick="viewUserProfile('${user._id}')">
                    <div class="suggested-user-info">
                        <h4 onclick="viewUserProfile('${user._id}')">${user.username}</h4>
                        <span>${user.followers?.length || 0} followers</span>
                    </div>
                    <button class="btn btn-sm btn-outline" onclick="followUserFromSuggestion('${user._id}')">Follow</button>
                </div>
            `;
        }).join('');
    } catch (error) {
        container.innerHTML = '<p style="color: var(--text-secondary);">Error loading suggestions</p>';
    }
}

/**
 * Follow user from suggestion
 * @param {string} userId - User ID
 */
async function followUserFromSuggestion(userId) {
    try {
        await userAPI.followUser(userId);
        showToast('Followed successfully!', 'success');
        loadSuggestedUsers();
        await loadUserSession();
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * View user profile
 * @param {string} userId - User ID
 */
async function viewUserProfile(userId) {
    if (userId === currentUser?._id) {
        showPage('profile');
        return;
    }
    
    viewedUserId = userId;
    document.getElementById('profilePage').style.display = 'none';
    document.getElementById('otherProfilePage').style.display = 'block';
    
    await loadOtherProfile(userId);
}

/**
 * Load other user profile
 * @param {string} userId - User ID
 */
async function loadOtherProfile(userId) {
    try {
        const user = await userAPI.getUserById(userId);
        const posts = await postAPI.getUserPosts(userId);
        
        // Update profile info
        let avatarUrl = user.profilePicture;
        if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
            avatarUrl = 'images/default-avatar.png';
        }
        
        document.getElementById('otherProfileAvatar').src = avatarUrl;
        document.getElementById('otherProfileUsername').textContent = user.username;
        document.getElementById('otherProfileEmail').textContent = user.email;
        document.getElementById('otherProfileBio').textContent = user.bio || 'No bio yet';
        document.getElementById('otherProfileFollowers').textContent = user.followers?.length || 0;
        document.getElementById('otherProfileFollowing').textContent = user.following?.length || 0;
        document.getElementById('otherProfilePosts').textContent = posts.length;
        
        // Update follow button
        const followBtn = document.getElementById('otherFollowBtn');
        const isFollowing = currentUser?.following?.some(f => (f._id || f) === userId);
        
        if (isFollowing) {
            followBtn.textContent = 'Following';
            followBtn.className = 'btn btn-outline';
            followBtn.onclick = () => toggleFollowUser(userId);
        } else {
            followBtn.textContent = 'Follow';
            followBtn.className = 'btn btn-primary';
            followBtn.onclick = () => toggleFollowUser(userId);
        }
        
        // Load posts
        const postsContainer = document.getElementById('otherProfilePostsContainer');
        
        if (posts.length === 0) {
            postsContainer.innerHTML = `
                <div class="empty-state">
                    <p>No posts yet</p>
                </div>
            `;
        } else {
            postsContainer.innerHTML = posts.map(post => createPostCard(post)).join('');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Load current user profile
 */
async function loadProfile() {
    try {
        const user = await userAPI.getUserById(currentUser._id);
        const posts = await postAPI.getUserPosts(currentUser._id);
        
        // Update profile info
        let avatarUrl = user.profilePicture;
        if (!avatarUrl || avatarUrl === '/images/default-avatar.png') {
            avatarUrl = 'images/default-avatar.png';
        }
        
        document.getElementById('profileAvatar').src = avatarUrl;
        document.getElementById('profileUsername').textContent = user.username;
        document.getElementById('profileEmail').textContent = user.email;
        document.getElementById('profileBio').textContent = user.bio || 'No bio yet';
        document.getElementById('profileFollowers').textContent = user.followers?.length || 0;
        document.getElementById('profileFollowing').textContent = user.following?.length || 0;
        document.getElementById('profilePosts').textContent = posts.length;
        
        // Show/hide edit button
        document.getElementById('editProfileBtn').style.display = 'block';
        document.getElementById('followProfileBtn').style.display = 'none';
        
        // Populate edit form
        document.getElementById('editUsername').value = user.username;
        document.getElementById('editEmail').value = user.email;
        document.getElementById('editBio').value = user.bio || '';
        document.getElementById('editProfilePicture').value = user.profilePicture || '';
        
        // Load posts
        const postsContainer = document.getElementById('profilePostsContainer');
        
        if (posts.length === 0) {
            postsContainer.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-pen"></i>
                    <h3>No posts yet</h3>
                    <p>Share your first post with the world!</p>
                </div>
            `;
        } else {
            postsContainer.innerHTML = posts.map(post => createPostCard(post)).join('');
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Toggle follow/unfollow user
 * @param {string} userId - User ID (optional, for other users)
 */
async function toggleFollowUser(userId) {
    if (!userId) {
        userId = viewedUserId;
    }
    
    if (!userId) {
        showToast('No user selected', 'error');
        return;
    }
    
    try {
        const isFollowing = currentUser?.following?.some(f => (f._id || f) === userId);
        
        if (isFollowing) {
            await userAPI.unfollowUser(userId);
            showToast('Unfollowed', 'success');
        } else {
            await userAPI.followUser(userId);
            showToast('Followed successfully!', 'success');
        }
        
        // Refresh user data
        await loadUserSession();
        
        // Reload profile
        if (userId === currentUser?._id) {
            loadProfile();
        } else {
            loadOtherProfile(userId);
        }
    } catch (error) {
        showToast(error.message, 'error');
    }
}

/**
 * Show edit profile modal
 */
function showEditProfileModal() {
    document.getElementById('editProfileModal').style.display = 'block';
}

/**
 * Close edit profile modal
 */
function closeEditProfileModal() {
    document.getElementById('editProfileModal').style.display = 'none';
}

/**
 * Handle edit profile form submission
 */
document.getElementById('editProfileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const userData = {
        username: document.getElementById('editUsername').value,
        email: document.getElementById('editEmail').value,
        bio: document.getElementById('editBio').value,
        profilePicture: document.getElementById('editProfilePicture').value
    };
    
    try {
        const updatedUser = await userAPI.updateProfile(userData);
        localStorage.setItem('user', JSON.stringify(updatedUser));
        currentUser = updatedUser;
        
        closeEditProfileModal();
        loadProfile();
        
        showToast('Profile updated!', 'success');
    } catch (error) {
        showToast(error.message, 'error');
    }
});

// Close modals when clicking outside
window.onclick = function(event) {
    const editModal = document.getElementById('editProfileModal');
    const postModal = document.getElementById('postModal');
    
    if (event.target === editModal) {
        closeEditProfileModal();
    }
    if (event.target === postModal) {
        closePostModal();
    }
};
