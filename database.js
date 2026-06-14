const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcryptjs');

const dbPath = process.env.DATABASE_PATH || path.resolve(__dirname, 'database.db');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to database:', err.message);
  } else {
    console.log('Connected to SQLite database at:', dbPath);
  }
});

// Wrap sqlite3 queries in Promises for cleaner async/await syntax
const runAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
      } else {
        resolve({ id: this.lastID, changes: this.changes });
      }
    });
  });
};

const getAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) {
        reject(err);
      } else {
        resolve(row);
      }
    });
  });
};

const allAsync = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) {
        reject(err);
      } else {
        resolve(rows);
      }
    });
  });
};

// Initial database seeding script
const seedData = async () => {
  console.log('Seeding initial mock users, follows, and posts...');
  const hash = await bcrypt.hash('password123', 10);
  
  // 1. Insert 8 Mock Users
  const users = [
    { username: 'cyber_samurai', email: 'sam@cyber.net', bio: 'Coding in the shadows of Neo-Tokyo. Cyberpunk enthusiast. 👾', avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=sam' },
    { username: 'lofi_girl', email: 'lofi@dream.net', bio: 'Studying/Relaxing with lofi beats. Grab a coffee and stay a while. ☕🎶', avatar_url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=lofigirl' },
    { username: 'pixel_art_guy', email: 'pixel@retro.net', bio: 'Drawing the world 8-bits at a time. Pixel retro gamer. 🎨🎮', avatar_url: 'https://api.dicebear.com/7.x/pixel-art/svg?seed=pixel' },
    { username: 'astro_explorer', email: 'astro@star.net', bio: 'Staring at the stars. Nebula photographer and space traveller. 🚀🌌', avatar_url: 'https://api.dicebear.com/7.x/avataaars/svg?seed=astro' },
    { username: 'chef_vibe', email: 'chef@food.net', bio: 'Culinary explorer. Plating aesthetics and delicious vibes. 🍜🍰', avatar_url: 'https://api.dicebear.com/7.x/adventurer/svg?seed=chef' },
    { username: 'nature_ranger', email: 'forest@trail.net', bio: 'Hiker, climber, explorer. Let\'s find some green trails. 🌲🧗', avatar_url: 'https://api.dicebear.com/7.x/lorelei/svg?seed=ranger' },
    { username: 'synthwave_kid', email: 'synth@neon.net', bio: 'Synthesizers, magenta lights, and retro cars. Retro is a state of mind. 🌅🏎️', avatar_url: 'https://api.dicebear.com/7.x/bottts/svg?seed=synth' },
    { username: 'beatmaker', email: 'beats@music.net', bio: 'MPC producer, vinyl record collector. Audio wizard. 🎹🎧', avatar_url: 'https://api.dicebear.com/7.x/shapes/svg?seed=beats' }
  ];

  const userIds = {};
  for (const u of users) {
    const res = await runAsync(
      'INSERT INTO users (username, email, password_hash, bio, avatar_url) VALUES (?, ?, ?, ?, ?)',
      [u.username, u.email, hash, u.bio, u.avatar_url]
    );
    userIds[u.username] = res.id;
  }

  // 2. Insert Follow Relationships (create mutual follower meshes)
  const follows = [
    ['cyber_samurai', 'synthwave_kid'],
    ['cyber_samurai', 'pixel_art_guy'],
    ['lofi_girl', 'beatmaker'],
    ['lofi_girl', 'astro_explorer'],
    ['pixel_art_guy', 'cyber_samurai'],
    ['pixel_art_guy', 'synthwave_kid'],
    ['astro_explorer', 'lofi_girl'],
    ['chef_vibe', 'nature_ranger'],
    ['nature_ranger', 'chef_vibe'],
    ['synthwave_kid', 'cyber_samurai'],
    ['synthwave_kid', 'pixel_art_guy'],
    ['beatmaker', 'lofi_girl'],
    ['beatmaker', 'synthwave_kid']
  ];
  for (const [f1, f2] of follows) {
    await runAsync('INSERT OR IGNORE INTO follows (follower_id, following_id) VALUES (?, ?)', [userIds[f1], userIds[f2]]);
  }

  // 3. Insert Posts with Rich Media (images, videos, YouTube) and Vibe Moods
  const posts = [
    {
      username: 'cyber_samurai',
      content: 'Just deployed the neural gateway on node-10. Let\'s see if it holds up under cyberload. 💻🔌',
      image_url: 'https://images.unsplash.com/photo-1515879218367-8466d910aaa4',
      vibe_mood: 'hype'
    },
    {
      username: 'lofi_girl',
      content: 'Coffee is hot, playlist is loaded. Ready to dive deep into some CSS animations today. Who is coding with me? ☕📝',
      image_url: '',
      vibe_mood: 'lofi'
    },
    {
      username: 'pixel_art_guy',
      content: 'My new 8-bit retro arcade interface mockup! Reminds me of the good old days in the nineties. 🕹️🎮',
      image_url: 'https://images.unsplash.com/photo-1550745165-9bc0b252726f',
      vibe_mood: 'retro'
    },
    {
      username: 'astro_explorer',
      content: 'Captured a stunning view of the Orion Nebula tonight. Space is so beautifully massive. 🌌🔭',
      image_url: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa',
      vibe_mood: 'chill'
    },
    {
      username: 'chef_vibe',
      content: 'Homemade ramen bowl with customized dark broth. The perfect comfort food for a rainy Sunday! 🍜🍥',
      image_url: 'https://images.unsplash.com/photo-1569718212165-3a8278d5f624',
      vibe_mood: 'chill'
    },
    {
      username: 'nature_ranger',
      content: 'Summitted Mount Rainier early this morning! The temperature was freezing but the sunrise view was spectacular. 🏔️🌅',
      image_url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b',
      vibe_mood: 'hype'
    },
    {
      username: 'synthwave_kid',
      content: 'Sunset cruising with the synthesizers turned up high. Pure cyber-aesthetic ride. 🏎️🌅🎵',
      image_url: 'https://images.unsplash.com/photo-1511512578047-dfb367046420',
      vibe_mood: 'retro'
    },
    {
      username: 'beatmaker',
      content: 'Testing a custom loop layout for a nature lofi theme. Look at this relaxing loop flow. 🏔️🌊',
      image_url: 'https://www.w3schools.com/html/mov_bbb.mp4', // Direct video mp4 link
      vibe_mood: 'chill'
    },
    {
      username: 'synthwave_kid',
      content: 'Listen to this awesome synthwave track visualizer. Synthesizers are future-retro magic. 🎹🌌',
      image_url: 'https://www.youtube.com/embed/MV2n36V5T88', // YouTube embed
      vibe_mood: 'retro'
    },
    {
      username: 'cyber_samurai',
      content: 'Aesthetic room setup completed. Neon LEDs are fully synchronized with my terminal color theme. 🔥💻',
      image_url: 'https://images.unsplash.com/photo-1542751371-adc38448a05e',
      vibe_mood: 'hype'
    }
  ];

  const postIds = {};
  for (let i = 0; i < posts.length; i++) {
    const p = posts[i];
    const res = await runAsync(
      'INSERT INTO posts (user_id, content, image_url, vibe_mood) VALUES (?, ?, ?, ?)',
      [userIds[p.username], p.content, p.image_url, p.vibe_mood]
    );
    postIds[i] = res.id;
  }

  // 4. Insert Comments
  const comments = [
    { postIndex: 0, username: 'synthwave_kid', content: 'That looks sick! Code looks extremely clean.' },
    { postIndex: 0, username: 'pixel_art_guy', content: 'Cyber-Samurai strikes again!' },
    { postIndex: 1, username: 'beatmaker', content: 'Lovin\' the study aesthetic. Grab one for me too!' },
    { postIndex: 2, username: 'cyber_samurai', content: 'Amazing details. The color palette selection is retro gold!' },
    { postIndex: 3, username: 'astro_explorer', content: 'Cosmic scale is mind-blowing.' },
    { postIndex: 4, username: 'chef_vibe', content: 'Recipe when? I need to cook this!' },
    { postIndex: 7, username: 'lofi_girl', content: 'The background loop is incredibly relaxing!' }
  ];

  for (const c of comments) {
    await runAsync(
      'INSERT INTO comments (post_id, user_id, content) VALUES (?, ?, ?)',
      [postIds[c.postIndex], userIds[c.username], c.content]
    );
  }

  // 5. Insert Likes
  const likes = [
    { postIndex: 0, username: 'synthwave_kid' },
    { postIndex: 0, username: 'pixel_art_guy' },
    { postIndex: 1, username: 'beatmaker' },
    { postIndex: 1, username: 'astro_explorer' },
    { postIndex: 1, username: 'cyber_samurai' },
    { postIndex: 2, username: 'cyber_samurai' },
    { postIndex: 2, username: 'synthwave_kid' },
    { postIndex: 3, username: 'lofi_girl' },
    { postIndex: 4, username: 'nature_ranger' },
    { postIndex: 7, username: 'lofi_girl' },
    { postIndex: 7, username: 'synthwave_kid' },
    { postIndex: 8, username: 'cyber_samurai' }
  ];

  for (const l of likes) {
    await runAsync('INSERT OR IGNORE INTO likes (user_id, post_id) VALUES (?, ?)', [userIds[l.username], postIds[l.postIndex]]);
  }

  console.log('Database seeded with rich initial mock data successfully.');
};

// Initialize database schema
const initDatabase = async () => {
  // Enable foreign keys
  await runAsync('PRAGMA foreign_keys = ON;');

  // Create Users table
  await runAsync(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      bio TEXT DEFAULT '',
      avatar_url TEXT DEFAULT '',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create Posts table
  await runAsync(`
    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      image_url TEXT DEFAULT '',
      vibe_mood TEXT DEFAULT 'default',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create Comments table
  await runAsync(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL,
      user_id INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  // Create Likes table (composite primary key)
  await runAsync(`
    CREATE TABLE IF NOT EXISTS likes (
      user_id INTEGER NOT NULL,
      post_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (user_id, post_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
    )
  `);

  // Create Follows table (composite primary key)
  await runAsync(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER NOT NULL,
      following_id INTEGER NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (follower_id, following_id),
      FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (following_id) REFERENCES users(id) ON DELETE CASCADE
    )
  `);

  console.log('Database schema successfully initialized.');

  // Perform seeding check
  const userCount = await getAsync('SELECT COUNT(*) as count FROM users');
  if (userCount.count === 0) {
    await seedData();
  }
};

module.exports = {
  db,
  runAsync,
  getAsync,
  allAsync,
  initDatabase,
};
