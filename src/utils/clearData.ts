/**
 * 清理所有存储的数据
 */
export async function clearAllStorageData(): Promise<void> {
  try {
    // 清理 Chrome Storage API
    await chrome.storage.local.clear();
    console.log('✅ Chrome local storage cleared');

    await chrome.storage.sync.clear();
    console.log('✅ Chrome sync storage cleared');

    if (chrome.storage.session) {
      await chrome.storage.session.clear();
      console.log('✅ Chrome session storage cleared');
    }

    // 清理 Web Storage API
    localStorage.clear();
    console.log('✅ localStorage cleared');

    sessionStorage.clear();
    console.log('✅ sessionStorage cleared');

    // 清理特定的缓存项
    const keysToRemove = [
      'ipTimeCache',
      'useIPTime',
      'showTestTools',
      'cloudSyncConfig',
      'gistId',
      'lastSyncTime',
      'currentPlan',
      'appState'
    ];

    keysToRemove.forEach(key => {
      localStorage.removeItem(key);
    });

    console.log('🎉 All storage data has been cleared successfully!');

    // 验证清理结果
    const verification = await verifyDataCleared();
    if (verification.success) {
      console.log('✅ Verification passed - all data cleared');
    } else {
      console.warn('⚠️ Some data may not have been cleared:', verification.remaining);
    }
  } catch (error) {
    console.error('❌ Error clearing storage data:', error);
    throw error;
  }
}

/**
 * 验证数据是否已清理
 */
async function verifyDataCleared(): Promise<{
  success: boolean;
  remaining: {
    local: number;
    sync: number;
    localStorage: number;
  };
}> {
  const localData = await chrome.storage.local.get(null);
  const syncData = await chrome.storage.sync.get(null);

  const remaining = {
    local: Object.keys(localData).length,
    sync: Object.keys(syncData).length,
    localStorage: localStorage.length
  };

  const success = remaining.local === 0 &&
                  remaining.sync === 0 &&
                  remaining.localStorage === 0;

  return { success, remaining };
}

/**
 * 清理并重置到初始状态
 */
export async function resetToInitialState(): Promise<void> {
  await clearAllStorageData();

  // 设置默认值
  const defaults = {
    showTestTools: 'true',
    useIPTime: 'true'
  };

  Object.entries(defaults).forEach(([key, value]) => {
    localStorage.setItem(key, value);
  });

  console.log('✅ Reset to initial state with defaults');
}

// 暴露到全局以便调试
if (typeof window !== 'undefined') {
  (window as any).clearAllStorageData = clearAllStorageData;
  (window as any).resetToInitialState = resetToInitialState;
}