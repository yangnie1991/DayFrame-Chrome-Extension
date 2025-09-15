# DayFrame Chrome 扩展开发指南

## 项目概述

DayFrame 是一个Chrome扩展，帮助用户通过视觉化壁纸生成来连接晚间计划和晨间执行，解决计划与执行之间的落差问题。

## 核心功能

### 🌙 晚安封印 (Evening Seal)
- 任务规划：添加和设置明日任务优先级
- 晚间反思：记录今日成就和改进点
- 意图设定：为明日设定心境和目标

### 🌅 晨曦唤醒 (Morning Wake) 
- 任务执行：交互式任务完成界面
- 进度跟踪：实时完成百分比显示
- 壁纸生成：动态更新的任务背景图
- 下载设置：一键下载壁纸作为桌面背景

## 技术架构

### 技术栈
- **React 18** + **TypeScript** - 现代化前端开发
- **Tailwind CSS** - 实用优先的样式框架
- **Vite** + **CRXJS** - 快速构建和Chrome扩展打包
- **Chrome Storage API** - 数据持久化存储
- **Canvas API** - 高质量壁纸生成

### 核心组件
```typescript
// 晚间规划界面
src/components/EveningSeal.tsx

// 晨间执行界面  
src/components/MorningWake.tsx

// 主应用路由
src/App.tsx

// 存储管理Hook
src/hooks/useStorage.ts

// 画布壁纸生成Hook
src/hooks/useCanvas.ts
```

## 开发工作流

### 环境设置
```bash
# 安装依赖
npm install

# 开发模式（监听文件变化）
npm run build:watch

# 生产构建
npm run build
```

### Chrome扩展加载
1. 构建项目：`npm run build`
2. 打开 `chrome://extensions/`
3. 开启"开发者模式"
4. 点击"加载已解压的扩展程序"
5. 选择 `dist` 文件夹

### 调试技巧
```javascript
// 在扩展上下文中检查存储数据
chrome.storage.local.get(null, console.log);

// 清空所有数据
chrome.storage.local.clear();
```

## 数据存储结构

### 任务对象
```typescript
interface Task {
  id: string;              // 唯一标识
  text: string;            // 任务内容
  completed: boolean;      // 完成状态
  priority: 'low' | 'medium' | 'high';  // 优先级
  createdAt: number;       // 创建时间戳
  completedAt?: number;    // 完成时间戳
}
```

### 日计划对象
```typescript
interface DailyPlan {
  id: string;              // 计划唯一标识
  date: string;            // 日期 (YYYY-MM-DD)
  tasks: Task[];           // 任务列表
  eveningReflection?: string;  // 晚间反思
  morningIntention?: string;   // 晨间意图
  createdAt: number;       // 创建时间
  sealed: boolean;         // 是否已封印
}
```

## 壁纸生成机制

### Canvas绘制逻辑
1. **背景渐变**：使用线性渐变创建背景
2. **标题显示**：居中显示"今日使命"和日期
3. **进度条**：可视化任务完成进度
4. **任务列表**：显示待完成任务（最多8项）
5. **优先级指示**：彩色圆点标识任务优先级
6. **激励语句**：底部显示用户设定的意图

### 生成触发时机
- 初次加载晨间界面
- 每次任务状态变更后
- 手动重新生成时

## 时间逻辑处理

### 界面切换规则
```typescript
// 时间段判断
function getTimeOfDay() {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';      // 上午：显示执行界面
  if (hour < 18) return 'afternoon';    // 下午：显示进度界面  
  return 'evening';                     // 晚间：显示规划界面
}
```

### 状态管理
- **晚间**：显示任务规划界面，允许创建新计划
- **晨间**：显示任务执行界面，展示已封印计划
- **其他时间**：根据是否有有效计划决定显示内容

## 常见开发任务

### 添加新功能
1. 在对应的组件文件中添加UI逻辑
2. 更新TypeScript类型定义
3. 修改存储Hook以支持新数据结构
4. 测试跨浏览器会话的数据持久化

### 修改样式
- 主要使用Tailwind CSS类名
- 自定义样式在 `src/index.css` 中定义
- 响应式设计考虑不同屏幕尺寸

### 调试存储问题
```javascript
// 检查当前存储状态
chrome.storage.local.get(['currentPlan', 'appState']).then(console.log);

// 手动设置测试数据
chrome.storage.local.set({
  currentPlan: {
    id: 'test',
    date: '2024-09-09',
    tasks: [/* 测试任务 */],
    sealed: true
  }
});
```

## 性能优化建议

### Canvas优化
- 限制壁纸生成频率，避免频繁重绘
- 使用防抖机制处理快速任务状态变更
- 考虑大任务列表的渲染性能

### 存储优化
- 定期清理过期的历史数据
- 使用增量更新而非全量保存
- 监控存储空间使用情况

## 扩展发布准备

### 构建检查
```bash
# TypeScript类型检查
npx tsc --noEmit

# 构建生产版本
npm run build

# 检查dist文件夹内容
ls -la dist/
```

### Chrome Web Store准备
1. 创建高质量截图展示核心功能
2. 编写清晰的扩展描述和使用说明
3. 设置适当的权限请求说明
4. 准备隐私政策文档

## 问题排查

### 扩展无法加载
- 检查 `manifest.json` 语法错误
- 确认 `dist` 目录包含所有必要文件
- 查看 `chrome://extensions/` 的错误信息

### 数据丢失问题
- 验证Chrome Storage API权限设置
- 检查异步操作的错误处理
- 确认数据序列化/反序列化正确

### UI显示异常
- 清除浏览器缓存
- 重新加载扩展
- 检查React组件的状态管理逻辑

## 开发最佳实践

### 代码组织
- 保持组件单一职责
- 使用自定义Hook抽象业务逻辑
- 合理使用TypeScript类型约束

### 用户体验
- 提供加载状态指示
- 实现错误边界处理
- 保证跨时间段的数据一致性

### 测试策略
- 手动测试不同时间段的界面切换
- 验证数据持久化的完整性
- 测试壁纸生成和下载功能

这个项目的核心理念是通过仪式化的晚间规划和晨间执行，配合视觉化的壁纸激励，帮助用户建立强有力的执行习惯。
## 限制
- 每次的回复必须使用中文对我进行回复