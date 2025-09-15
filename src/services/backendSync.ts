/**
 * 后端同步服务
 * 通过后端API进行云同步，避免前端暴露密钥
 */

import { DailyPlan } from '../types';

// 后端API配置
const API_BASE_URL = 'http://localhost:3000/api';

// 设备ID（用于标识用户）
let deviceId: string | null = null;
let authToken: string | null = null;

/**
 * 获取或生成设备ID
 */
async function getDeviceId(): Promise<string> {
  if (deviceId) return deviceId;
  
  // 尝试从存储获取
  const stored = await chrome.storage.local.get(['deviceId']);
  if (stored.deviceId) {
    deviceId = stored.deviceId;
    return deviceId as string;
  }
  
  // 生成新的设备ID
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  ctx!.textBaseline = 'top';
  ctx!.font = '14px Arial';
  ctx!.fillText('Device fingerprint', 2, 2);
  
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    new Date().getTimezoneOffset(),
    canvas.toDataURL()
  ].join('|');
  
  // 简单哈希
  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  deviceId = 'device_' + Math.abs(hash).toString(36);
  
  // 保存设备ID
  await chrome.storage.local.set({ deviceId });
  
  return deviceId;
}

/**
 * 获取认证token
 */
async function getAuthToken(): Promise<string> {
  if (authToken) return authToken;
  
  // 尝试从存储获取
  const stored = await chrome.storage.local.get(['authToken']);
  if (stored.authToken) {
    authToken = stored.authToken;
    return authToken as string;
  }
  
  // 注册获取新token
  const deviceId = await getDeviceId();
  const response = await fetch(`${API_BASE_URL}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ deviceId })
  });
  
  if (!response.ok) {
    throw new Error('Failed to register device');
  }
  
  const data = await response.json();
  authToken = data.token;
  
  // 保存token
  await chrome.storage.local.set({ authToken });
  
  return authToken as string;
}

/**
 * 发送认证请求
 */
async function authenticatedFetch(url: string, options: RequestInit = {}) {
  const token = await getAuthToken();
  
  const headers = {
    'Content-Type': 'application/json',
    'X-Auth-Token': token,
    'X-Timezone': Intl.DateTimeFormat().resolvedOptions().timeZone,
    ...options.headers
  };
  
  const response = await fetch(url, {
    ...options,
    headers
  });
  
  // 如果token失效，重新获取
  if (response.status === 401) {
    authToken = null;
    await chrome.storage.local.remove(['authToken']);
    
    // 重试一次
    const newToken = await getAuthToken();
    headers['X-Auth-Token'] = newToken;
    
    return fetch(url, {
      ...options,
      headers
    });
  }
  
  return response;
}

/**
 * 后端同步服务类
 */
export class BackendSyncService {
  private initialized = false;
  
  /**
   * 初始化服务
   */
  async initialize(): Promise<void> {
    try {
      // 获取设备ID和token
      await getDeviceId();
      await getAuthToken();
      
      this.initialized = true;
      console.log('Backend sync service initialized');
    } catch (error) {
      console.error('Failed to initialize backend sync:', error);
      throw error;
    }
  }
  
  /**
   * 保存计划到云端
   */
  async savePlan(plan: DailyPlan): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/plans`, {
        method: 'POST',
        body: JSON.stringify({ plan })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save plan');
      }
      
      console.log('Plan saved to backend successfully');
    } catch (error) {
      console.error('Failed to save plan:', error);
      throw error;
    }
  }
  
  /**
   * 从云端获取最新计划
   */
  async getLatestPlan(): Promise<DailyPlan | null> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/plans/latest`);
      
      if (!response.ok) {
        if (response.status === 404) {
          return null; // 没有计划
        }
        const error = await response.json();
        throw new Error(error.error || 'Failed to get plan');
      }
      
      const data = await response.json();
      return data.plan;
    } catch (error) {
      console.error('Failed to get plan:', error);
      throw error;
    }
  }
  
  /**
   * 同步计划（处理冲突）
   */
  async syncPlan(localPlan: DailyPlan): Promise<{
    plan: DailyPlan;
    hasConflict: boolean;
  }> {
    if (!this.initialized) {
      await this.initialize();
    }
    
    try {
      const response = await authenticatedFetch(`${API_BASE_URL}/plans/sync`, {
        method: 'POST',
        body: JSON.stringify({ localPlan })
      });
      
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to sync plan');
      }
      
      const data = await response.json();
      return {
        plan: data.plan,
        hasConflict: data.conflict
      };
    } catch (error) {
      console.error('Failed to sync plan:', error);
      throw error;
    }
  }
  
  /**
   * 检查服务状态
   */
  async checkStatus(): Promise<{
    connected: boolean;
    deviceId: string;
    authenticated: boolean;
  }> {
    try {
      const id = await getDeviceId();
      const token = await getAuthToken();
      
      // 测试连接
      const response = await fetch(`${API_BASE_URL}/health`);
      
      return {
        connected: response.ok,
        deviceId: id,
        authenticated: !!token
      };
    } catch (error) {
      return {
        connected: false,
        deviceId: 'unknown',
        authenticated: false
      };
    }
  }
  
  /**
   * 清除认证信息
   */
  async clearAuth(): Promise<void> {
    authToken = null;
    deviceId = null;
    await chrome.storage.local.remove(['authToken', 'deviceId']);
    this.initialized = false;
  }
}

// 导出单例
export const backendSync = new BackendSyncService();