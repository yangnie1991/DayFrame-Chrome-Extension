/**
 * 时间模拟服务
 * 用于开发和测试环境下模拟不同时间
 */

import { ipTimeService } from './ipTimeService';

class TimeSimulator {
  private simulatedTime: Date | null = null;
  private listeners: Set<() => void> = new Set();
  private useIPTime: boolean = true; // 默认使用IP时间

  /**
   * 设置模拟时间（仅改变时间，不改变日期）
   */
  setTime(hour: number, minute: number = 0) {
    const base = this.simulatedTime || new Date();
    this.simulatedTime = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      hour,
      minute,
      0,
      0
    );
    this.notifyListeners();
  }

  /**
   * 设置为指定日期的时间
   */
  setDateAndTime(year: number, month: number, day: number, hour: number = 0, minute: number = 0) {
    this.simulatedTime = new Date(year, month - 1, day, hour, minute, 0, 0);
    this.notifyListeners();
  }

  /**
   * 设置为特定日期时间
   */
  setDateTime(date: Date) {
    this.simulatedTime = new Date(date);
    this.notifyListeners();
  }

  /**
   * 清除模拟时间，恢复真实时间
   */
  clearSimulation() {
    this.simulatedTime = null;
    this.notifyListeners();
  }

  /**
   * 获取当前时间（模拟、IP时间或系统时间）
   */
  getCurrentTime(): Date {
    // 如果有模拟时间，优先使用
    if (this.simulatedTime) {
      return this.simulatedTime;
    }

    // 如果启用IP时间且应该使用IP时间
    if (this.useIPTime && ipTimeService.shouldUseIPTime()) {
      return ipTimeService.getSyncIPTime();
    }

    // 否则使用系统时间
    return new Date();
  }

  /**
   * 设置是否使用IP时间
   */
  setUseIPTime(use: boolean) {
    this.useIPTime = use;
    this.notifyListeners();
  }

  /**
   * 获取是否正在使用IP时间
   */
  isUsingIPTime(): boolean {
    return !this.simulatedTime && this.useIPTime && ipTimeService.shouldUseIPTime();
  }

  /**
   * 获取时间源信息
   */
  getTimeSource(): 'simulated' | 'ip' | 'system' {
    if (this.simulatedTime) return 'simulated';
    if (this.useIPTime && ipTimeService.shouldUseIPTime()) return 'ip';
    return 'system';
  }

  /**
   * 判断是否在模拟模式
   */
  isSimulating(): boolean {
    return this.simulatedTime !== null;
  }

  /**
   * 快速设置为不同时段（保持当前日期）
   */
  setToMorning() {
    const base = this.simulatedTime || new Date();
    this.simulatedTime = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      7,
      0,
      0,
      0
    );
    this.notifyListeners();
  }

  setToAfternoon() {
    const base = this.simulatedTime || new Date();
    this.simulatedTime = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      14,
      0,
      0,
      0
    );
    this.notifyListeners();
  }

  setToEvening() {
    const base = this.simulatedTime || new Date();
    this.simulatedTime = new Date(
      base.getFullYear(),
      base.getMonth(),
      base.getDate(),
      20,
      0,
      0,
      0
    );
    this.notifyListeners();
  }

  /**
   * 设置为昨天晚上（用于测试跨日场景）
   */
  setToYesterdayEvening() {
    const base = this.simulatedTime || new Date();
    const yesterday = new Date(base);
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(22, 0, 0, 0);
    this.simulatedTime = yesterday;
    this.notifyListeners();
  }

  /**
   * 设置为明天早上
   */
  setToTomorrowMorning() {
    const base = this.simulatedTime || new Date();
    const tomorrow = new Date(base);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(7, 0, 0, 0);
    this.simulatedTime = tomorrow;
    this.notifyListeners();
  }

  /**
   * 设置为明天下午
   */
  setToTomorrowAfternoon() {
    const base = this.simulatedTime || new Date();
    const tomorrow = new Date(base);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(14, 0, 0, 0);
    this.simulatedTime = tomorrow;
    this.notifyListeners();
  }

  /**
   * 增加或减少天数
   */
  addDays(days: number) {
    const current = this.getCurrentTime();
    const newDate = new Date(current);
    newDate.setDate(newDate.getDate() + days);
    this.simulatedTime = newDate;
    this.notifyListeners();
  }

  /**
   * 添加时间变化监听器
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
   * 获取时间段描述
   */
  getTimeOfDay(): 'morning' | 'afternoon' | 'evening' {
    const hour = this.getCurrentTime().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    return 'evening';
  }

  /**
   * 格式化当前时间显示
   */
  formatCurrentTime(): string {
    const time = this.getCurrentTime();
    return time.toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      weekday: 'long'
    });
  }

  /**
   * 初始化时间服务（包括IP时间）
   */
  async initialize() {
    // 初始化IP时间服务
    await ipTimeService.initialize();

    // 监听IP时间变化
    ipTimeService.addListener(() => {
      this.notifyListeners();
    });
  }
}

// 导出单例
export const timeSimulator = new TimeSimulator();

// 暴露到全局，方便控制台调试
// 在 Chrome 扩展中总是暴露，可通过 localStorage 控制
(window as any).timeSimulator = timeSimulator;