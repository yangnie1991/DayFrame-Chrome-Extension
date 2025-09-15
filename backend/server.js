/**
 * DayFrame 后端代理服务
 * 负责处理所有云同步请求，保护API密钥
 */

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors({
  origin: ['chrome-extension://*', 'http://localhost:*'],
  credentials: true
}));
app.use(express.json());

// 用户认证中间件
const authenticate = async (req, res, next) => {
  const token = req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'No authentication token provided' });
  }
  
  try {
    // 验证用户token（简单示例，实际应该用JWT）
    const userId = verifyUserToken(token);
    req.userId = userId;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Invalid authentication token' });
  }
};

// 生成用户Token（简化版）
function generateUserToken(deviceId) {
  const hash = crypto.createHash('sha256');
  hash.update(deviceId + process.env.SECRET_KEY);
  return hash.digest('hex');
}

// 验证用户Token
function verifyUserToken(token) {
  // 简化版验证，实际应该解析JWT
  return token; // 返回userId
}

// =====================================
// API 路由
// =====================================

// 用户注册/登录（获取token）
app.post('/api/auth/register', async (req, res) => {
  try {
    const { deviceId } = req.body;
    
    if (!deviceId) {
      return res.status(400).json({ error: 'Device ID required' });
    }
    
    // 生成用户token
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
    
    // 根据用户地区选择存储服务
    const region = await detectUserRegion(req);
    
    if (region === 'china') {
      // 使用腾讯云存储
      await saveToCloudBase(userId, plan);
    } else {
      // 使用GitHub Gist
      await saveToGitHub(userId, plan);
    }
    
    res.json({ success: true, message: 'Plan saved successfully' });
  } catch (error) {
    console.error('Save plan error:', error);
    res.status(500).json({ error: 'Failed to save plan' });
  }
});

// 获取计划
app.get('/api/plans/latest', authenticate, async (req, res) => {
  try {
    const userId = req.userId;
    const region = await detectUserRegion(req);
    
    let plan;
    if (region === 'china') {
      plan = await getFromCloudBase(userId);
    } else {
      plan = await getFromGitHub(userId);
    }
    
    res.json({ success: true, plan });
  } catch (error) {
    console.error('Get plan error:', error);
    res.status(500).json({ error: 'Failed to get plan' });
  }
});

// 同步计划
app.post('/api/plans/sync', authenticate, async (req, res) => {
  try {
    const { localPlan } = req.body;
    const userId = req.userId;
    
    // 获取远程计划
    const remotePlan = await getLatestPlan(userId);
    
    // 解决冲突
    const mergedPlan = resolveConflict(localPlan, remotePlan);
    
    // 保存合并后的计划
    await savePlan(userId, mergedPlan);
    
    res.json({ 
      success: true, 
      plan: mergedPlan,
      conflict: remotePlan !== null
    });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ error: 'Sync failed' });
  }
});

// =====================================
// 云服务集成
// =====================================

// GitHub Gist 集成
async function saveToGitHub(userId, plan) {
  const fetch = (await import('node-fetch')).default;
  const token = process.env.GITHUB_TOKEN;
  
  const gistData = {
    description: `DayFrame Plan - ${plan.date}`,
    public: false,
    files: {
      [`dayframe-${userId}-${plan.date}.json`]: {
        content: JSON.stringify(plan, null, 2)
      }
    }
  };
  
  const response = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers: {
      'Authorization': `token ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(gistData)
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.statusText}`);
  }
  
  return await response.json();
}

async function getFromGitHub(userId) {
  const fetch = (await import('node-fetch')).default;
  const token = process.env.GITHUB_TOKEN;
  
  // 获取用户的gists
  const response = await fetch('https://api.github.com/gists', {
    headers: {
      'Authorization': `token ${token}`,
    }
  });
  
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.statusText}`);
  }
  
  const gists = await response.json();
  
  // 查找最新的DayFrame计划
  const userGist = gists.find(g => 
    Object.keys(g.files).some(f => f.includes(`dayframe-${userId}`))
  );
  
  if (!userGist) {
    return null;
  }
  
  // 获取gist内容
  const gistResponse = await fetch(userGist.url, {
    headers: {
      'Authorization': `token ${token}`,
    }
  });
  
  const gistData = await gistResponse.json();
  const file = Object.values(gistData.files)[0];
  
  return JSON.parse(file.content);
}

// 腾讯云开发集成
async function saveToCloudBase(userId, plan) {
  // 这里需要集成腾讯云SDK
  // const tcb = require('@cloudbase/node-sdk');
  // const app = tcb.init({
  //   env: process.env.CLOUDBASE_ENV_ID,
  //   secretId: process.env.CLOUDBASE_SECRET_ID,
  //   secretKey: process.env.CLOUDBASE_SECRET_KEY,
  // });
  
  // const db = app.database();
  // await db.collection('dayframe-plans').doc(`${userId}-${plan.date}`).set(plan);
  
  console.log('CloudBase save simulated for:', userId);
  return { success: true };
}

async function getFromCloudBase(userId) {
  // 腾讯云SDK集成
  console.log('CloudBase get simulated for:', userId);
  return null;
}

// =====================================
// 辅助函数
// =====================================

// 检测用户地区
async function detectUserRegion(req) {
  // 通过IP地址检测
  const ip = req.headers['x-forwarded-for'] || req.connection.remoteAddress;
  
  // 简化版：通过请求头判断
  const acceptLanguage = req.headers['accept-language'] || '';
  const timezone = req.headers['x-timezone'] || '';
  
  if (acceptLanguage.includes('zh-CN') || timezone.includes('Asia/Shanghai')) {
    return 'china';
  }
  
  return 'global';
}

// 解决冲突
function resolveConflict(localPlan, remotePlan) {
  if (!remotePlan) return localPlan;
  if (!localPlan) return remotePlan;
  
  // 选择更新时间较新的
  const localTime = new Date(localPlan.updatedAt || localPlan.createdAt).getTime();
  const remoteTime = new Date(remotePlan.updatedAt || remotePlan.createdAt).getTime();
  
  return localTime > remoteTime ? localPlan : remotePlan;
}

async function getLatestPlan(userId) {
  try {
    const region = await detectUserRegion({ headers: {} });
    
    if (region === 'china') {
      return await getFromCloudBase(userId);
    } else {
      return await getFromGitHub(userId);
    }
  } catch (error) {
    console.error('Get latest plan error:', error);
    return null;
  }
}

async function savePlan(userId, plan) {
  const region = await detectUserRegion({ headers: {} });
  
  if (region === 'china') {
    await saveToCloudBase(userId, plan);
  } else {
    await saveToGitHub(userId, plan);
  }
}

// =====================================
// 服务器启动
// =====================================

app.listen(PORT, () => {
  console.log(`DayFrame backend server running on port ${PORT}`);
  console.log('Environment:', {
    hasGitHubToken: !!process.env.GITHUB_TOKEN,
    hasCloudBaseConfig: !!process.env.CLOUDBASE_ENV_ID,
    hasSecretKey: !!process.env.SECRET_KEY
  });
});

// 优雅关闭
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  app.close(() => {
    console.log('HTTP server closed');
  });
});