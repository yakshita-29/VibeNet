const express = require('express');
const cors = require('cors');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { initDatabase, runAsync, getAsync, allAsync } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = 'mini-social-app-jwt-secret-key-987654321';

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Authentication Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Optional Authentication Middleware
const optionalAuthenticate = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) {
    req.user = null;
    return next();
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      req.user = null;
    } else {
      req.user = user;
    }
    next();
  });
};

// --- AUTH ROUTES ---

// Register User
app.post('/api/auth/register', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).json({ error: 'Username, email, and password are required' });
  }

  try {
    // Check if user already exists
    const existingUser = await getAsync('SELECT id FROM users WHERE username = ? OR email = ?', [username, email]);
    if (existingUser) {
      return res.status(400).json({ error: 'Username or email already registered' });
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(password, saltRounds);

    // Default avatars: nice SVG data-uris or placeholder URL
    const avatarUrl = `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(username)}`;

    // Insert user
    const result = await runAsync(
      'INSERT INTO users (username, email, password_hash, avatar_url) VALUES (?, ?, ?, ?)',
      [username, email, passwordHash, avatarUrl]
    );

    const user = { id: result.id, username, email, bio: '', avatar_url: avatarUrl };
    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({ token, user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred during registration' });
  }
});

// Login User
app.post('/api/auth/login', async (req, res) => {
  const { usernameOrEmail, password } = req.body;

  if (!usernameOrEmail || !password) {
    return res.status(400).json({ error: 'Username/email and password are required' });
  }

  try {
    const user = await getAsync(
      'SELECT * FROM users WHERE username = ? OR email = ?',
      [usernameOrEmail, usernameOrEmail]
    );

    if (!user) {
      return res.status(400).json({ error: 'Invalid username/email or password' });
    }

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) {
      return res.status(400).json({ error: 'Invalid username/email or password' });
    }

    const token = jwt.sign({ id: user.id, username: user.username }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        bio: user.bio,
        avatar_url: user.avatar_url,
        created_at: user.created_at
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred during login' });
  }
});

// Get Current User (via Token)
app.get('/api/auth/me', authenticateToken, async (req, res) => {
  try {
    const user = await getAsync(
      'SELECT id, username, email, bio, avatar_url, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    res.json(user);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred retrieving auth user' });
  }
});


// --- PROFILE ROUTES ---

// Get User Profile
app.get('/api/users/:id', optionalAuthenticate, async (req, res) => {
  const userId = parseInt(req.params.id);
  const currentUserId = req.user ? req.user.id : null;

  try {
    const user = await getAsync(
      `SELECT id, username, email, bio, avatar_url, created_at,
       (SELECT COUNT(*) FROM follows WHERE following_id = ?) as followers_count,
       (SELECT COUNT(*) FROM follows WHERE follower_id = ?) as following_count,
       (SELECT COUNT(*) FROM posts WHERE user_id = ?) as posts_count
       FROM users WHERE id = ?`,
      [userId, userId, userId, userId]
    );

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    let isFollowing = false;
    if (currentUserId && currentUserId !== userId) {
      const followRecord = await getAsync(
        'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?',
        [currentUserId, userId]
      );
      isFollowing = !!followRecord;
    }

    res.json({ ...user, is_following: isFollowing });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred retrieving profile' });
  }
});

// Update Profile
app.put('/api/users/profile', authenticateToken, async (req, res) => {
  const { bio, avatar_url } = req.body;
  const userId = req.user.id;

  try {
    await runAsync(
      'UPDATE users SET bio = ?, avatar_url = ? WHERE id = ?',
      [bio || '', avatar_url || '', userId]
    );

    const updatedUser = await getAsync(
      'SELECT id, username, email, bio, avatar_url, created_at FROM users WHERE id = ?',
      [userId]
    );
    res.json(updatedUser);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred updating profile' });
  }
});

