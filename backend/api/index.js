/**
 * DayFrame 统一API入口
 * 支持 Vercel 和腾讯云函数双平台部署
 */

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

// 创建Express应用
const app = express();

// 中间件配置
app.use(cors({
  origin: function(origin, callback) {
    // 允许Chrome扩展和开发环境
    const allowedOrigins = [
      /^chrome-extension:\/\//,
      /^edge-extension:\/\//,
      /^moz-extension:\/\//,
      /^http:\/\/localhost/
    ];
    
    if (!origin || allowedOrigins.some(pattern => pattern.test(origin))) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true
}));

app.use(express.json());

// 环境变量（Vercel和腾讯云都支持）
const SECRET_KEY = process.env.SECRET_KEY || 'default-secret-key';
const GITHUB_TOKEN = process.env.GITHUB_TOKEN;
const CLOUDBASE_ENV_ID = process.env.CLOUDBASE_ENV_ID;

// =====================================
// 工具函数
// =====================================

function generateUserToken(deviceId) {
  const hash = crypto.createHash('sha256');
  hash.update(deviceId + SECRET_KEY);
  return hash.digest('hex');
}

function verifyUserToken(token) {
  // 简化版验证
  return token;
}

async function detectUserRegion(req) {
  // 通过请求头判断地区
  const cfCountry = req.headers['cf-ipcountry']; // Cloudflare提供
  const acceptLanguage = req.headers['accept-language'] || '';
  const timezone = req.headers['x-timezone'] || '';
  
  // 中国地区判断
  if (cfCountry === 'CN' || 
      acceptLanguage.includes('zh-CN') || 
      timezone.includes('Asia/Shanghai')) {
    return 'china';
  }
  
  return 'global';
}

// =====================================
// 认证中间件
// =====================================

const authenticate = (req, res, next) => {
  const token = req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'No authentication token' });
  }
  
  try {
    const userId = verifyUserToken(token);
    req.userId = userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// =====================================
// API路由
// =====================================

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    platform: process.env.VERCEL ? 'vercel' : 'cloudbase',
    region: detectUserRegion(req),
    timestamp: Date.now()
  });
});

// 用户注册
app.post('/api/auth/register', async (req, res) => {
  try {
    const { deviceId } = req.body;
    
    if (!deviceId) {
      return res.status(400).json({ error: 'Device ID required' });
    }
    
    const token = generateUserToken(deviceId);
    
    res.json({
      success: true,
      token,
      userId: deviceId
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Registration failed' });
  }
});

// 保存计划
app.post('/api/plans', authenticate, async (req, res) => {
  try {
    const { plan } = req.body;
    const userId = req.userId;
    const region = await detectUserRegion(req);
    
    if (region === 'china' && CLOUDBASE_ENV_ID) {
      await saveToCloudBase(userId, plan);
    } else if (GITHUB_TOKEN) {
      await saveToGitHub(userId, plan);
    } else {
      // 降级到内存存储（仅用于测试）
      global.plans = global.plans || {};
      global.plans[userId] = plan;
    }
    
    res.json({ success: true, region });
  } catch (error) {
    console.error('Save error:', error);
    res.status(500).json({ error: error.message });
  }
});

// 获取计划
app.get('/api/plans/latest', authenticate, async (req, res) => {
  try {
    const userId = req.userId;
    const region = await detectUserRegion(req);
    
    let plan = null;
    
    if (region === 'china' && CLOUDBASE_ENV_ID) {
      plan = await getFromCloudBase(userId);
    } else if (GITHUB_TOKEN) {
      plan = await getFromGitHub(userId);
    } else {
      // 从内存获取（测试用）
      plan = global.plans?.[userId] || null;
    }
    
    if (!plan) {
      return res.status(404).json({ error: 'No plan found' });
    }
    
    res.json({ success: true, plan, region });
  } catch (error) {
    console.error('Get error:', error);
    res.status(500).json({ error: error.message });
  }
});

// =====================================
// GitHub存储实现
// =====================================

let gistCache = {};

async function saveToGitHub(userId, plan) {
  if (!GITHUB_TOKEN) throw new Error('GitHub token not configured');
  
  const fetch = (await import('node-fetch')).default;
  
  // 查找或创建Gist
  let gistId = gistCache[userId];
  
  const gistData = {
    description: `DayFrame Plan - ${plan.date}`,
    public: false,
    files: {
      [`dayframe-${userId}.json`]: {
        content: JSON.stringify(plan, null, 2)
      }
    }
  };
  
  const url = gistId 
    ? `https://api.github.com/gists/${gistId}`
    : 'https://api.github.com/gists';
  
  const response = await fetch(url, {
    method: gistId ? 'PATCH' : 'POST',
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gistData)
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.statusText}`);
  }
  
  const result = await response.json();
  gistCache[userId] = result.id;
  
  return result;
}

async function getFromGitHub(userId) {
  if (!GITHUB_TOKEN) return null;
  
  const fetch = (await import('node-fetch')).default;
  
  // 尝试从缓存获取
  const gistId = gistCache[userId];
  
  if (!gistId) {
    // 搜索用户的Gist
    const response = await fetch('https://api.github.com/gists', {
      headers: {
        'Authorization': `token ${GITHUB_TOKEN}`,
      }
    });
    
    if (!response.ok) return null;
    
    const gists = await response.json();
    const userGist = gists.find(g => 
      Object.keys(g.files).some(f => f.includes(`dayframe-${userId}`))
    );
    
    if (!userGist) return null;
    
    gistCache[userId] = userGist.id;
    
    const file = Object.values(userGist.files)[0];
    return JSON.parse(file.content);
  }
  
  // 直接获取
  const response = await fetch(`https://api.github.com/gists/${gistId}`, {
    headers: {
      'Authorization': `token ${GITHUB_TOKEN}`,
    }
  });
  
  if (!response.ok) return null;
  
  const gist = await response.json();
  const file = Object.values(gist.files)[0];
  
  return JSON.parse(file.content);
}

