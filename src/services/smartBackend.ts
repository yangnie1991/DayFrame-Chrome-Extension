/**
 * 智能后端选择服务
 * 根据用户地区自动选择最快的后端服务器
 */

import { DailyPlan } from '../types';

// 后端服务器配置
const BACKENDS = {
  // Vercel（全球，主要服务国外用户）
  vercel: {
    url: 'https://dayframe-api.vercel.app/api',
    regions: ['us', 'eu', 'global'],
    testEndpoint: '/health'
  },
  
  // 腾讯云函数（国内）
  tencent: {
    url: 'https://service-xxxxx-1234567890.sh.apigw.tencentcs.com/release/api',
    regions: ['cn'],
    testEndpoint: '/health'
  },
  
  // 备用：本地开发
  local: {
    url: 'http://localhost:3000/api',
    regions: ['dev'],
    testEndpoint: '/health'
  }
};

// 缓存选择结果
let selectedBackend: keyof typeof BACKENDS | null = null;
let authToken: string | null = null;
let deviceId: string | null = null;

/**
 * 检测用户地区
 */
async function detectRegion(): Promise<'cn' | 'global'> {
  // 方法1：通过时区判断
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timezone.includes('Shanghai') || timezone.includes('Beijing')) {
    return 'cn';
  }
  
  // 方法2：通过语言判断
  const language = navigator.language.toLowerCase();
  if (language.startsWith('zh-cn')) {
    return 'cn';
  }
  
  // 方法3：通过网络延迟测试
  const latency = await testLatency();
  return latency.tencent < latency.vercel ? 'cn' : 'global';
}

/**
 * 测试网络延迟
 */
async function testLatency(): Promise<{ vercel: number; tencent: number }> {
  const results = {
    vercel: Infinity,
    tencent: Infinity
  };
  
  // 测试Vercel
  try {
    const start = Date.now();
    await fetch(BACKENDS.vercel.url + BACKENDS.vercel.testEndpoint, {
      method: 'GET',
      mode: 'no-cors',
      signal: AbortSignal.timeout(3000)
    });
    results.vercel = Date.now() - start;
  } catch (error) {
    console.warn('Vercel test failed:', error);
  }
  
  // 测试腾讯云
  try {
    const start = Date.now();
    await fetch(BACKENDS.tencent.url + BACKENDS.tencent.testEndpoint, {
      method: 'GET',
      mode: 'no-cors',
      signal: AbortSignal.timeout(3000)
    });
    results.tencent = Date.now() - start;
  } catch (error) {
    console.warn('Tencent test failed:', error);
  }
  
  return results;
}

/**
 * 选择最佳后端
 */
async function selectBackend(): Promise<string> {
  // 如果已经选择过，直接返回
  if (selectedBackend) {
    return BACKENDS[selectedBackend].url;
  }
  
  // 开发环境使用本地
  if (!import.meta.env.PROD) {
    selectedBackend = 'local';
    return BACKENDS.local.url;
  }
  
  // 检测地区
  const region = await detectRegion();
  
  // 根据地区选择
  if (region === 'cn') {
    selectedBackend = 'tencent';
  } else {
    selectedBackend = 'vercel';
  }
  
  // 缓存选择结果
  await chrome.storage.local.set({ selectedBackend });
  
  return BACKENDS[selectedBackend].url;
}

/**
 * 获取设备ID
 */
async function getDeviceId(): Promise<string> {
  if (deviceId) return deviceId;
  
  // 从存储获取
  const stored = await chrome.storage.local.get(['deviceId']);
  if (stored.deviceId) {
    deviceId = stored.deviceId;
    return deviceId as string;
  }
  
  // 生成新ID
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx!.textBaseline = 'top';
  ctx!.font = '14px Arial';
  ctx!.fillText('DayFrame', 2, 2);
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    canvas.toDataURL()
  ].join('|');
  
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    hash = ((hash << 5) - hash) + fingerprint.charCodeAt(i);
    hash = hash & hash;
  }
  
  deviceId = 'device_' + Math.abs(hash).toString(36);
  
  // 保存
  await chrome.storage.local.set({ deviceId });
  
  return deviceId;
}

