const http = require('http');

const PORT = process.env.PORT || 3000;
const BASE_URL = `http://localhost:${PORT}`;

// Helper function to perform HTTP requests using native 'http'
function apiRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const payload = data ? JSON.stringify(data) : '';
    const headers = {
      'Accept': 'application/json',
    };

    if (data) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const options = {
      hostname: 'localhost',
      port: PORT,
      path: path,
      method: method,
      headers: headers,
    };

    const req = http.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => {
        responseData += chunk;
      });

      res.on('end', () => {
        let parsed = null;
        try {
          if (responseData) {
            parsed = JSON.parse(responseData);
          }
        } catch (e) {
          // If not JSON, return raw text
          parsed = responseData;
        }
        resolve({
          status: res.statusCode,
          headers: res.headers,
          body: parsed,
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (data) {
      req.write(payload);
    }
    req.end();
  });
}

// Simple test assertion helper
function assert(condition, message) {
  if (!condition) {
    console.error(`❌ Assertion Failed: ${message}`);
    process.exit(1);
  } else {
    console.log(`✅ ${message}`);
  }
}

async function runTests() {
  console.log('--- Starting Integration Tests for VibeNet ---\n');

  let aliceToken = null;
  let bobToken = null;
  let aliceId = null;
  let bobId = null;
  let postId = null;

  try {
    // 1. Register Alice
    const regAlice = await apiRequest('POST', '/api/auth/register', {
      username: 'alice_vibe',
      email: 'alice@vibe.net',
      password: 'password123',
    });
    assert(regAlice.status === 201, 'Register Alice returns 201 Created');
    assert(regAlice.body.token, 'Register Alice returns a JWT token');
    assert(regAlice.body.user.username === 'alice_vibe', 'Register Alice returns correct username');
    aliceToken = regAlice.body.token;
    aliceId = regAlice.body.user.id;

    // 2. Register Bob
    const regBob = await apiRequest('POST', '/api/auth/register', {
      username: 'bob_vibe',
      email: 'bob@vibe.net',
      password: 'password456',
    });
    assert(regBob.status === 201, 'Register Bob returns 201 Created');
    bobToken = regBob.body.token;
    bobId = regBob.body.user.id;

    // 3. Login Alice
    const loginAlice = await apiRequest('POST', '/api/auth/login', {
      usernameOrEmail: 'alice_vibe',
      password: 'password123',
    });
    assert(loginAlice.status === 200, 'Login Alice returns 200 OK');
    assert(loginAlice.body.token, 'Login Alice returns JWT token');
    aliceToken = loginAlice.body.token; // Refresh token

    // 4. Create Post as Alice
    const createPost = await apiRequest('POST', '/api/posts', {
      content: 'Hey net! This is my first vibe. Let\'s see how this works!',
      image_url: 'https://images.unsplash.com/photo-1518770660439-4636190af475',
    }, aliceToken);
    assert(createPost.status === 201, 'Create Post returns 201 Created');
    assert(createPost.body.content.includes('first vibe'), 'Post content matches');
    assert(createPost.body.username === 'alice_vibe', 'Post author matches Alice');
    postId = createPost.body.id;

    // 5. Get feed as Bob (unliked and unfollowed yet)
    const getExploreFeed = await apiRequest('GET', '/api/posts?feed=explore', null, bobToken);
    assert(getExploreFeed.status === 200, 'Get Explore Feed returns 200 OK');
    assert(Array.isArray(getExploreFeed.body), 'Feed is an array');
    const postInFeed = getExploreFeed.body.find(p => p.id === postId);
    assert(postInFeed !== undefined, 'Alice\'s post is visible in Explore Feed');
    assert(postInFeed.like_count === 0, 'Initial post like count is 0');
    assert(postInFeed.is_liked === false, 'Post is not liked by Bob yet');

    // 6. Like Alice's Post as Bob
    const likePost = await apiRequest('POST', `/api/posts/${postId}/like`, null, bobToken);
    assert(likePost.status === 200, 'Like post returns 200 OK');

    // 7. Verify Like was saved and counts updated
    const getExploreFeed2 = await apiRequest('GET', '/api/posts?feed=explore', null, bobToken);
    const postInFeedLiked = getExploreFeed2.body.find(p => p.id === postId);
    assert(postInFeedLiked.like_count === 1, 'Post like count is updated to 1');
    assert(postInFeedLiked.is_liked === true, 'Post is registered as liked by Bob');

    // 8. Comment on Alice's Post as Bob
    const addComment = await apiRequest('POST', `/api/posts/${postId}/comments`, {
      content: 'Epic vibe Alice! Welcome to VibeNet.',
    }, bobToken);
    assert(addComment.status === 201, 'Comment returns 201 Created');
    assert(addComment.body.content === 'Epic vibe Alice! Welcome to VibeNet.', 'Comment text matches');
    assert(addComment.body.username === 'bob_vibe', 'Comment author matches Bob');

    // 9. Verify comments can be retrieved
    const getComments = await apiRequest('GET', `/api/posts/${postId}/comments`);
    assert(getComments.status === 200, 'Get comments returns 200 OK');
    assert(getComments.body.length === 1, 'Comments array size is 1');
    assert(getComments.body[0].content.includes('Epic vibe'), 'Retrieved comment text matches');

    // 10. Follow Alice as Bob
    const followUser = await apiRequest('POST', `/api/users/${aliceId}/follow`, null, bobToken);
    assert(followUser.status === 200, 'Follow Alice returns 200 OK');

    // 11. Verify Alice's profile shows Bob is following
    const getAliceProfile = await apiRequest('GET', `/api/users/${aliceId}`, null, bobToken);
    assert(getAliceProfile.status === 200, 'Get Alice Profile returns 200 OK');
    assert(getAliceProfile.body.followers_count === 1, 'Alice has 1 follower');
    assert(getAliceProfile.body.is_following === true, 'Bob is registered as following Alice');

    // 12. Get Bob's Following Feed
    const getFollowingFeed = await apiRequest('GET', '/api/posts?feed=following', null, bobToken);
    assert(getFollowingFeed.status === 200, 'Get Following Feed returns 200 OK');
    assert(getFollowingFeed.body.some(p => p.id === postId), 'Alice\'s post shows up in Bob\'s Following Feed');

    // 13. Unfollow Alice as Bob
    const unfollowUser = await apiRequest('POST', `/api/users/${aliceId}/unfollow`, null, bobToken);
    assert(unfollowUser.status === 200, 'Unfollow Alice returns 200 OK');

    // 14. Verify Alice's profile shows Bob unfollowed
    const getAliceProfile2 = await apiRequest('GET', `/api/users/${aliceId}`, null, bobToken);
    assert(getAliceProfile2.body.followers_count === 0, 'Alice has 0 followers now');
    assert(getAliceProfile2.body.is_following === false, 'Bob is registered as NOT following Alice');

    console.log('\n🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! 🎉');
    process.exit(0);

  } catch (err) {
    console.error('Test execution failed with error:', err);
    process.exit(1);
  }
}

// Run tests
runTests();