// Follow User
app.post('/api/users/:id/follow', authenticateToken, async (req, res) => {
  const followingId = parseInt(req.params.id);
  const followerId = req.user.id;

  if (followerId === followingId) {
    return res.status(400).json({ error: 'You cannot follow yourself' });
  }

  try {
    // Check if target user exists
    const targetUser = await getAsync('SELECT id FROM users WHERE id = ?', [followingId]);
    if (!targetUser) {
      return res.status(404).json({ error: 'User to follow not found' });
    }

    await runAsync(
      'INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)',
      [followerId, followingId]
    );
    res.json({ success: true, message: 'User followed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});

// Unfollow User
app.post('/api/users/:id/unfollow', authenticateToken, async (req, res) => {
  const followingId = parseInt(req.params.id);
  const followerId = req.user.id;

  try {
    await runAsync(
      'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
      [followerId, followingId]
    );
    res.json({ success: true, message: 'User unfollowed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});

// Explore - Suggest users to follow
app.get('/api/users', authenticateToken, async (req, res) => {
  const currentUserId = req.user.id;

  try {
    // Select users that current user is not following, and is not self
    const users = await allAsync(
      `SELECT id, username, bio, avatar_url FROM users 
       WHERE id != ? AND id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
       LIMIT 10`,
      [currentUserId, currentUserId]
    );
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});


// --- POSTS ROUTES ---

// Create Post
app.post('/api/posts', authenticateToken, async (req, res) => {
  const { content, image_url, vibe_mood } = req.body;
  const userId = req.user.id;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Post content cannot be empty' });
  }

  try {
    const result = await runAsync(
      'INSERT INTO posts (user_id, content, image_url, vibe_mood) VALUES (?, ?, ?, ?)',
      [userId, content, image_url || '', vibe_mood || 'default']
    );

    // Retrieve full post details to return
    const post = await getAsync(
      `SELECT p.*, u.username, u.avatar_url, 0 as like_count, 0 as comment_count, 0 as is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [result.id]
    );

    res.status(201).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred creating post' });
  }
});

// Get Feed (Explore or Following)
app.get('/api/posts', optionalAuthenticate, async (req, res) => {
  const currentUserId = req.user ? req.user.id : null;
  const feedType = req.query.feed || 'explore'; // 'explore' or 'following'

  try {
    let sql = '';
    let params = [];

    if (feedType === 'following' && currentUserId) {
      // Return posts from followed users + self
      sql = `
        SELECT p.*, u.username, u.avatar_url,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        WHERE p.user_id = ? OR p.user_id IN (SELECT following_id FROM follows WHERE follower_id = ?)
        ORDER BY p.created_at DESC
      `;
      params = [currentUserId, currentUserId, currentUserId];
    } else {
      // Explore: all posts
      sql = `
        SELECT p.*, u.username, u.avatar_url,
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
          (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
          ? as current_user_id_placeholder, -- Placeholder to maintain consistent argument structure
          (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
        FROM posts p
        JOIN users u ON p.user_id = u.id
        ORDER BY p.created_at DESC
      `;
      params = [currentUserId, currentUserId]; // Note: SQLite supports parameters. We pass currentUserId for the is_liked query
    }

    const posts = await allAsync(sql, params);
    
    // Map is_liked to boolean (sqlite returns 0 or 1)
    const formattedPosts = posts.map(post => ({
      ...post,
      is_liked: !!post.is_liked
    }));

    res.json(formattedPosts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred retrieving posts' });
  }
});

// Get specific user's posts
app.get('/api/users/:id/posts', optionalAuthenticate, async (req, res) => {
  const profileUserId = parseInt(req.params.id);
  const currentUserId = req.user ? req.user.id : null;

  try {
    const sql = `
      SELECT p.*, u.username, u.avatar_url,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id) as like_count,
        (SELECT COUNT(*) FROM comments WHERE post_id = p.id) as comment_count,
        (SELECT COUNT(*) FROM likes WHERE post_id = p.id AND user_id = ?) as is_liked
      FROM posts p
      JOIN users u ON p.user_id = u.id
      WHERE p.user_id = ?
      ORDER BY p.created_at DESC
    `;
    const posts = await allAsync(sql, [currentUserId, profileUserId]);
    
    res.json(posts.map(p => ({ ...p, is_liked: !!p.is_liked })));
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete Post
app.delete('/api/posts/:id', authenticateToken, async (req, res) => {
  const postId = parseInt(req.params.id);
  const userId = req.user.id;

  try {
    const post = await getAsync('SELECT user_id FROM posts WHERE id = ?', [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }
    if (post.user_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized to delete this post' });
    }

    await runAsync('DELETE FROM posts WHERE id = ?', [postId]);
    res.json({ success: true, message: 'Post deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});

// Like Post
app.post('/api/posts/:id/like', authenticateToken, async (req, res) => {
  const postId = parseInt(req.params.id);
  const userId = req.user.id;

  try {
    const post = await getAsync('SELECT id FROM posts WHERE id = ?', [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    await runAsync('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)', [userId, postId]);
    res.json({ success: true, message: 'Post liked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});

// Unlike Post
app.post('/api/posts/:id/unlike', authenticateToken, async (req, res) => {
  const postId = parseInt(req.params.id);
  const userId = req.user.id;

  try {
    await runAsync('DELETE FROM likes WHERE user_id = ? AND post_id = ?', [userId, postId]);
    res.json({ success: true, message: 'Post unliked' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error occurred' });
  }
});


// --- COMMENTS ROUTES ---

// Get Comments for a Post
app.get('/api/posts/:id/comments', async (req, res) => {
  const postId = parseInt(req.params.id);

  try {
    const comments = await allAsync(
      `SELECT c.*, u.username, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [postId]
    );
    res.json(comments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});

// Create Comment on a Post
app.post('/api/posts/:id/comments', authenticateToken, async (req, res) => {
  const postId = parseInt(req.params.id);
  const userId = req.user.id;
  const { content } = req.body;

  if (!content || !content.trim()) {
    return res.status(400).json({ error: 'Comment content cannot be empty' });
  }

  try {
    const post = await getAsync('SELECT id FROM posts WHERE id = ?', [postId]);
    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    const result = await runAsync(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postId, userId, content]
    );

    const comment = await getAsync(
      `SELECT c.*, u.username, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [result.id]
    );

    res.status(201).json(comment);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Database error' });
  }
});


// --- START SERVER ---
const start = async () => {
  try {
    await initDatabase();
    app.listen(PORT, () => {
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to initialize database tables:', err);
    process.exit(1);
  }
};

start();
