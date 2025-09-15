import { DailyPlan } from '../types';

// 云同步服务配置
export interface CloudSyncConfig {
  provider: 'firebase' | 'supabase' | 'cloudbase' | 'github-gist' | 'custom';
  apiUrl?: string;
  apiKey?: string;
  userId?: string;
  envId?: string; // 腾讯云环境ID
  region?: 'china' | 'global'; // 服务区域
}

// 同步结果
export interface SyncResult {
  success: boolean;
  data?: DailyPlan;
  error?: string;
  timestamp: number;
}

// 设备指纹生成（用于识别设备）
function generateDeviceId(): string {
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
  
  return 'device_' + Math.abs(hash).toString(36);
}

// 通用云同步服务抽象类
export abstract class CloudSyncService {
  protected config: CloudSyncConfig;
  protected deviceId: string;

  constructor(config: CloudSyncConfig) {
    this.config = config;
    this.deviceId = generateDeviceId();
  }

  // 抽象方法，由具体实现类重写
  abstract uploadPlan(plan: DailyPlan): Promise<SyncResult>;
  abstract downloadPlan(): Promise<SyncResult>;
  abstract deletePlan(planId: string): Promise<SyncResult>;

  // 通用方法
  getDeviceId(): string {
    return this.deviceId;
  }

  // 冲突解决策略：根据时间戳选择最新的
  resolveConflict(localPlan: DailyPlan, remotePlan: DailyPlan): DailyPlan {
    const localTime = new Date(localPlan.createdAt).getTime();
    const remoteTime = new Date(remotePlan.createdAt).getTime();
    
    // 返回最新修改的计划
    return localTime > remoteTime ? localPlan : remotePlan;
  }
}

// GitHub Gist 实现（简单易用，无需后端）
export class GithubGistSync extends CloudSyncService {
  private gistId?: string;

