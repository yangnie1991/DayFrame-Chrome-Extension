# 🌐 DayFrame 双线部署指南

## 架构说明

DayFrame 采用**双线部署**架构，为全球用户提供最佳访问体验：

- 🌍 **Vercel**：服务国外用户，使用 GitHub Gist 存储
- 🇨🇳 **腾讯云函数**：服务国内用户，使用腾讯云数据库

前端会**自动检测用户地区**并选择最快的后端服务器。

## 快速开始

### 1️⃣ 准备工作

```bash
# 克隆项目
git clone https://github.com/yourusername/dayframe-extension.git
cd dayframe-extension/backend

# 安装依赖
npm install
```

### 2️⃣ 配置环境变量

创建 `.env` 文件：

```bash
# 通用配置
SECRET_KEY=生成一个32位随机字符串

# GitHub配置（国外用户）
GITHUB_TOKEN=你的GitHub Personal Access Token

# 腾讯云配置（国内用户）
CLOUDBASE_ENV_ID=你的云开发环境ID
CLOUDBASE_SECRET_ID=你的SecretId
CLOUDBASE_SECRET_KEY=你的SecretKey
```

生成 SECRET_KEY：
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 3️⃣ 一键部署

```bash
# 运行部署脚本
./deploy.sh

# 选择部署目标：
# 1) 仅 Vercel（国外）
# 2) 仅腾讯云（国内）  
# 3) 双线部署（推荐）
```

## 详细部署步骤

### Vercel 部署（国外）

#### 方法一：命令行部署

```bash
# 安装 Vercel CLI
npm i -g vercel

# 登录
vercel login

# 部署
vercel

# 设置环境变量
vercel env add SECRET_KEY production
vercel env add GITHUB_TOKEN production

# 部署到生产环境
vercel --prod
```

#### 方法二：GitHub 集成

1. 访问 [vercel.com](https://vercel.com)
2. 导入 GitHub 仓库
3. 设置环境变量：
   - `SECRET_KEY`
   - `GITHUB_TOKEN`
4. 点击 Deploy

部署后获得URL：`https://dayframe-api.vercel.app`

### 腾讯云函数部署（国内）

#### 1. 安装 Serverless Framework

```bash
npm install -g serverless
```

#### 2. 配置认证

```bash
# 方法一：扫码授权
serverless login

# 方法二：密钥配置
serverless config credentials \
  --provider tencent \
  --key YOUR_SECRET_ID \
  --secret YOUR_SECRET_KEY
```

#### 3. 部署函数

```bash
# 设置环境变量
export SECRET_KEY=你的密钥
export CLOUDBASE_ENV_ID=你的环境ID
export CLOUDBASE_SECRET_ID=你的SecretId
export CLOUDBASE_SECRET_KEY=你的SecretKey

# 部署
serverless deploy
```

#### 4. 获取API网关地址

部署成功后，在控制台查看API网关地址：
- 登录 [腾讯云控制台](https://console.cloud.tencent.com/scf)
- 找到 `dayframe-api` 函数
- 查看触发器中的API网关地址

## 前端配置

### 1. 更新后端地址

编辑 `src/services/smartBackend.ts`：

```typescript
const BACKENDS = {
  vercel: {
    url: 'https://dayframe-api.vercel.app/api',  // Vercel地址
  },
  tencent: {
    url: 'https://service-xxxxx.sh.apigw.tencentcs.com/release/api',  // 腾讯云地址
  }
};
```

### 2. 重新构建扩展

```bash
cd ..
npm run build
```

### 3. 更新扩展

1. 打开 `chrome://extensions/`
2. 点击"刷新"按钮
3. 测试云同步功能

## 功能测试

### 测试 Vercel

```bash
# 健康检查
curl https://dayframe-api.vercel.app/api/health

# 返回
{
  "status": "ok",
  "platform": "vercel",
  "region": "global"
}
```

### 测试腾讯云

```bash
# 健康检查
curl https://[你的API网关地址]/api/health

# 返回
{
  "status": "ok",
  "platform": "cloudbase",
  "region": "china"
}
```

## 监控和维护

### Vercel 监控

- 访问 [Vercel Dashboard](https://vercel.com/dashboard)
- 查看函数调用次数、错误率、响应时间
- 设置告警通知

### 腾讯云监控

- 访问 [云函数控制台](https://console.cloud.tencent.com/scf)
- 查看调用量、错误次数、运行时间
- 配置告警策略

## 成本预估

| 服务 | 免费额度 | 超出价格 | 预估月成本 |
|------|---------|---------|-----------|
| **Vercel** | 100GB带宽/月<br>100万次请求/月 | $0.15/GB<br>$0.40/百万次 | $0（个人使用） |
| **腾讯云函数** | 100万次调用/月<br>40万GB-s/月 | ¥0.133/万次<br>¥0.00011/GB-s | ¥0（个人使用） |
| **GitHub** | 无限Gist | 免费 | $0 |
| **腾讯云数据库** | 1GB存储 | ¥0.07/GB/天 | ¥2.1/月 |

## 故障排查

### 常见问题

#### 1. CORS 错误
```javascript
// 确保允许扩展访问
cors({
  origin: [
    /^chrome-extension:\/\//,
    /^edge-extension:\/\//
  ]
})
```

#### 2. 认证失败
- 检查 SECRET_KEY 是否一致
- 清除扩展本地存储重试

#### 3. 地区检测错误
- 用户可手动切换：设置 → 选择服务器

#### 4. API限流
- GitHub: 5000次/小时（带token）
- 腾讯云：可配置

## 高级配置

### 自定义域名

#### Vercel
```bash
vercel domains add api.dayframe.com
```

#### 腾讯云
在API网关配置自定义域名

### 备份策略

```javascript
// 双重备份
if (region === 'china') {
  await saveToCloudBase(plan);  // 主存储
  await saveToGitHub(plan);      // 备份
}
```

### 数据迁移

```bash
# 导出数据
node scripts/export.js

# 导入数据
node scripts/import.js
```

## 安全建议

1. **定期更换 SECRET_KEY**
2. **使用 HTTPS/SSL**
3. **启用限流保护**
4. **监控异常请求**
5. **定期备份数据**

## 技术支持

- 📧 Email: support@dayframe.com
- 💬 GitHub Issues: [提交问题](https://github.com/yourusername/dayframe/issues)
- 📖 文档：[在线文档](https://docs.dayframe.com)

---

🎉 **恭喜！** 你已经成功部署了 DayFrame 的双线后端服务，全球用户都能享受极速同步体验！