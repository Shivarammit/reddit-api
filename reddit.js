const axios = require('axios');

// Use old.reddit.com — much less aggressive blocking than www.reddit.com
const BASE = 'https://old.reddit.com';

const headers = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/html, */*',
  'Accept-Language': 'en-US,en;q=0.9',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Cache-Control': 'no-cache',
};

async function get(url) {
  const res = await axios.get(url, {
    headers,
    timeout: 15000,
    maxRedirects: 5,
  });
  return res.data;
}

async function getSubreddit(name) {
  const data = await get(`${BASE}/r/${name}/about.json`);
  const s = data.data;
  return {
    name: s.display_name,
    title: s.title,
    description: s.public_description,
    subscribers: s.subscribers,
    active_users: s.active_user_count,
    created_utc: s.created_utc,
    over18: s.over18,
    url: `https://reddit.com${s.url}`,
    icon: s.icon_img || s.community_icon || null,
  };
}

async function getPosts(subreddit, sort = 'hot', limit = 25) {
  const data = await get(`${BASE}/r/${subreddit}/${sort}.json?limit=${limit}`);
  return data.data.children.map(({ data: p }) => formatPost(p));
}

async function searchPosts(query, limit = 25, sort = 'relevance') {
  const q = encodeURIComponent(query);
  const data = await get(`${BASE}/search.json?q=${q}&limit=${limit}&sort=${sort}&type=link`);
  return data.data.children.map(({ data: p }) => formatPost(p));
}

async function getUserProfile(username) {
  const data = await get(`${BASE}/user/${username}/about.json`);
  const u = data.data;
  return {
    username: u.name,
    karma: {
      post: u.link_karma,
      comment: u.comment_karma,
      total: u.link_karma + u.comment_karma,
    },
    created_utc: u.created_utc,
    is_gold: u.is_gold,
    is_mod: u.is_mod,
    verified: u.verified,
    icon: u.icon_img || null,
  };
}

async function getComments(subreddit, postId, limit = 25) {
  const data = await get(`${BASE}/r/${subreddit}/comments/${postId}.json?limit=${limit}`);
  const comments = data[1].data.children;
  return comments
    .filter(c => c.kind === 't1')
    .map(({ data: c }) => ({
      id: c.id,
      author: c.author,
      body: c.body,
      score: c.score,
      created_utc: c.created_utc,
      replies: c.replies?.data?.children?.length || 0,
    }));
}

function formatPost(p) {
  return {
    id: p.id,
    title: p.title,
    author: p.author,
    subreddit: p.subreddit,
    url: `https://reddit.com${p.permalink}`,
    external_url: p.url,
    score: p.score,
    upvote_ratio: p.upvote_ratio,
    num_comments: p.num_comments,
    created_utc: p.created_utc,
    flair: p.link_flair_text || null,
    is_video: p.is_video,
    thumbnail: p.thumbnail || null,
    selftext: p.selftext?.slice(0, 500) || null,
  };
}

module.exports = { getSubreddit, getPosts, searchPosts, getUserProfile, getComments };