  async uploadPlan(plan: DailyPlan): Promise<SyncResult> {
    try {
      const token = this.config.apiKey;
      if (!token) {
        throw new Error('GitHub token required');
      }

      const gistData = {
        description: `DayFrame Plan - ${plan.date}`,
        public: false,
        files: {
          [`dayframe-plan-${plan.date}.json`]: {
            content: JSON.stringify(plan, null, 2)
          }
        }
      };

      const url = this.gistId 
        ? `https://api.github.com/gists/${this.gistId}`
        : 'https://api.github.com/gists';
      
      const method = this.gistId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `token ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(gistData)
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      this.gistId = result.id;
      
      // 保存gist ID到本地
      await chrome.storage.local.set({ gistId: this.gistId });

      return {
        success: true,
        data: plan,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Upload failed:', error);
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }

  async downloadPlan(): Promise<SyncResult> {
    try {
      // 尝试获取已保存的gist ID
      if (!this.gistId) {
        const result = await chrome.storage.local.get(['gistId']);
        this.gistId = result.gistId;
      }

      if (!this.gistId) {
        return {
          success: false,
          error: 'No gist ID found',
          timestamp: Date.now()
        };
      }

      const token = this.config.apiKey;
      const response = await fetch(`https://api.github.com/gists/${this.gistId}`, {
        headers: token ? { 'Authorization': `token ${token}` } : {}
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const gist = await response.json();
      const files = Object.values(gist.files) as any[];
      
      if (files.length === 0) {
        throw new Error('No files in gist');
      }

      // 获取最新的计划文件
      const latestFile = files.find(f => f.filename.includes('dayframe-plan'));
      if (!latestFile) {
        throw new Error('No DayFrame plan found in gist');
      }

      const plan = JSON.parse(latestFile.content);

      return {
        success: true,
        data: plan,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Download failed:', error);
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }

  async deletePlan(_planId: string): Promise<SyncResult> {
    // GitHub Gist删除实现
    try {
      if (!this.gistId || !this.config.apiKey) {
        throw new Error('No gist ID or token available');
      }

      const response = await fetch(`https://api.github.com/gists/${this.gistId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `token ${this.config.apiKey}`,
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      this.gistId = undefined;
      await chrome.storage.local.remove(['gistId']);

      return {
        success: true,
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }
}

// 腾讯云开发实现（国内用户）
export class CloudBaseSync extends CloudSyncService {
  private tcb: any;
  private db: any;
  private initialized = false;

  async initializeCloudBase() {
    if (this.initialized) return;

    try {
      // 动态导入腾讯云开发SDK（需要先安装：npm install tcb-js-sdk）
      // 临时处理：如果SDK不存在，抛出错误
      if (typeof window !== 'undefined' && !(window as any).cloudbase) {
        throw new Error('CloudBase SDK not found. Please install tcb-js-sdk');
      }
      const tcb = (window as any).cloudbase;
      
      this.tcb = tcb.init({
        env: this.config.envId
      });

      // 匿名登录
      await this.tcb.auth().signInAnonymously();
      
      this.db = this.tcb.database();
      this.initialized = true;
      
      console.log('CloudBase initialized successfully');
    } catch (error) {
      console.error('CloudBase initialization failed:', error);
      throw error;
    }
  }

  async uploadPlan(plan: DailyPlan): Promise<SyncResult> {
    try {
      await this.initializeCloudBase();

      const collection = this.db.collection('dayframe-plans');
      
      // 使用设备ID作为文档ID，确保每设备唯一
      const docId = `${this.deviceId}-${plan.date}`;
      
      await collection.doc(docId).set({
        ...plan,
        deviceId: this.deviceId,
        syncTime: Date.now()
      });

      return {
        success: true,
        data: plan,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('CloudBase upload failed:', error);
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }

  async downloadPlan(): Promise<SyncResult> {
    try {
      await this.initializeCloudBase();

      const collection = this.db.collection('dayframe-plans');
      
      // 获取最近的计划（按日期排序）
      const result = await collection
        .where({
          deviceId: this.deviceId
        })
        .orderBy('createdAt', 'desc')
        .limit(1)
        .get();

      if (result.data.length === 0) {
        return {
          success: false,
          error: 'No plans found',
          timestamp: Date.now()
        };
      }

      const plan = result.data[0];
      delete plan._id; // 移除CloudBase的ID字段

      return {
        success: true,
        data: plan as DailyPlan,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('CloudBase download failed:', error);
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }

  async deletePlan(planId: string): Promise<SyncResult> {
    try {
      await this.initializeCloudBase();

      const collection = this.db.collection('dayframe-plans');
      const docId = `${this.deviceId}-${planId}`;
      
      await collection.doc(docId).remove();

      return {
        success: true,
        timestamp: Date.now()
      };
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }
}

// 地理位置检测和服务选择
export class RegionDetector {
  private static cachedRegion: string | null = null;

  static async detectRegion(): Promise<'china' | 'global'> {
    // 如果已经检测过，直接返回缓存结果
    if (this.cachedRegion) {
      return this.cachedRegion as 'china' | 'global';
    }

    try {
      // 尝试从本地存储获取
      const stored = await chrome.storage.local.get(['detectedRegion']);
      if (stored.detectedRegion) {
        this.cachedRegion = stored.detectedRegion;
        return stored.detectedRegion;
      }

      // 通过多种方式检测地理位置
      const region = await this.performRegionDetection();
      
      // 缓存结果
      this.cachedRegion = region;
      await chrome.storage.local.set({ detectedRegion: region });
      
      return region;
    } catch (error) {
      console.warn('Region detection failed, defaulting to global:', error);
      return 'global';
    }
  }

  private static async performRegionDetection(): Promise<'china' | 'global'> {
    const detectionMethods = [
      this.detectByTimezone,
      this.detectByLanguage,
      this.detectByNetworkTest
    ];

    for (const method of detectionMethods) {
      try {
        const result = await method();
        if (result) {
          console.log(`Region detected as ${result} by ${method.name}`);
          return result;
        }
      } catch (error) {
        console.warn(`Detection method ${method.name} failed:`, error);
      }
    }

    return 'global'; // 默认
  }

  private static detectByTimezone(): 'china' | 'global' | null {
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const chinaTimezones = [
      'Asia/Shanghai',
      'Asia/Beijing',
      'Asia/Chongqing',
      'Asia/Harbin',
      'Asia/Kashgar',
      'Asia/Urumqi'
    ];
    
    return chinaTimezones.includes(timezone) ? 'china' : null;
  }

  private static detectByLanguage(): 'china' | 'global' | null {
    const language = navigator.language.toLowerCase();
    const chineseLocales = ['zh-cn', 'zh-hans', 'zh-hans-cn'];
    
    return chineseLocales.includes(language) ? 'china' : null;
  }

  private static async detectByNetworkTest(): Promise<'china' | 'global' | null> {
    // 测试访问速度来判断地理位置
    const testUrls = [
      { url: 'https://cloud.tencent.com/favicon.ico', region: 'china' as const },
      { url: 'https://github.com/favicon.ico', region: 'global' as const }
    ];

    const results = await Promise.allSettled(
      testUrls.map(async ({ url, region }) => {
        const start = Date.now();
        const response = await fetch(url, { 
          method: 'HEAD',
          cache: 'no-cache',
          signal: AbortSignal.timeout(3000)
        });
        const latency = Date.now() - start;
        return { region, latency, success: response.ok };
      })
    );

    const successResults = results
      .filter((r): r is PromiseFulfilledResult<any> => r.status === 'fulfilled')
      .map(r => r.value)
      .filter(r => r.success);

    if (successResults.length === 0) return null;

    // 选择延迟最低的服务
    const fastest = successResults.reduce((prev, current) => 
      prev.latency < current.latency ? prev : current
    );

    return fastest.region;
  }

  // 手动设置区域（用户可以覆盖自动检测）
  static async setRegion(region: 'china' | 'global') {
    this.cachedRegion = region;
    await chrome.storage.local.set({ detectedRegion: region });
  }
}

// 自动配置生成器
export class CloudConfigGenerator {
  static async generateConfig(): Promise<CloudSyncConfig> {
    const region = await RegionDetector.detectRegion();
    
    if (region === 'china') {
      // 国内用户：优先使用腾讯云开发
      return {
        provider: 'cloudbase',
        region: 'china',
        envId: 'your-cloudbase-env-id', // 需要配置实际的环境ID
      };
    } else {
      // 国外用户：使用GitHub Gist
      return {
        provider: 'github-gist',
        region: 'global',
        apiKey: '', // 用户需要设置GitHub token
      };
    }
  }

  static async getAlternativeConfig(currentProvider: string): Promise<CloudSyncConfig> {
    const region = await RegionDetector.detectRegion();
    
    // 如果当前服务失败，提供备选方案
    if (region === 'china') {
      if (currentProvider !== 'github-gist') {
        return {
          provider: 'github-gist',
          region: 'china',
          apiKey: '',
        };
      }
    } else {
      if (currentProvider !== 'cloudbase') {
        return {
          provider: 'cloudbase',
          region: 'global',
          envId: 'your-cloudbase-env-id',
        };
      }
    }
    
    // 通用备选方案：使用自定义API
    return {
      provider: 'custom',
      region,
      apiUrl: 'https://your-custom-sync-api.com',
    };
  }
}

// 云同步管理器
export class CloudSyncManager {
  private syncService?: CloudSyncService;
  private isEnabled = false;
  private currentConfig?: CloudSyncConfig;

  // 自动初始化（推荐）
  async autoInitialize(): Promise<void> {
    try {
      const config = await CloudConfigGenerator.generateConfig();
      await this.initialize(config);
      
      console.log(`Auto-initialized with ${config.provider} for ${config.region} users`);
    } catch (error) {
      console.error('Auto-initialization failed:', error);
      throw error;
    }
  }

  // 手动初始化
  async initialize(config: CloudSyncConfig) {
    try {
      this.currentConfig = config;
      
      switch (config.provider) {
        case 'github-gist':
          this.syncService = new GithubGistSync(config);
          break;
        case 'cloudbase':
          this.syncService = new CloudBaseSync(config);
          break;
        // 其他服务可以在这里扩展
        default:
          throw new Error(`Unsupported sync provider: ${config.provider}`);
      }
      
      this.isEnabled = true;
      console.log(`Initialized sync service: ${config.provider}`);
    } catch (error) {
      console.error('Sync service initialization failed:', error);
      
      // 尝试备选方案
      await this.initializeWithFallback();
    }
  }

  // 失败时的备选初始化
  private async initializeWithFallback() {
    if (!this.currentConfig) return;
    
    try {
      console.log('Trying fallback sync service...');
      const fallbackConfig = await CloudConfigGenerator.getAlternativeConfig(this.currentConfig.provider);
      
      switch (fallbackConfig.provider) {
        case 'github-gist':
          this.syncService = new GithubGistSync(fallbackConfig);
          break;
        case 'cloudbase':
          this.syncService = new CloudBaseSync(fallbackConfig);
          break;
        default:
          throw new Error(`Unsupported fallback provider: ${fallbackConfig.provider}`);
      }
      
      this.currentConfig = fallbackConfig;
      this.isEnabled = true;
      console.log(`Fallback to ${fallbackConfig.provider} successful`);
    } catch (error) {
      console.error('Fallback initialization also failed:', error);
      this.isEnabled = false;
    }
  }

  async syncPlan(localPlan: DailyPlan): Promise<SyncResult> {
    if (!this.isEnabled || !this.syncService) {
      return {
        success: false,
        error: 'Sync service not initialized',
        timestamp: Date.now()
      };
    }

    try {
      // 先尝试下载远程数据
      const downloadResult = await this.syncService.downloadPlan();
      
      if (downloadResult.success && downloadResult.data) {
        // 如果有远程数据，解决冲突
        const resolvedPlan = this.syncService.resolveConflict(localPlan, downloadResult.data);
        
        // 上传解决冲突后的数据
        return await this.syncService.uploadPlan(resolvedPlan);
      } else {
        // 没有远程数据，直接上传本地数据
        return await this.syncService.uploadPlan(localPlan);
      }
    } catch (error) {
      return {
        success: false,
        error: (error as Error).message,
        timestamp: Date.now()
      };
    }
  }

  async fetchPlan(): Promise<SyncResult> {
    if (!this.isEnabled || !this.syncService) {
      return {
        success: false,
        error: 'Sync service not initialized',
        timestamp: Date.now()
      };
    }

    return await this.syncService.downloadPlan();
  }

  getDeviceId(): string {
    return this.syncService?.getDeviceId() || 'unknown';
  }

  isReady(): boolean {
    return this.isEnabled && !!this.syncService;
  }

  getCurrentProvider(): string | null {
    return this.currentConfig?.provider || null;
  }

  getCurrentRegion(): string | null {
    return this.currentConfig?.region || null;
  }

  // 获取服务状态信息
  getServiceInfo() {
    return {
      enabled: this.isEnabled,
      provider: this.getCurrentProvider(),
      region: this.getCurrentRegion(),
      deviceId: this.getDeviceId(),
      ready: this.isReady()
    };
  }

  // 切换服务提供商
  async switchProvider(config: CloudSyncConfig): Promise<void> {
    this.isEnabled = false;
    this.syncService = undefined;
    await this.initialize(config);
  }

  // 手动设置区域并重新初始化
  async setRegion(region: 'china' | 'global'): Promise<void> {
    await RegionDetector.setRegion(region);
    await this.autoInitialize();
  }
}

// 全局云同步实例
export const cloudSyncManager = new CloudSyncManager();