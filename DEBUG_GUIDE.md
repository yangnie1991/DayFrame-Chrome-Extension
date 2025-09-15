# DayFrame 调试指南 - 解决封存保存问题

## 🔍 问题诊断步骤

### 1. 打开开发者工具
在扩展页面按 `F12` 打开 Chrome 开发者工具，切换到 Console 标签页。

### 2. 监控日志输出
执行封存操作时，应该看到以下日志序列：

```
Sealing plan for date: 2024-09-10 with 3 tasks
Saving plan: {id: "xxx", date: "2024-09-10", tasks: 3}
Plan saved successfully
Verification - saved plan: xxx 2024-09-10
Plan sealed for date: 2024-09-10
Plan verified in storage: xxx
Plan completed, reloading data...
Loading data from storage...
```

### 3. 使用数据调试器

#### 位置
右下角绿色数据库图标 💚

#### 验证步骤
1. 点击数据调试器图标
2. 查看"当前计划"部分
3. 点击"刷新存储数据"
4. 检查 Local Storage 和 Sync Storage 中是否有 `currentPlan`

## 🧪 完整测试流程

### 测试场景 1：正常封存流程

1. **设置时间为晚上**
   - 点击左下角时钟图标
   - 选择"🌙 晚上 20:00"

2. **创建计划**
   - 添加至少 3 个任务
   - 设置不同优先级
   - 填写晚间反思
   - 填写明日意图

3. **封存计划**
   - 点击"🌙 封印今夜，唤醒明日"
   - 观察控制台日志
   - 应该看到成功提示

4. **验证保存**
   - 打开数据调试器
   - 查看当前计划信息
   - 确认日期为明天

5. **切换到明天早上**
   - 使用时间控制器设置为"🌅 早上 7:00"
   - 页面应自动显示任务执行界面

### 测试场景 2：跨日计划测试

1. **创建昨天的计划**
   - 设置时间为"📅 昨晚 22:00"
   - 创建并封存计划
   - 验证计划日期为今天

2. **切换到今天早上**
   - 设置时间为"🌅 早上 7:00"
   - 应该看到昨晚创建的计划

### 测试场景 3：使用数据调试器快速测试

1. **快速创建测试数据**
   - 打开数据调试器
   - 点击"创建昨天的计划"
   - 点击"创建今天的计划"

2. **验证数据切换**
   - 切换不同时间查看对应计划
   - 早上应显示今天的计划
   - 晚上应显示规划界面

## 🛠️ 常见问题解决

### 问题 1：封存后数据没有保存

**检查步骤：**
1. 在控制台执行：
   ```javascript
   chrome.storage.local.get(null, console.log)
   ```
2. 查看是否有 `currentPlan` 对象

**解决方法：**
- 清除所有数据重试
- 检查是否有存储权限问题

### 问题 2：页面没有自动跳转

**检查步骤：**
1. 查看控制台是否有错误
2. 手动刷新页面看是否显示正确界面

**解决方法：**
- 确保时间设置正确
- 检查计划日期是否匹配

### 问题 3：数据保存了但不显示

**检查步骤：**
1. 使用数据调试器查看存储内容
2. 检查日期格式是否正确（YYYY-MM-DD）

**解决方法：**
```javascript
// 手动修复日期
const plan = await chrome.storage.local.get(['currentPlan']);
if (plan.currentPlan) {
  plan.currentPlan.date = '2024-09-10'; // 设置为今天
  await chrome.storage.local.set({ currentPlan: plan.currentPlan });
  location.reload();
}
```

## 📊 控制台命令速查

### 查看存储数据
```javascript
// 查看所有本地存储
chrome.storage.local.get(null, console.log)

// 查看同步存储
chrome.storage.sync.get(null, console.log)

// 只查看当前计划
chrome.storage.local.get(['currentPlan'], console.log)
```

### 手动操作数据
```javascript
// 清除当前计划
chrome.storage.local.remove(['currentPlan'])

// 清除所有数据
chrome.storage.local.clear()

// 手动创建测试计划
const testPlan = {
  id: 'test-' + Date.now(),
  date: '2024-09-10', // 修改为需要的日期
  tasks: [
    {
      id: 't1',
      text: '测试任务',
      completed: false,
      priority: 'high',
      createdAt: Date.now()
    }
  ],
  sealed: true,
  createdAt: Date.now()
};
chrome.storage.local.set({ currentPlan: testPlan });
location.reload();
```

### 时间模拟器操作
```javascript
// 设置特定时间
timeSimulator.setTime(20, 0)  // 晚上8点
timeSimulator.setTime(7, 0)   // 早上7点

// 设置为昨天
timeSimulator.setToYesterdayEvening()

// 恢复真实时间
timeSimulator.clearSimulation()

// 获取当前时间状态
timeSimulator.formatCurrentTime()
```

## ✅ 验证清单

封存计划后，请验证以下项目：

- [ ] 控制台显示"Plan saved successfully"
- [ ] 控制台显示"Plan verified in storage"
- [ ] 数据调试器显示正确的计划ID和日期
- [ ] Local Storage 中有 currentPlan 对象
- [ ] 计划日期为明天（或测试设定的日期）
- [ ] 切换时间后能正确显示对应界面

## 💡 提示

1. **使用数据调试器**：这是最直观的方式查看数据状态
2. **观察控制台日志**：所有关键操作都有日志输出
3. **手动刷新**：如果界面没有自动更新，尝试手动刷新
4. **清除重试**：遇到问题时，清除数据重新测试

---

如果问题仍然存在，请提供：
1. 控制台的完整错误信息
2. 数据调试器中显示的存储内容
3. 执行的具体操作步骤