/**
 * 获取认证Token
 */
async function getAuthToken(baseUrl: string): Promise<string> {
  if (authToken) return authToken;
  
  // 从存储获取
  const stored = await chrome.storage.local.get(['authToken']);
  if (stored.authToken) {
    authToken = stored.authToken;
    return authToken as string;
  }
  
  // 注册获取新token
  const deviceId = await getDeviceId();
  const response = await fetch(`${baseUrl}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ deviceId })
  });
  
  if (!response.ok) {
    throw new Error('Failed to register');
  }
  
  const data = await response.json();
  authToken = data.token;
  
  // 保存
  await chrome.storage.local.set({ authToken });
  
  return authToken as string;
}

/**
 * 发送认证请求
 */
async function authenticatedFetch(path: string, options: RequestInit = {}) {
  const baseUrl = await selectBackend();
  const token = await getAuthToken(baseUrl);
  
  const headers = {
    'Content-Type': 'application/json',
    'X-Auth-Token': token,
    'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    ...options.headers
  };
  
  const url = `${baseUrl}${path}`;
  
  const response = await fetch(url, {
    ...options,
    headers
  });
  
  // Token失效处理
  if (response.status === 401) {
    authToken = null;
    await chrome.storage.local.remove(['authToken']);
    
    // 重试
    const newToken = await getAuthToken(baseUrl);
    headers['X-Auth-Token'] = newToken;
    
    return fetch(url, {
      ...options,
      headers
    });
  }
  
  return response;
}

/**
 * 智能后端同步服务
 */
export class SmartBackendService {
  private initialized = false;
  
  /**
   * 初始化
   */
  async initialize(): Promise<void> {
    try {
      // 选择后端
      const backend = await selectBackend();
      
      // 获取设备ID和Token
      await getDeviceId();
      await getAuthToken(backend);
      
      this.initialized = true;
    } catch (error) {
      console.error('Failed to initialize:', error);
      throw error;
    }
  }
  
  /**
   * 保存计划
   */
  async savePlan(plan: DailyPlan): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    const response = await authenticatedFetch('/plans', {
      method: 'POST',
      body: JSON.stringify({ plan })
    });
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to save');
    }
    
    await response.json();
  }
  
  /**
   * 获取最新计划
   */
  async getLatestPlan(): Promise<DailyPlan | null> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    const response = await authenticatedFetch('/plans/latest');
    
    if (response.status === 404) {
      return null;
    }
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get plan');
    }
    
    const result = await response.json();
    return result.plan;
  }
  
  /**
   * 获取服务状态
   */
  async getStatus(): Promise<{
    backend: string;
    region: string;
    connected: boolean;
    latency: number;
  }> {
    const baseUrl = await selectBackend();
    const backendName = selectedBackend || 'unknown';
    
    try {
      const start = Date.now();
      const response = await fetch(`${baseUrl}/health`);
      const latency = Date.now() - start;
      
      if (response.ok) {
        const data = await response.json();
        return {
          backend: backendName,
          region: data.region || 'unknown',
          connected: true,
          latency
        };
      }
    } catch (error) {
      console.error('Status check failed:', error);
    }
    
    return {
      backend: backendName,
      region: 'unknown',
      connected: false,
      latency: -1
    };
  }
  
  /**
   * 切换后端（手动）
   */
  async switchBackend(backend: keyof typeof BACKENDS): Promise<void> {
    selectedBackend = backend;
    authToken = null;
    
    // 清除缓存
    await chrome.storage.local.remove(['selectedBackend', 'authToken']);
    
    // 重新初始化
    this.initialized = false;
    await this.initialize();
  }
  
  /**
   * 清除所有数据
   */
  async clearAll(): Promise<void> {
    selectedBackend = null;
    authToken = null;
    deviceId = null;
    
    await chrome.storage.local.remove([
      'selectedBackend',
      'authToken',
      'deviceId'
    ]);
    
    this.initialized = false;
  }
}

// 导出单例
export const smartBackend = new SmartBackendService();