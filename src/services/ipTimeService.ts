/**
 * IP时间服务
 * 根据IP地址获取真实时区和时间
 */

interface IPTimeInfo {
  timezone: string;
  offset: number; // UTC偏移量（分钟）
  currentTime: Date;
  countryCode?: string;
  city?: string;
  region?: string;
}

interface CachedTimeInfo extends IPTimeInfo {
  cachedAt: number;
  systemTimeOffset: number; // 系统时间与IP时间的偏移量（毫秒）
}

class IPTimeService {
  private cache: CachedTimeInfo | null = null;
  private cacheTimeout = 30 * 60 * 1000; // 30分钟缓存
  private systemTimeOffset = 0; // 系统时间与IP时间的偏移量
  private listeners: Set<() => void> = new Set();

  /**
   * 获取IP地址对应的时间信息
   */
  async fetchIPTime(): Promise<IPTimeInfo | null> {
    try {
      // 使用 ipapi.co 免费API获取IP位置和时区信息
      const response = await fetch('https://ipapi.co/json/', {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();

      // 获取时区偏移量（UTC偏移分钟数）
      const offsetMinutes = data.utc_offset ? parseInt(data.utc_offset) / 100 * 60 : 0;

      // 计算IP地址对应时区的当前时间
      const now = new Date();
      const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
      const ipTime = new Date(utcTime + offsetMinutes * 60000);

      const timeInfo: IPTimeInfo = {
        timezone: data.timezone || 'UTC',
        offset: offsetMinutes,
        currentTime: ipTime,
        countryCode: data.country_code,
        city: data.city,
        region: data.region
      };

      // 计算系统时间与IP时间的偏移量
      this.systemTimeOffset = ipTime.getTime() - now.getTime();

      // 缓存结果
      this.cache = {
        ...timeInfo,
        cachedAt: Date.now(),
        systemTimeOffset: this.systemTimeOffset
      };

      console.log('IP时间信息:', {
        timezone: timeInfo.timezone,
        city: timeInfo.city,
        ipTime: ipTime.toLocaleString('zh-CN'),
        systemTime: now.toLocaleString('zh-CN'),
        offsetHours: this.systemTimeOffset / 3600000
      });

      this.notifyListeners();
      return timeInfo;
    } catch (error) {
      console.error('获取IP时间失败:', error);

      // 尝试备用API: worldtimeapi.org
      try {
        const response = await fetch('https://worldtimeapi.org/api/ip');
        const data = await response.json();

        const ipTime = new Date(data.datetime);
        const now = new Date();

        const timeInfo: IPTimeInfo = {
          timezone: data.timezone,
          offset: data.utc_offset ? parseInt(data.utc_offset) * 60 : 0,
          currentTime: ipTime
        };

        this.systemTimeOffset = ipTime.getTime() - now.getTime();

        this.cache = {
          ...timeInfo,
          cachedAt: Date.now(),
          systemTimeOffset: this.systemTimeOffset
        };

        this.notifyListeners();
        return timeInfo;
      } catch (backupError) {
        console.error('备用API也失败:', backupError);
        return null;
      }
    }
  }

  /**
   * 获取当前IP时间（使用缓存）
   */
  async getCurrentIPTime(): Promise<Date> {
    // 检查缓存是否有效
    if (this.cache && (Date.now() - this.cache.cachedAt < this.cacheTimeout)) {
      // 使用缓存的偏移量计算当前IP时间
      const systemTime = new Date();
      return new Date(systemTime.getTime() + this.cache.systemTimeOffset);
    }

    // 缓存过期或不存在，重新获取
    const timeInfo = await this.fetchIPTime();
    if (timeInfo) {
      return timeInfo.currentTime;
    }

    // 获取失败，返回系统时间
    return new Date();
  }

  /**
   * 获取同步的IP时间（非异步，使用缓存的偏移量）
   */
  getSyncIPTime(): Date {
    if (this.cache && this.cache.systemTimeOffset !== undefined) {
      const systemTime = new Date();
      return new Date(systemTime.getTime() + this.cache.systemTimeOffset);
    }
    return new Date();
  }

  /**
   * 判断是否应该使用IP时间
   */
  shouldUseIPTime(): boolean {
    if (!this.cache) return false;

    // 如果偏移量小于30分钟，认为系统时间是准确的
    const offsetHours = Math.abs(this.cache.systemTimeOffset) / 3600000;
    return offsetHours >= 0.5;
  }

  /**
   * 获取时间偏移信息
   */
  getTimeOffsetInfo(): {
    isUsingIPTime: boolean;
    offsetHours: number;
    timezone?: string;
    location?: string;
  } {
    if (!this.cache) {
      return {
        isUsingIPTime: false,
        offsetHours: 0
      };
    }

    const offsetHours = this.cache.systemTimeOffset / 3600000;
    const location = [this.cache.city, this.cache.region, this.cache.countryCode]
      .filter(Boolean)
      .join(', ');

    return {
      isUsingIPTime: this.shouldUseIPTime(),
      offsetHours,
      timezone: this.cache.timezone,
      location
    };
  }

  /**
   * 初始化服务（在应用启动时调用）
   */
  async initialize() {
    // 尝试从localStorage恢复缓存
    const savedCache = localStorage.getItem('ipTimeCache');
    if (savedCache) {
      try {
        this.cache = JSON.parse(savedCache);
      } catch (error) {
        console.error('恢复IP时间缓存失败:', error);
      }
    }

    // 异步获取最新的IP时间
    await this.fetchIPTime();

    // 保存到localStorage
    if (this.cache) {
      localStorage.setItem('ipTimeCache', JSON.stringify(this.cache));
    }

    // 定期更新（每30分钟）
    setInterval(() => {
      this.fetchIPTime();
    }, this.cacheTimeout);
  }

  /**
   * 添加监听器
   */
  addListener(callback: () => void) {
    this.listeners.add(callback);
  }

  /**
   * 移除监听器
   */
  removeListener(callback: () => void) {
    this.listeners.delete(callback);
  }

  /**
   * 通知所有监听器
   */
  private notifyListeners() {
    this.listeners.forEach(callback => callback());
  }

  /**
   * 清除缓存
   */
  clearCache() {
    this.cache = null;
    localStorage.removeItem('ipTimeCache');
    this.systemTimeOffset = 0;
  }
}

// 导出单例
export const ipTimeService = new IPTimeService();

// 暴露到全局，方便调试
if (typeof window !== 'undefined') {
  (window as any).ipTimeService = ipTimeService;
}