/**
 * DayFrame 配置文件
 */

// 后端API地址配置
export const API_CONFIG = {
  // 如果你只部署了 Vercel，使用这个
  production: 'https://dayframe-backend-xxx.vercel.app/api',  // 替换 xxx 为你的实际地址
  
  // 本地开发
  development: 'http://localhost:3000/api'
};

// 获取当前环境的API地址
export const API_URL = import.meta.env.PROD
  ? API_CONFIG.production 
  : API_CONFIG.development;

// 扩展配置
export const EXTENSION_CONFIG = {
  // 是否启用云同步
  enableCloudSync: true,
  
  // 是否自动检测地区
  autoDetectRegion: true,
  
  // 默认同步间隔（毫秒）
  syncInterval: 60000, // 1分钟
};

// 存储配置
export const STORAGE_CONFIG = {
  // 使用 Chrome 同步存储
  useSync: true,
  
  // 最大重试次数
  maxRetries: 3,
  
  // 重试延迟（毫秒）
  retryDelay: 1000,
};