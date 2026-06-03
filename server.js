require('dotenv').config();
const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { getSubreddit, getPosts, searchPosts, getUserProfile, getComments } = require('./reddit');

const app = express();
app.use(cors());
app.use(express.json());

const limiter = rateLimit({
  windowMs: 60 * 1000,
  max: 100,
  message: { error: 'Too many requests, please try again later.' }
});
app.use(limiter);

// Health check
app.get('/', (req, res) => {
  res.json({ status: 'ok', message: 'Reddit API is running', version: '1.0.0' });
});

// GET /subreddit/:name
// Returns subreddit info: title, description, subscribers, etc.
app.get('/subreddit/:name', async (req, res) => {
  try {
    const data = await getSubreddit(req.params.name);
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// GET /posts/:subreddit
// Returns posts. Query: ?sort=hot&limit=10
// sort options: hot, new, top, rising
app.get('/posts/:subreddit', async (req, res) => {
  try {
    const sort = ['hot', 'new', 'top', 'rising'].includes(req.query.sort) ? req.query.sort : 'hot';
    const limit = Math.min(parseInt(req.query.limit) || 25, 100);
    const data = await getPosts(req.params.subreddit, sort, limit);
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// GET /search
// Search Reddit posts. Query: ?q=keyword&limit=20&sort=relevance
app.get('/search', async (req, res) => {
  try {
    if (!req.query.q) return res.status(400).json({ error: 'Missing query param: q' });
    const limit = Math.min(parseInt(req.query.limit) || 25, 100);
    const sort = req.query.sort || 'relevance';
    const data = await searchPosts(req.query.q, limit, sort);
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// GET /user/:username
// Returns Reddit user profile info
app.get('/user/:username', async (req, res) => {
  try {
    const data = await getUserProfile(req.params.username);
    res.json({ success: true, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

// GET /comments/:subreddit/:postId
// Returns comments for a post
app.get('/comments/:subreddit/:postId', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 25, 100);
    const data = await getComments(req.params.subreddit, req.params.postId, limit);
    res.json({ success: true, count: data.length, data });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Reddit API running on port ${PORT}`));
