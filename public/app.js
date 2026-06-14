// ==========================================================================
// VibeNet Frontend Logic
// Single Page App Architecture (Routing, State, API, Rendering)
// ==========================================================================

// --- State Management ---
let currentUser = null;
let token = null;
let currentView = 'home'; // 'home', 'explore', 'profile'
let currentFeedType = 'explore'; // 'explore', 'following'
let currentProfileId = null;
let activeCommentPostId = null;

// --- Lofi Radio Player State ---
const lofiPlaylist = [
  { name: 'Dreamy Lofi Chill', artist: 'Vibe Collective', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { name: 'Midnight Study Session', artist: 'Study Beats', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { name: 'Late Night Coffee', artist: 'Lofi Records', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
  { name: 'Nebula Lounge', artist: 'Cosmic Ambient', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3' }
];
let currentTrackIndex = 0;
let isPlaying = false;

// --- DOM Selectors ---
const DOM = {
  // Overlays & Modals
  authOverlay: document.getElementById('auth-overlay'),
  loginForm: document.getElementById('login-form'),
  registerForm: document.getElementById('register-form'),
  toRegisterBtn: document.getElementById('to-register-btn'),
  toLoginBtn: document.getElementById('to-login-btn'),
  authError: document.getElementById('auth-error'),
  authSubtitle: document.getElementById('auth-subtitle'),
  loginIdentifier: document.getElementById('login-identifier'),
  loginPassword: document.getElementById('login-password'),
  registerUsername: document.getElementById('register-username'),
  registerEmail: document.getElementById('register-email'),
  registerPassword: document.getElementById('register-password'),

  editProfileModal: document.getElementById('edit-profile-modal'),
  editProfileForm: document.getElementById('edit-profile-form'),
  editBio: document.getElementById('edit-bio'),
  editAvatar: document.getElementById('edit-avatar'),
  editAvatarPreview: document.getElementById('edit-avatar-preview'),

  commentsModal: document.getElementById('comments-modal'),
  commentForm: document.getElementById('comment-form'),
  commentInput: document.getElementById('comment-input'),
  modalPostContainer: document.getElementById('modal-post-container'),
  modalCommentsCount: document.getElementById('modal-comments-count'),
  modalCommentsList: document.getElementById('modal-comments-list'),
  modalCommentAvatar: document.getElementById('modal-comment-user-avatar'),

  createPostModal: document.getElementById('create-post-modal'),
  modalPostForm: document.getElementById('modal-post-form'),
  modalPostContent: document.getElementById('modal-post-content'),
  modalPostImage: document.getElementById('modal-post-image'),
  modalPostMood: document.getElementById('modal-post-mood'),

  toastContainer: document.getElementById('toast-container'),
  
  // Lofi Player elements
  playerDisc: document.getElementById('player-disc'),
  playerTrackName: document.getElementById('player-track-name'),
  playerArtist: document.getElementById('player-artist'),
  bgAudio: document.getElementById('bg-audio'),
  playerVisualizer: document.getElementById('player-visualizer'),
  btnPlayerPrev: document.getElementById('btn-player-prev'),
  btnPlayerPlay: document.getElementById('btn-player-play'),
  btnPlayerNext: document.getElementById('btn-player-next'),
  playerVolume: document.getElementById('player-volume'),
  postMood: document.getElementById('post-mood'),

  // Sidebar elements
  sidebarAvatar: document.getElementById('sidebar-avatar'),
  sidebarUsername: document.getElementById('sidebar-username'),
  sidebarHandle: document.getElementById('sidebar-handle'),
  btnLogout: document.getElementById('btn-logout'),

  // View switchers
  navHome: document.getElementById('nav-home'),
  navExplore: document.getElementById('nav-explore'),
  navProfile: document.getElementById('nav-profile'),
  btnCreatePostNav: document.getElementById('btn-create-post-nav'),
  
  // Mobile elements
  mobileHome: document.getElementById('mobile-home'),
  mobileExplore: document.getElementById('mobile-explore'),
  mobilePost: document.getElementById('mobile-post'),
  mobileProfile: document.getElementById('mobile-profile'),
  mobileLogout: document.getElementById('mobile-logout'),

  // Main layouts
  viewTitle: document.getElementById('view-title'),
  viewHome: document.getElementById('view-home'),
  viewExplore: document.getElementById('view-explore'),
  viewProfile: document.getElementById('view-profile'),

  // Home Feed Views
  postInput: document.getElementById('post-input'),
  btnPostImage: document.getElementById('btn-post-image'),
  postImageUrl: document.getElementById('post-image-url'),
  btnPublishPost: document.getElementById('btn-publish-post'),
  tabExplore: document.getElementById('tab-explore'),
  tabFollowing: document.getElementById('tab-following'),
  homePostsList: document.getElementById('home-posts-list'),

  // Explore View
  exploreUsersList: document.getElementById('explore-users-list'),
  explorePostsList: document.getElementById('explore-posts-list'),
  sidebarSuggestions: document.getElementById('sidebar-suggestions'),

  // Profile View
  profileAvatarImg: document.getElementById('profile-avatar-img'),
  btnEditProfile: document.getElementById('btn-edit-profile'),
  btnFollowUser: document.getElementById('btn-follow-user'),
  profileName: document.getElementById('profile-name'),
  profileHandle: document.getElementById('profile-handle'),
  profileBio: document.getElementById('profile-bio'),
  profilePostsCount: document.getElementById('profile-posts-count'),
  profileFollowersCount: document.getElementById('profile-followers-count'),
  profileFollowingCount: document.getElementById('profile-following-count'),
  userPostsTitle: document.getElementById('user-posts-title'),
  userPostsList: document.getElementById('user-posts-list'),
};

// --- Time Formatter Helper ---
function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);
  if (seconds < 5) return 'just now';
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

// --- Request Headers ---
function getHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

// --- Toast Notification ---
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  
  let icon = 'bx-info-circle';
  if (type === 'success') icon = 'bx-check-circle';
  if (type === 'error') icon = 'bx-error-circle';
  
  toast.innerHTML = `
    <i class='bx ${icon}'></i>
    <span>${message}</span>
  `;
  DOM.toastContainer.appendChild(toast);

  // Auto remove toast
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// --- View Router ---
function switchView(viewName, data = {}) {
  currentView = viewName;
  
  // Hide all views
  DOM.viewHome.classList.add('hidden');
  DOM.viewExplore.classList.add('hidden');
  DOM.viewProfile.classList.add('hidden');

  // Deactivate navigation classes
  [DOM.navHome, DOM.navExplore, DOM.navProfile].forEach(el => el.classList.remove('active'));
  [DOM.mobileHome, DOM.mobileExplore, DOM.mobileProfile].forEach(el => el.classList.remove('active'));

  // Update URL / Title / UI state
  if (viewName === 'home') {
    DOM.viewHome.classList.remove('hidden');
    DOM.navHome.classList.add('active');
    DOM.mobileHome.classList.add('active');
    DOM.viewTitle.textContent = 'Home Feed';
    loadHomeFeed();
  } 
  else if (viewName === 'explore') {
    DOM.viewExplore.classList.remove('hidden');
    DOM.navExplore.classList.add('active');
    DOM.mobileExplore.classList.add('active');
    DOM.viewTitle.textContent = 'Explore Vibes';
    loadExploreFeed();
  } 
  else if (viewName === 'profile') {
    DOM.viewProfile.classList.remove('hidden');
    // If it's the current user profile, activate nav profile button
    const queryId = data.userId || (currentUser ? currentUser.id : null);
    currentProfileId = queryId;
    if (queryId && currentUser && queryId === currentUser.id) {
      DOM.navProfile.classList.add('active');
      DOM.mobileProfile.classList.add('active');
      DOM.viewTitle.textContent = 'My Profile';
    } else {
      DOM.viewTitle.textContent = 'Vibe Profile';
    }
    loadProfile(queryId);
  }
  
  // Close any open modals
  closeAllModals();
}

// --- Auth System ---
function saveAuth(jwtToken, user) {
  token = jwtToken;
  currentUser = user;
  localStorage.setItem('vibenet_token', jwtToken);
  localStorage.setItem('vibenet_user', JSON.stringify(user));
  setupUserUI();
  DOM.authOverlay.classList.add('hidden');
  showToast(`Welcome back, ${user.username}!`, 'success');
  switchView('home');
}

function loadAuth() {
  token = localStorage.getItem('vibenet_token');
  const storedUser = localStorage.getItem('vibenet_user');
  
  if (token && storedUser) {
    currentUser = JSON.parse(storedUser);
    setupUserUI();
    // Validate token on background
    fetch('/api/auth/me', { headers: getHeaders() })
      .then(res => {
        if (!res.ok) throw new Error('Token expired');
        return res.json();
      })
      .then(user => {
        currentUser = user;
        localStorage.setItem('vibenet_user', JSON.stringify(user));
        setupUserUI();
      })
      .catch(err => {
        console.error(err);
        logout();
      });
  } else {
    // Force login screen
    DOM.authOverlay.classList.remove('hidden');
  }
}

function setupUserUI() {
  if (!currentUser) return;
  
  // Fill sidebar
  DOM.sidebarAvatar.src = currentUser.avatar_url;
  DOM.sidebarUsername.textContent = currentUser.username;
  DOM.sidebarHandle.textContent = `@${currentUser.username}`;
  
  // Update other inputs avatar
  document.querySelectorAll('.user-avatar').forEach(img => {
    img.src = currentUser.avatar_url;
  });
  DOM.modalCommentAvatar.src = currentUser.avatar_url;
}

function logout() {
  token = null;
  currentUser = null;
  localStorage.removeItem('vibenet_token');
  localStorage.removeItem('vibenet_user');
  DOM.authOverlay.classList.remove('hidden');
  DOM.loginForm.classList.remove('hidden');
  DOM.registerForm.classList.add('hidden');
  DOM.authError.classList.add('hidden');
  showToast('Logged out successfully', 'info');
}

// --- Data Fetching & UI Rendering ---

// Load feed posts
async function loadHomeFeed() {
  DOM.homePostsList.innerHTML = `<div class="loading-spinner">Cooking vibes...</div>`;
  try {
    const res = await fetch(`/api/posts?feed=${currentFeedType}`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Failed to load posts');
    const posts = await res.json();
    renderPostsList(DOM.homePostsList, posts);
  } catch (err) {
    showToast(err.message, 'error');
    DOM.homePostsList.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function loadExploreFeed() {
  DOM.explorePostsList.innerHTML = `<div class="loading-spinner">Loading global vibes...</div>`;
  DOM.exploreUsersList.innerHTML = ``;
  
  try {
    // Fetch users suggestions
    const usersRes = await fetch('/api/users', { headers: getHeaders() });
    if (usersRes.ok) {
      const users = await usersRes.json();
      renderSuggestedUsers(users);
    }
    
    // Fetch explore feed (always all posts)
    const postsRes = await fetch('/api/posts?feed=explore', { headers: getHeaders() });
    if (!postsRes.ok) throw new Error('Failed to load explore feed');
    const posts = await postsRes.json();
    renderPostsList(DOM.explorePostsList, posts);
  } catch (err) {
    showToast(err.message, 'error');
    DOM.explorePostsList.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

async function loadProfile(userId) {
  DOM.userPostsList.innerHTML = `<div class="loading-spinner">Retrieving user feed...</div>`;
  if (!userId) return;

  try {
    // Fetch profile metrics
    const userRes = await fetch(`/api/users/${userId}`, { headers: getHeaders() });
    if (!userRes.ok) throw new Error('User profile not found');
    const userProfile = await userRes.json();
    
    // Render profile header details
    DOM.profileAvatarImg.src = userProfile.avatar_url;
    DOM.profileName.textContent = userProfile.username;
    DOM.profileHandle.textContent = `@${userProfile.username}`;
    DOM.profileBio.textContent = userProfile.bio || "This user is still vibing silently. (No bio yet)";
    DOM.profilePostsCount.textContent = userProfile.posts_count;
    DOM.profileFollowersCount.textContent = userProfile.followers_count;
    DOM.profileFollowingCount.textContent = userProfile.following_count;
    
    DOM.userPostsTitle.textContent = `${userProfile.username}'s Vibes`;

    // Show Edit button or Follow button
    if (currentUser && currentUser.id === userProfile.id) {
      DOM.btnEditProfile.classList.remove('hidden');
      DOM.btnFollowUser.classList.add('hidden');
    } else {
      DOM.btnEditProfile.classList.add('hidden');
      DOM.btnFollowUser.classList.remove('hidden');
      DOM.btnFollowUser.dataset.id = userProfile.id;
      
      if (userProfile.is_following) {
        DOM.btnFollowUser.textContent = 'Unfollow';
        DOM.btnFollowUser.className = 'btn btn-secondary btn-sm';
      } else {
        DOM.btnFollowUser.textContent = 'Follow';
        DOM.btnFollowUser.className = 'btn btn-primary btn-sm';
      }
    }

    // Fetch user posts
    const postsRes = await fetch(`/api/users/${userId}/posts`, { headers: getHeaders() });
    if (!postsRes.ok) throw new Error('Failed to load user posts');
    const posts = await postsRes.json();
    renderPostsList(DOM.userPostsList, posts);
  } catch (err) {
    showToast(err.message, 'error');
    DOM.userPostsList.innerHTML = `<div class="error-msg">${err.message}</div>`;
  }
}

// Side suggestions widget loading
async function loadSidebarSuggestions() {
  try {
    const res = await fetch('/api/users', { headers: getHeaders() });
    if (!res.ok) return;
    const users = await res.json();
    DOM.sidebarSuggestions.innerHTML = '';
    
    if (users.length === 0) {
      DOM.sidebarSuggestions.innerHTML = '<p class="text-muted">You follow everyone!</p>';
      return;
    }

    users.slice(0, 5).forEach(user => {
      const row = document.createElement('div');
      row.className = 'user-item-row';
      row.innerHTML = `
        <div class="user-info-brief" onclick="switchView('profile', { userId: ${user.id} })">
          <img src="${user.avatar_url}" alt="${user.username}" class="avatar-img">
          <div class="user-details">
            <span class="user-name">${user.username}</span>
            <span class="user-handle">${user.bio ? user.bio.substring(0, 25) + '...' : '@' + user.username}</span>
          </div>
        </div>
        <button class="btn btn-primary btn-sm btn-follow-widget" data-id="${user.id}">Follow</button>
      `;
      DOM.sidebarSuggestions.appendChild(row);
    });
  } catch (err) {
    console.error('Sidebar suggestions error:', err);
  }
}

// Render dynamic lists of users to follow in Explore View
function renderSuggestedUsers(users) {
  DOM.exploreUsersList.innerHTML = '';
  if (users.length === 0) {
    DOM.exploreUsersList.innerHTML = '<p class="text-muted">No new users to explore.</p>';
    return;
  }
  
  users.forEach(user => {
    const card = document.createElement('div');
    card.className = 'user-item-row glassmorphic';
    card.style.padding = '12px 16px';
    card.style.borderRadius = 'var(--border-radius-md)';
    card.innerHTML = `
      <div class="user-info-brief" onclick="switchView('profile', { userId: ${user.id} })">
        <img src="${user.avatar_url}" alt="${user.username}" class="avatar-img">
        <div class="user-details">
          <span class="user-name">${user.username}</span>
          <span class="user-handle">${user.bio || 'New user'}</span>
        </div>
      </div>
      <button class="btn btn-primary btn-sm btn-follow-widget" data-id="${user.id}">Follow</button>
    `;
    DOM.exploreUsersList.appendChild(card);
  });
}

// YouTube and rich media detection helper functions
function getYouTubeEmbedUrl(url) {
  let videoId = '';
  if (url.includes('youtube.com/embed/')) {
    return url;
  }
  if (url.includes('youtube.com/watch')) {
    try {
      const urlParams = new URLSearchParams(new URL(url).search);
      videoId = urlParams.get('v');
    } catch (e) {}
  } else if (url.includes('youtu.be/')) {
    try {
      videoId = url.split('youtu.be/')[1].split('?')[0];
    } catch (e) {}
  }
  return videoId ? `https://www.youtube.com/embed/${videoId}` : url;
}

function renderMediaTag(url) {
  if (!url || !url.trim()) return '';
  
  const isVideo = url.endsWith('.mp4') || url.endsWith('.webm') || url.endsWith('.ogg') || url.includes('/mov_bbb.mp4') || url.includes('.mp3');
  const isYouTube = url.includes('youtube.com') || url.includes('youtu.be');

  if (isVideo) {
    return `<video src="${url}" controls class="post-video" loop muted playsinline></video>`;
  } else if (isYouTube) {
    const embedUrl = getYouTubeEmbedUrl(url);
    return `<div class="video-iframe-container"><iframe src="${embedUrl}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe></div>`;
  } else {
    return `<img src="${url}" alt="Post Media" class="post-image" onerror="this.style.display='none'">`;
  }
}

// Global renderer for post grids
function renderPostsList(element, posts) {
  element.innerHTML = '';
  if (posts.length === 0) {
    element.innerHTML = `<div class="empty-feed glassmorphic" style="padding:40px; text-align:center; border-radius:var(--border-radius-md); color:var(--text-muted);">
      <i class='bx bx-party' style="font-size:3rem; margin-bottom:12px; color:var(--accent-blue);"></i>
      <p>No vibes found here. Be the first to start the trend!</p>
    </div>`;
    return;
  }

  posts.forEach(post => {
    const card = document.createElement('article');
    // Inject the mood theme class
    card.className = `post-card glassmorphic mood-${post.vibe_mood || 'default'}`;
    
    // Check if current user is owner of the post to show delete button
    const isOwner = currentUser && post.user_id === currentUser.id;
    const deleteBtn = isOwner 
      ? `<button class="btn-icon-only btn-delete-post" data-id="${post.id}" title="Delete Vibe"><i class='bx bx-trash'></i></button>`
      : '';

    // Render media using smart detection
    const mediaTag = renderMediaTag(post.image_url);

    card.innerHTML = `
      <div class="post-header">
        <div class="post-author-info" onclick="switchView('profile', { userId: ${post.user_id} })">
          <img src="${post.avatar_url || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + post.username}" alt="Avatar" class="avatar-img">
          <div class="post-meta">
            <span class="author-name">${post.username}</span>
            <span class="post-time">${timeAgo(post.created_at)}</span>
          </div>
        </div>
        ${deleteBtn}
      </div>
      <div class="post-content">${escapeHtml(post.content)}</div>
      ${mediaTag}
      <div class="post-actions">
        <button class="action-btn btn-like ${post.is_liked ? 'liked' : ''}" data-id="${post.id}">
          <i class='bx ${post.is_liked ? 'bxs-heart' : 'bx-heart'}'></i>
          <span class="like-counter">${post.like_count || 0}</span>
        </button>
        <button class="action-btn btn-comment" data-id="${post.id}">
          <i class='bx bx-comment-detail'></i>
          <span>${post.comment_count || 0}</span>
        </button>
      </div>
    `;
    element.appendChild(card);
  });
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

// --- Action Operations (Post, Like, Comment, Follow) ---

// Publish Post
async function publishPost(content, imageUrl, mood = 'default') {
  if (!content.trim()) return;

  try {
    const res = await fetch('/api/posts', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ content, image_url: imageUrl, vibe_mood: mood })
    });

    if (!res.ok) {
      const errData = await res.json();
      throw new Error(errData.error || 'Failed to publish post');
    }

    const newPost = await res.json();
    showToast('Your vibe is live!', 'success');
    
    // Refresh current view
    if (currentView === 'home') {
      loadHomeFeed();
    } else if (currentView === 'profile' && currentProfileId === currentUser.id) {
      loadProfile(currentUser.id);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Delete Post
async function deletePost(postId) {
  if (!confirm('Are you sure you want to delete this vibe?')) return;
  
  try {
    const res = await fetch(`/api/posts/${postId}`, {
      method: 'DELETE',
      headers: getHeaders()
    });

    if (!res.ok) throw new Error('Could not delete post');
    showToast('Vibe deleted', 'info');
    
    if (currentView === 'home') loadHomeFeed();
    if (currentView === 'profile') loadProfile(currentProfileId);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Like/Unlike Toggle
async function toggleLike(postId, button) {
  const isLiked = button.classList.contains('liked');
  const countEl = button.querySelector('.like-counter');
  let currentCount = parseInt(countEl.textContent);

  // Optimistic UI updates
  if (isLiked) {
    button.classList.remove('liked');
    button.querySelector('i').className = 'bx bx-heart';
    countEl.textContent = Math.max(0, currentCount - 1);
  } else {
    button.classList.add('liked');
    button.querySelector('i').className = 'bxs-heart';
    countEl.textContent = currentCount + 1;
  }

  try {
    const endpoint = isLiked ? `/api/posts/${postId}/unlike` : `/api/posts/${postId}/like`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: getHeaders()
    });

    if (!res.ok) throw new Error('Like operation failed');
  } catch (err) {
    // Rollback UI
    if (isLiked) {
      button.classList.add('liked');
      button.querySelector('i').className = 'bxs-heart';
      countEl.textContent = currentCount;
    } else {
      button.classList.remove('liked');
      button.querySelector('i').className = 'bx bx-heart';
      countEl.textContent = currentCount;
    }
    showToast(err.message, 'error');
  }
}

// Open Comments Modal
async function openComments(postId) {
  activeCommentPostId = postId;
  DOM.commentsModal.classList.remove('hidden');
  DOM.modalCommentsList.innerHTML = `<div class="loading-spinner">Retrieving thread...</div>`;
  DOM.commentInput.value = '';
  
  try {
    // 1. Fetch original post details
    const postsRes = await fetch(`/api/posts?feed=explore`, { headers: getHeaders() }); // Simple fallback to fetch post details
    if (postsRes.ok) {
      const posts = await postsRes.json();
      const originalPost = posts.find(p => p.id === postId);
      if (originalPost) {
        const modalMedia = renderMediaTag(originalPost.image_url);
        // Render original post in modal
        DOM.modalPostContainer.innerHTML = `
          <div class="post-card mood-${originalPost.vibe_mood || 'default'}" style="border:none; background:rgba(255,255,255,0.02); margin:0;">
            <div class="post-header">
              <div class="post-author-info">
                <img src="${originalPost.avatar_url}" alt="Avatar" class="avatar-img">
                <div class="post-meta">
                  <span class="author-name">${originalPost.username}</span>
                  <span class="post-time">${timeAgo(originalPost.created_at)}</span>
                </div>
              </div>
            </div>
            <div class="post-content" style="margin-top:12px;">${escapeHtml(originalPost.content)}</div>
            ${modalMedia}
          </div>
        `;
      }
    }

    // 2. Fetch comments list
    const res = await fetch(`/api/posts/${postId}/comments`, { headers: getHeaders() });
    if (!res.ok) throw new Error('Could not load comments');
    const comments = await res.json();
    
    DOM.modalCommentsCount.textContent = comments.length;
    DOM.modalCommentsList.innerHTML = '';
    
    if (comments.length === 0) {
      DOM.modalCommentsList.innerHTML = `<p class="text-muted" style="text-align:center; padding: 20px;">No comments yet. Start the conversation!</p>`;
      return;
    }

    comments.forEach(comment => {
      const row = document.createElement('div');
      row.className = 'comment-item';
      row.innerHTML = `
        <img src="${comment.avatar_url || 'https://api.dicebear.com/7.x/adventurer/svg?seed=' + comment.username}" alt="Avatar" class="avatar-img">
        <div class="comment-content-box">
          <div class="comment-author-row">
            <span class="comment-author-name">${comment.username}</span>
            <span class="comment-time">${timeAgo(comment.created_at)}</span>
          </div>
          <div class="comment-text">${escapeHtml(comment.content)}</div>
        </div>
      `;
      DOM.modalCommentsList.appendChild(row);
    });
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Publish Comment
async function publishComment(content) {
  if (!activeCommentPostId || !content.trim()) return;

  try {
    const res = await fetch(`/api/posts/${activeCommentPostId}/comments`, {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify({ content })
    });

    if (!res.ok) throw new Error('Failed to post reply');
    
    // Refresh comments
    openComments(activeCommentPostId);
    
    // Refresh main feed counters
    if (currentView === 'home') loadHomeFeed();
    if (currentView === 'profile') loadProfile(currentProfileId);
    
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// Follow/Unfollow Trigger
async function toggleFollow(targetUserId, button) {
  const isFollowing = button.textContent === 'Unfollow' || button.classList.contains('btn-secondary');
  
  try {
    const endpoint = isFollowing ? `/api/users/${targetUserId}/unfollow` : `/api/users/${targetUserId}/follow`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: getHeaders()
    });

    if (!res.ok) throw new Error('Follow/Unfollow operation failed');
    
    showToast(isFollowing ? 'Unfollowed user' : 'Following user', 'success');

    // Update UI state
    if (button.classList.contains('btn-follow-widget')) {
      // In sidebar suggestions widget or explore users page
      button.textContent = isFollowing ? 'Follow' : 'Following';
      button.className = isFollowing ? 'btn btn-primary btn-sm btn-follow-widget' : 'btn btn-secondary btn-sm btn-follow-widget';
      loadSidebarSuggestions();
    } else {
      // Profile View main follow button
      loadProfile(targetUserId);
    }
  } catch (err) {
    showToast(err.message, 'error');
  }
}

// --- Modals Toggle Setup ---
function closeAllModals() {
  DOM.editProfileModal.classList.add('hidden');
  DOM.commentsModal.classList.add('hidden');
  DOM.createPostModal.classList.add('hidden');
}

// --- Event Listeners Setup ---
function setupEvents() {
  // Navigation
  DOM.navHome.onclick = () => switchView('home');
  DOM.navExplore.onclick = () => switchView('explore');
  DOM.navProfile.onclick = () => switchView('profile', { userId: currentUser.id });
  
  DOM.mobileHome.onclick = () => switchView('home');
  DOM.mobileExplore.onclick = () => switchView('explore');
  DOM.mobileProfile.onclick = () => switchView('profile', { userId: currentUser.id });

  // Logout triggers
  DOM.btnLogout.onclick = () => logout();
  DOM.mobileLogout.onclick = () => logout();

  // Switch tabs in Feed View
  DOM.tabExplore.onclick = () => {
    DOM.tabExplore.classList.add('active');
    DOM.tabFollowing.classList.remove('active');
    currentFeedType = 'explore';
    loadHomeFeed();
  };
  DOM.tabFollowing.onclick = () => {
    DOM.tabExplore.classList.remove('active');
    DOM.tabFollowing.classList.add('active');
    currentFeedType = 'following';
    loadHomeFeed();
  };

  // Auth screen toggle Register/Login
  DOM.toRegisterBtn.onclick = () => {
    DOM.loginForm.classList.add('hidden');
    DOM.registerForm.classList.remove('hidden');
    DOM.authSubtitle.textContent = 'Join the Net and explore vibes';
    DOM.authError.classList.add('hidden');
  };
  DOM.toLoginBtn.onclick = () => {
    DOM.loginForm.classList.remove('hidden');
    DOM.registerForm.classList.add('hidden');
    DOM.authSubtitle.textContent = 'Connect and share with your circle';
    DOM.authError.classList.add('hidden');
  };

  // Auth Forms Submission
  DOM.loginForm.onsubmit = async (e) => {
    e.preventDefault();
    const usernameOrEmail = DOM.loginIdentifier.value;
    const password = DOM.loginPassword.value;
    DOM.authError.classList.add('hidden');

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernameOrEmail, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Authentication failed');
      saveAuth(data.token, data.user);
      DOM.loginForm.reset();
    } catch (err) {
      DOM.authError.textContent = err.message;
      DOM.authError.classList.remove('hidden');
    }
  };

  DOM.registerForm.onsubmit = async (e) => {
    e.preventDefault();
    const username = DOM.registerUsername.value;
    const email = DOM.registerEmail.value;
    const password = DOM.registerPassword.value;
    DOM.authError.classList.add('hidden');

    if (password.length < 6) {
      DOM.authError.textContent = 'Password must be at least 6 characters';
      DOM.authError.classList.remove('hidden');
      return;
    }

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      saveAuth(data.token, data.user);
      DOM.registerForm.reset();
    } catch (err) {
      DOM.authError.textContent = err.message;
      DOM.authError.classList.remove('hidden');
    }
  };

  // Home Publish Post Form
  DOM.btnPublishPost.onclick = () => {
    const content = DOM.postInput.value;
    const imageUrl = DOM.postImageUrl.value;
    const mood = DOM.postMood.value;
    if (!content.trim()) return;
    
    publishPost(content, imageUrl, mood);
    DOM.postInput.value = '';
    DOM.postImageUrl.value = '';
    DOM.postMood.value = 'default';
    DOM.postImageUrl.classList.add('hidden');
  };

  DOM.btnPostImage.onclick = () => {
    DOM.postImageUrl.classList.toggle('hidden');
    if (!DOM.postImageUrl.classList.contains('hidden')) {
      DOM.postImageUrl.focus();
    }
  };

  // Nav Compose Modals
  DOM.btnCreatePostNav.onclick = () => {
    DOM.createPostModal.classList.remove('hidden');
  };
  DOM.mobilePost.onclick = () => {
    DOM.createPostModal.classList.remove('hidden');
  };

  // Compose Post Modal Form Submit
  DOM.modalPostForm.onsubmit = (e) => {
    e.preventDefault();
    const content = DOM.modalPostContent.value;
    const image = DOM.modalPostImage.value;
    const mood = DOM.modalPostMood.value;
    publishPost(content, image, mood);
    DOM.createPostModal.classList.add('hidden');
    DOM.modalPostForm.reset();
  };

  // Edit Profile Form Submit
  DOM.btnEditProfile.onclick = () => {
    DOM.editProfileModal.classList.remove('hidden');
    DOM.editBio.value = currentUser.bio || '';
    DOM.editAvatar.value = currentUser.avatar_url || '';
    DOM.editAvatarPreview.src = currentUser.avatar_url || '';
  };

  DOM.editAvatar.oninput = (e) => {
    DOM.editAvatarPreview.src = e.target.value;
  };

  DOM.editProfileForm.onsubmit = async (e) => {
    e.preventDefault();
    const bio = DOM.editBio.value;
    const avatar_url = DOM.editAvatar.value;

    try {
      const res = await fetch('/api/users/profile', {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ bio, avatar_url })
      });

      if (!res.ok) throw new Error('Failed to update profile');
      const updatedUser = await res.json();
      
      currentUser = updatedUser;
      localStorage.setItem('vibenet_user', JSON.stringify(currentUser));
      setupUserUI();
      closeAllModals();
      loadProfile(currentUser.id);
      showToast('Profile updated!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  // Profile View follow action
  DOM.btnFollowUser.onclick = (e) => {
    const targetId = parseInt(e.target.dataset.id);
    toggleFollow(targetId, e.target);
  };

  // Comments Form Submit
  DOM.commentForm.onsubmit = (e) => {
    e.preventDefault();
    const val = DOM.commentInput.value;
    publishComment(val);
    DOM.commentInput.value = '';
  };

  // Catch likes / comments / follows inside dynamic feeds (Event Delegation)
  document.body.addEventListener('click', (e) => {
    // Like button
    const likeBtn = e.target.closest('.btn-like');
    if (likeBtn) {
      const postId = parseInt(likeBtn.dataset.id);
      toggleLike(postId, likeBtn);
      return;
    }

    // Comment button
    const commentBtn = e.target.closest('.btn-comment');
    if (commentBtn) {
      const postId = parseInt(commentBtn.dataset.id);
      openComments(postId);
      return;
    }

    // Delete post button
    const deleteBtn = e.target.closest('.btn-delete-post');
    if (deleteBtn) {
      const postId = parseInt(deleteBtn.dataset.id);
      deletePost(postId);
      return;
    }

    // Follow button in widget/explore
    const followWidgetBtn = e.target.closest('.btn-follow-widget');
    if (followWidgetBtn) {
      const userId = parseInt(followWidgetBtn.dataset.id);
      toggleFollow(userId, followWidgetBtn);
      return;
    }
  });

  // Modal close handlers
  document.querySelectorAll('.modal-close, .modal-close-btn').forEach(btn => {
    btn.onclick = () => closeAllModals();
  });
  
  // Close modals when clicking overlay
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.onclick = (e) => {
      if (e.target === overlay) closeAllModals();
    };
  });
  // Lofi Player event handlers
  DOM.btnPlayerPlay.onclick = () => toggleLofiPlay();
  DOM.btnPlayerNext.onclick = () => nextLofiTrack();
  DOM.btnPlayerPrev.onclick = () => prevLofiTrack();
  DOM.playerVolume.oninput = (e) => setLofiVolume(e.target.value);
}

// --- Lofi Radio Player Logic Functions ---
function loadLofiTrack(index) {
  currentTrackIndex = index;
  const track = lofiPlaylist[currentTrackIndex];
  DOM.bgAudio.src = track.url;
  DOM.playerTrackName.textContent = track.name;
  DOM.playerArtist.textContent = track.artist;
}

function playLofi() {
  DOM.bgAudio.play().then(() => {
    isPlaying = true;
    DOM.playerDisc.classList.add('playing');
    DOM.playerVisualizer.classList.add('active');
    DOM.btnPlayerPlay.innerHTML = "<i class='bx bx-pause-circle'></i>";
  }).catch(err => {
    console.error('Audio play failed:', err);
    isPlaying = false;
  });
}

function pauseLofi() {
  DOM.bgAudio.pause();
  isPlaying = false;
  DOM.playerDisc.classList.remove('playing');
  DOM.playerVisualizer.classList.remove('active');
  DOM.btnPlayerPlay.innerHTML = "<i class='bx bx-play-circle'></i>";
}

function toggleLofiPlay() {
  if (isPlaying) {
    pauseLofi();
  } else {
    playLofi();
  }
}

function nextLofiTrack() {
  let nextIndex = (currentTrackIndex + 1) % lofiPlaylist.length;
  loadLofiTrack(nextIndex);
  if (isPlaying) {
    playLofi();
  }
}

function prevLofiTrack() {
  let prevIndex = (currentTrackIndex - 1 + lofiPlaylist.length) % lofiPlaylist.length;
  loadLofiTrack(prevIndex);
  if (isPlaying) {
    playLofi();
  }
}

function setLofiVolume(val) {
  DOM.bgAudio.volume = val;
}

// --- App Initialization ---
function init() {
  setupEvents();
  loadAuth();
  loadSidebarSuggestions();
  
  // Load initial track in Lofi Radio
  loadLofiTrack(0);
  
  // Refresh sidebar suggestions periodically
  setInterval(loadSidebarSuggestions, 60000);
}

// Run app
document.addEventListener('DOMContentLoaded', init);
