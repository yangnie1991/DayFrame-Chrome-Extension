# 🚀 DayFrame 快速开始指南

## 第一部分：部署后端（5分钟）

### 选项 A：Vercel 部署（推荐，免费）

```bash
# 1. 进入后端目录
cd backend

# 2. 安装 Vercel
npm install -g vercel

# 3. 部署（会自动打开浏览器登录）
vercel

# 问题回答：
# ? Set up and deploy "~/DayFrame-Chrome-Extension/backend"? [Y/n] → 按 Y
# ? Which scope do you want to deploy to? → 选择你的用户名
# ? Link to existing project? [y/N] → 按 N
# ? What's your project's name? → 按回车（默认）
# ? In which directory is your code located? → 按回车（默认）

# 4. 等待部署完成，会显示：
# ✅ Production: https://你的项目名.vercel.app
```

**记住这个地址！** 比如：`https://dayframe-backend.vercel.app`

### 选项 B：本地运行（开发测试）

```bash
# 1. 进入后端目录
cd backend

# 2. 安装依赖
npm install

# 3. 启动服务器
node simple-server.js

# 看到这个就成功了：
# ╔════════════════════════════════════════╗
# ║     DayFrame Backend Server            ║
# ║     Running on port 3000                ║
# ╚════════════════════════════════════════╝
```

后端地址：`http://localhost:3000`

---

## 第二部分：配置前端（2分钟）

### 1. 更新配置文件

编辑 `src/config.ts`：

```typescript
export const API_CONFIG = {
  // 把这里改成你的后端地址
  production: 'https://你的项目名.vercel.app/api',  // Vercel地址
  // 或
  production: 'http://localhost:3000/api',  // 本地地址
};
```

### 2. 重新构建扩展

```bash
# 回到项目根目录
cd ..

# 构建
npm run build
```

### 3. 加载到 Chrome

1. 打开 Chrome，输入：`chrome://extensions/`
2. 开启"开发者模式"
3. 点击"加载已解压的扩展程序"
4. 选择 `dist` 文件夹
5. 完成！

---

## 第三部分：测试同步功能

### 1. 打开扩展
- 点击扩展图标或打开的窗口

### 2. 创建计划
- 晚上：添加明日任务
- 点击"封印今夜"

### 3. 验证同步
- 在另一个浏览器安装扩展
- 配置相同的后端地址
- 应该能看到相同的计划！

---

## 🎯 工作原理

```
你的Chrome扩展 ←→ 后端服务器（Vercel） ←→ 存储
                    ↑
                 无需任何API密钥！
```

1. **扩展生成设备ID** → 发送到后端
2. **后端返回Token** → 扩展保存
3. **扩展发送数据+Token** → 后端验证并存储
4. **任何设备** → 相同Token → 获取相同数据

---

## ❓ 常见问题

### Q：数据存在哪里？
**A：** 
- Vercel部署：存在服务器内存中（免费但重启会丢失）
- 升级方案：可以后续接入数据库

### Q：需要配置API密钥吗？
**A：** 不需要！后端处理一切。

### Q：如何在多设备同步？
**A：** 
1. 所有设备安装扩展
2. 配置相同的后端地址
3. 会自动生成相同的设备ID
4. 数据自动同步

### Q：免费吗？
**A：** 
- Vercel：100%免费（个人使用）
- 无需GitHub Token
- 无需云服务账号

### Q：如何查看存储的数据？
**A：** 访问：`你的后端地址/api/health`

---

## 🔧 进阶选项

### 添加持久存储（可选）

如果需要数据持久化，可以：

1. **使用 Vercel KV**（Redis）
```bash
vercel env add KV_URL production
vercel env add KV_REST_API_URL production
vercel env add KV_REST_API_TOKEN production
```

2. **使用 JSONBin**（免费JSON存储）
- 访问 https://jsonbin.io
- 创建账号，获取API密钥
- 更新后端代码使用JSONBin API

3. **使用 Supabase**（免费PostgreSQL）
- 访问 https://supabase.com
- 创建项目
- 获取连接字符串

---

## 🎉 完成！

现在你的 DayFrame 扩展已经具备云同步功能了！

- ✅ 无需配置复杂的API
- ✅ 无需暴露任何密钥
- ✅ 支持跨浏览器同步
- ✅ 完全免费

有问题？查看 `backend/README.md` 获取更多帮助。