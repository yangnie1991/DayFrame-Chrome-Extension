# 🚀 DayFrame 后端部署指南

## 架构概述

```
┌─────────────┐     HTTPS      ┌──────────────┐
│   Chrome    │ ──────────────> │              │
│  Extension  │                 │   Backend    │
└─────────────┘                 │   Server     │
                                │              │
┌─────────────┐                 │  (Node.js)   │
│    Edge     │ ──────────────> │              │
│  Extension  │     HTTPS       └──────┬───────┘
└─────────────┘                        │
                                       │ API密钥在这里
                                       ↓
                          ┌────────────┴────────────┐
                          │                         │
                    ┌─────▼──────┐          ┌──────▼──────┐
                    │  GitHub    │          │  腾讯云开发  │
                    │   Gist     │          │  CloudBase  │
                    └────────────┘          └─────────────┘
```

## 部署选项

### 选项 1：Vercel（推荐，免费）

1. **准备工作**
```bash
# 安装 Vercel CLI
npm i -g vercel

# 进入后端目录
cd backend
```

2. **创建 vercel.json**
```json
{
  "version": 2,
  "builds": [
    {
      "src": "server.js",
      "use": "@vercel/node"
    }
  ],
  "routes": [
    {
      "src": "/api/(.*)",
      "dest": "/server.js"
    }
  ]
}
```

3. **部署**
```bash
vercel

# 设置环境变量
vercel env add GITHUB_TOKEN
vercel env add SECRET_KEY
vercel env add CLOUDBASE_ENV_ID
```

4. **获取URL**
部署后获得：`https://dayframe-backend.vercel.app`

### 选项 2：Railway（简单，有免费额度）

1. **安装Railway CLI**
```bash
npm install -g @railway/cli
```

2. **部署**
```bash
railway login
railway init
railway up

# 设置环境变量
railway variables set GITHUB_TOKEN=xxx
railway variables set SECRET_KEY=xxx
```

3. **获取URL**
Railway自动分配：`https://dayframe.up.railway.app`

### 选项 3：腾讯云函数（国内推荐）

1. **创建 serverless.yml**
```yaml
app: dayframe-backend
stage: prod

component: scf
name: dayframe-api

inputs:
  name: ${name}
  runtime: Nodejs16.13
  region: ap-shanghai
  handler: server.handler
  events:
    - apigw:
        parameters:
          endpoints:
            - path: /api
              method: ANY
  environment:
    variables:
      GITHUB_TOKEN: ${env.GITHUB_TOKEN}
      SECRET_KEY: ${env.SECRET_KEY}
```

2. **部署**
```bash
# 安装 Serverless Framework
npm install -g serverless

# 部署
serverless deploy
```

### 选项 4：自建服务器（完全控制）

1. **服务器要求**
- Ubuntu 20.04+ 或 CentOS 7+
- Node.js 14+
- Nginx（反向代理）
- PM2（进程管理）

2. **部署脚本**
```bash
# 安装依赖
sudo apt update
sudo apt install nodejs npm nginx

# 安装PM2
npm install -g pm2

# 克隆代码
git clone https://github.com/yourusername/dayframe-backend.git
cd dayframe-backend/backend

# 安装项目依赖
npm install

# 配置环境变量
cp .env.example .env
nano .env  # 编辑密钥

# 启动服务
pm2 start server.js --name dayframe-backend
pm2 save
pm2 startup
```

3. **Nginx配置**
```nginx
server {
    listen 80;
    server_name api.dayframe.com;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

4. **SSL证书（Let's Encrypt）**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d api.dayframe.com
```

## 环境变量配置

### 必需的环境变量

| 变量名 | 说明 | 获取方式 |
|--------|------|----------|
| `SECRET_KEY` | JWT签名密钥 | 随机生成32位字符串 |
| `GITHUB_TOKEN` | GitHub API Token | https://github.com/settings/tokens |
| `CLOUDBASE_ENV_ID` | 腾讯云环境ID | 腾讯云控制台 |
| `CLOUDBASE_SECRET_ID` | 腾讯云SecretId | 腾讯云访问管理 |
| `CLOUDBASE_SECRET_KEY` | 腾讯云SecretKey | 腾讯云访问管理 |

### 生成安全密钥
```bash
# 生成SECRET_KEY
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 前端配置

1. **更新扩展配置**

在 `src/config.ts` 中：
```typescript
export const API_URL = process.env.NODE_ENV === 'production'
  ? 'https://api.dayframe.com'  // 你的后端URL
  : 'http://localhost:3000';
```

2. **重新构建扩展**
```bash
npm run build
```

## 监控和维护

### 健康检查
```bash
# 添加健康检查端点
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: Date.now(),
    uptime: process.uptime()
  });
});
```

### 日志管理
```bash
# 使用PM2查看日志
pm2 logs dayframe-backend

# 设置日志轮转
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
```

### 性能监控
```bash
# PM2监控
pm2 monit

# 或使用在线监控
pm2 link <secret_key> <public_key>
```

## 安全建议

### 1. 限流保护
```javascript
const rateLimit = require('express-rate-limit');

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15分钟
  max: 100 // 限制100个请求
});

app.use('/api', limiter);
```

### 2. CORS配置
```javascript
app.use(cors({
  origin: [
    'chrome-extension://你的扩展ID',
    'edge-extension://你的扩展ID'
  ],
  credentials: true
}));
```

### 3. 输入验证
```javascript
const { body, validationResult } = require('express-validator');

app.post('/api/plans',
  body('plan').isObject(),
  body('plan.date').isISO8601(),
  (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }
    // 处理请求
  }
);
```

## 故障排查

### 常见问题

1. **CORS错误**
   - 检查扩展ID是否正确
   - 确认CORS配置包含你的扩展

2. **认证失败**
   - 检查SECRET_KEY是否设置
   - 清除扩展本地存储重新认证

3. **GitHub API限流**
   - 使用缓存减少API调用
   - 考虑使用GitHub App而不是个人token

4. **腾讯云连接失败**
   - 检查环境ID和密钥
   - 确认IP白名单设置

## 成本估算

| 方案 | 月成本 | 适合场景 |
|------|--------|----------|
| Vercel | $0（免费套餐） | 个人项目 |
| Railway | $0-5（有免费额度） | 小型项目 |
| 腾讯云函数 | ¥0-10（按量计费） | 国内用户 |
| VPS | $5-20 | 需要完全控制 |

## 扩展配置

部署完成后，在Chrome扩展中配置后端URL：

1. 打开扩展设置
2. 输入后端API地址
3. 测试连接
4. 开始使用云同步！

---

💡 **提示**：建议先在本地测试，确认功能正常后再部署到生产环境。