// =====================================
// 腾讯云存储实现
// =====================================

async function saveToCloudBase(userId, plan) {
  if (!CLOUDBASE_ENV_ID) throw new Error('CloudBase not configured');
  
  try {
    // 动态导入腾讯云SDK
    const tcb = require('@cloudbase/node-sdk');
    
    const app = tcb.init({
      env: CLOUDBASE_ENV_ID,
      secretId: process.env.CLOUDBASE_SECRET_ID,
      secretKey: process.env.CLOUDBASE_SECRET_KEY,
    });
    
    const db = app.database();
    const collection = db.collection('dayframe-plans');
    
    await collection.doc(`${userId}-${plan.date}`).set({
      ...plan,
      userId,
      updatedAt: new Date()
    });
    
    return { success: true };
  } catch (error) {
    console.error('CloudBase error:', error);
    throw error;
  }
}

async function getFromCloudBase(userId) {
  if (!CLOUDBASE_ENV_ID) return null;
  
  try {
    const tcb = require('@cloudbase/node-sdk');
    
    const app = tcb.init({
      env: CLOUDBASE_ENV_ID,
      secretId: process.env.CLOUDBASE_SECRET_ID,
      secretKey: process.env.CLOUDBASE_SECRET_KEY,
    });
    
    const db = app.database();
    const collection = db.collection('dayframe-plans');
    
    const result = await collection
      .where({ userId })
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();
    
    if (result.data.length === 0) return null;
    
    return result.data[0];
  } catch (error) {
    console.error('CloudBase error:', error);
    return null;
  }
}

// =====================================
// 导出处理函数
// =====================================

// Vercel需要默认导出
module.exports = app;

// 腾讯云函数需要main_handler
module.exports.main_handler = async (event, context) => {
  // 将云函数事件转换为Express请求
  const path = event.path || '/';
  const method = event.httpMethod || 'GET';
  const headers = event.headers || {};
  const body = event.body ? JSON.parse(event.body) : {};
  
  // 模拟Express请求
  const req = {
    path,
    method,
    headers,
    body,
    query: event.queryStringParameters || {}
  };
  
  // 模拟Express响应
  let responseData = null;
  const res = {
    status: (code) => ({
      json: (data) => {
        responseData = { statusCode: code, body: JSON.stringify(data) };
      }
    }),
    json: (data) => {
      responseData = { statusCode: 200, body: JSON.stringify(data) };
    }
  };
  
  // 路由到对应处理函数
  if (path === '/api/health') {
    app.handle(req, res);
  } else if (path === '/api/auth/register' && method === 'POST') {
    await app.handle(req, res);
  } else if (path === '/api/plans' && method === 'POST') {
    await app.handle(req, res);
  } else if (path === '/api/plans/latest' && method === 'GET') {
    await app.handle(req, res);
  }
  
  return responseData || {
    statusCode: 404,
    body: JSON.stringify({ error: 'Not found' })
  };
};