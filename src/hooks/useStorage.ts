import { useState, useEffect, useCallback } from 'react';
import { DailyPlan, AppState } from '../types';
// import { cloudSyncManager, CloudSyncConfig, SyncResult } from '../services/cloudSync';

// 配置存储策略
const USE_SYNC = true; // 设为true使用sync storage（跨设备同步），false使用local storage
const STORAGE_API = USE_SYNC ? chrome.storage.sync : chrome.storage.local;

// Sync storage限制：单项8KB，总量100KB
// 需要对大数据进行分片存储
const MAX_ITEM_SIZE = 8000; // 留点余量，实际限制是8192字节

export const useStorage = () => {
  const [currentPlan, setCurrentPlan] = useState<DailyPlan | null>(null);
  const [appState, setAppState] = useState<AppState | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>('idle');

  // 检查数据大小
  const checkDataSize = (data: any): boolean => {
    const size = new Blob([JSON.stringify(data)]).size;
    return size < MAX_ITEM_SIZE;
  };

  // 加载数据
  const loadData = useCallback(async () => {
    console.log('Loading data from storage...');
    try {
      setSyncStatus('syncing');
      
      // 尝试从sync storage加载
      let result = await STORAGE_API.get(['currentPlan', 'appState']);
      console.log('Loaded from sync storage:', result.currentPlan?.id, result.currentPlan?.date);
      
      // 如果使用sync但没有数据，尝试从local迁移
      if (USE_SYNC && !result.currentPlan) {
        const localData = await chrome.storage.local.get(['currentPlan', 'appState']);
        console.log('Checking local storage:', localData.currentPlan?.id, localData.currentPlan?.date);
        if (localData.currentPlan) {
          // 迁移数据到sync
          // Migrating data from local to sync storage
          if (checkDataSize(localData.currentPlan)) {
            await STORAGE_API.set({ currentPlan: localData.currentPlan });
            result.currentPlan = localData.currentPlan;
            console.log('Migrated data to sync storage');
          } else {
            console.warn('Plan data too large for sync storage, using local storage');
            result.currentPlan = localData.currentPlan;
          }
        }
      }
      
      // 如果仍然没有数据，直接从local读取
      if (!result.currentPlan) {
        const localData = await chrome.storage.local.get(['currentPlan']);
        if (localData.currentPlan) {
          console.log('Found plan in local storage:', localData.currentPlan.id, localData.currentPlan.date);
          result.currentPlan = localData.currentPlan;
        }
      }
      
      setCurrentPlan(result.currentPlan || null);
      setAppState(result.appState || {
        completedTasks: 0,
        totalTasks: 0,
        lastActiveTime: Date.now()
      });
      
      console.log('Data loaded successfully, current plan:', result.currentPlan?.id);
      setSyncStatus('synced');
    } catch (error) {
      console.error('Failed to load data from storage:', error);
      setSyncStatus('error');
      
      // 降级到local storage
      if (USE_SYNC) {
        try {
          const localResult = await chrome.storage.local.get(['currentPlan', 'appState']);
          console.log('Fallback to local storage:', localResult.currentPlan?.id);
          setCurrentPlan(localResult.currentPlan || null);
          setAppState(localResult.appState || {
            completedTasks: 0,
            totalTasks: 0,
            lastActiveTime: Date.now()
          });
        } catch (localError) {
          console.error('Failed to load from local storage:', localError);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 保存计划
  const savePlan = useCallback(async (plan: DailyPlan) => {
    console.log('Saving plan:', { id: plan.id, date: plan.date, tasks: plan.tasks.length });
    try {
      setSyncStatus('syncing');
      
      // 检查数据大小
      if (USE_SYNC && !checkDataSize(plan)) {
        console.warn('Plan too large for sync storage, saving locally only');
        await chrome.storage.local.set({ currentPlan: plan });
      } else {
        // 同时保存到选定的存储和local（作为备份）
        await Promise.all([
          STORAGE_API.set({ currentPlan: plan }),
          USE_SYNC ? chrome.storage.local.set({ currentPlan: plan }) : Promise.resolve()
        ]);
      }
      
      console.log('Plan saved successfully');
      setCurrentPlan(plan);
      setSyncStatus('synced');
      
      // 验证保存
      const verify = await chrome.storage.local.get(['currentPlan']);
      console.log('Verification - saved plan:', verify.currentPlan?.id, verify.currentPlan?.date);
    } catch (error) {
      console.error('Failed to save plan:', error);
      setSyncStatus('error');
      
      // 降级到local storage
      try {
        await chrome.storage.local.set({ currentPlan: plan });
        setCurrentPlan(plan);
        console.log('Saved to local storage as fallback');
      } catch (localError) {
        console.error('Failed to save to local storage:', localError);
      }
    }
  }, []);

  // 更新应用状态
  const updateAppState = useCallback(async (newState: Partial<AppState>) => {
    const currentState = appState || {
      completedTasks: 0,
      totalTasks: 0,
      lastActiveTime: Date.now()
    };
    const updatedState = { ...currentState, ...newState };
    
    try {
      setSyncStatus('syncing');
      await Promise.all([
        STORAGE_API.set({ appState: updatedState }),
        USE_SYNC ? chrome.storage.local.set({ appState: updatedState }) : Promise.resolve()
      ]);
      setAppState(updatedState);
      setSyncStatus('synced');
    } catch (error) {
      console.error('Failed to update app state:', error);
      setSyncStatus('error');
    }
  }, [appState]);

  // 清除数据
  const clearData = useCallback(async () => {
    try {
      setSyncStatus('syncing');
      
      // 清除所有存储
      await Promise.all([
        STORAGE_API.clear(),
        chrome.storage.local.clear()
      ]);
      
      setCurrentPlan(null);
      setAppState({
        completedTasks: 0,
        totalTasks: 0,
        lastActiveTime: Date.now()
      });
      setSyncStatus('synced');
    } catch (error) {
      console.error('Failed to clear data:', error);
      setSyncStatus('error');
    }
  }, []);

  // 获取存储信息
  const getStorageInfo = useCallback(async () => {
    try {
      const syncQuota = await chrome.storage.sync.getBytesInUse();
      const localQuota = await chrome.storage.local.getBytesInUse();
      
      return {
        syncUsed: syncQuota,
        syncLimit: chrome.storage.sync.QUOTA_BYTES,
        localUsed: localQuota,
        localLimit: chrome.storage.local.QUOTA_BYTES,
        usingSync: USE_SYNC
      };
    } catch (error) {
      console.error('Failed to get storage info:', error);
      return null;
    }
  }, []);

  // 监听存储变化（用于多窗口/标签页同步）
  useEffect(() => {
    const handleStorageChange = (changes: any, areaName: string) => {
      if (areaName === (USE_SYNC ? 'sync' : 'local')) {
        if (changes.currentPlan) {
          setCurrentPlan(changes.currentPlan.newValue || null);
        }
        if (changes.appState) {
          setAppState(changes.appState.newValue || null);
        }
      }
    };

    chrome.storage.onChanged.addListener(handleStorageChange);
    
    return () => {
      chrome.storage.onChanged.removeListener(handleStorageChange);
    };
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return {
    currentPlan,
    appState,
    isLoading,
    syncStatus,
    savePlan,
    updateAppState,
    clearData,
    reload: loadData,
    getStorageInfo
  };
};