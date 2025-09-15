/**
 * DayFrame 简化版后端
 * 使用 JSONBin 或内存存储，无需任何云服务配置
 */

const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();

// 中间件
app.use(cors({
  origin: [/^chrome-extension:\/\//, /^edge-extension:\/\//, /http:\/\/localhost/],
  credentials: true
}));
app.use(express.json());

// 简单的内存存储（重启会丢失，但足够测试和个人使用）
const storage = {
  users: new Map(),  // 用户数据
  plans: new Map()   // 计划数据
};

// 生成token
function generateToken(deviceId) {
  return crypto.createHash('sha256')
    .update(deviceId + Date.now())
    .digest('hex');
}

// ====== API路由 ======

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok',
    storage: 'memory',
    users: storage.users.size,
    plans: storage.plans.size
  });
});

// 用户注册/登录
app.post('/api/auth/register', (req, res) => {
  const { deviceId } = req.body;
  
  if (!deviceId) {
    return res.status(400).json({ error: 'Device ID required' });
  }
  
  // 检查是否已存在
  let user = storage.users.get(deviceId);
  
  if (!user) {
    // 创建新用户
    user = {
      deviceId,
      token: generateToken(deviceId),
      createdAt: new Date()
    };
    storage.users.set(deviceId, user);
  }
  
  res.json({
    success: true,
    token: user.token,
    userId: deviceId
  });
});

// 保存计划
app.post('/api/plans', (req, res) => {
  const token = req.headers['x-auth-token'];
  const { plan } = req.body;
  
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  
  // 查找用户
  const user = Array.from(storage.users.values())
    .find(u => u.token === token);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  // 保存计划
  const planKey = `${user.deviceId}-${plan.date}`;
  storage.plans.set(planKey, {
    ...plan,
    userId: user.deviceId,
    updatedAt: new Date()
  });
  
  res.json({ 
    success: true,
    message: 'Plan saved'
  });
});

// 获取最新计划
app.get('/api/plans/latest', (req, res) => {
  const token = req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  
  // 查找用户
  const user = Array.from(storage.users.values())
    .find(u => u.token === token);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  // 获取用户的所有计划
  const userPlans = Array.from(storage.plans.entries())
    .filter(([key]) => key.startsWith(user.deviceId))
    .map(([_, plan]) => plan)
    .sort((a, b) => new Date(b.date) - new Date(a.date));
  
  if (userPlans.length === 0) {
    return res.status(404).json({ error: 'No plans found' });
  }
  
  res.json({ 
    success: true,
    plan: userPlans[0]
  });
});

// 获取所有计划（用于调试）
app.get('/api/plans/all', (req, res) => {
  const token = req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  
  const user = Array.from(storage.users.values())
    .find(u => u.token === token);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  const userPlans = Array.from(storage.plans.entries())
    .filter(([key]) => key.startsWith(user.deviceId))
    .map(([_, plan]) => plan);
  
  res.json({ 
    success: true,
    plans: userPlans
  });
});

// 清除用户数据
app.delete('/api/plans/all', (req, res) => {
  const token = req.headers['x-auth-token'];
  
  if (!token) {
    return res.status(401).json({ error: 'No token' });
  }
  
  const user = Array.from(storage.users.values())
    .find(u => u.token === token);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid token' });
  }
  
  // 删除用户的所有计划
  const keysToDelete = Array.from(storage.plans.keys())
    .filter(key => key.startsWith(user.deviceId));
  
  keysToDelete.forEach(key => storage.plans.delete(key));
  
  res.json({ 
    success: true,
    deleted: keysToDelete.length
  });
});

// ====== 导出 ======

// 支持 Vercel
module.exports = app;

// 如果直接运行，启动服务器
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log(`
╔════════════════════════════════════════╗
║                                        ║
║     DayFrame Backend Server            ║
║     Running on port ${PORT}              ║
║                                        ║
║     Health: http://localhost:${PORT}/api/health
║                                        ║
╚════════════════════════════════════════╝
    `);
  });
}