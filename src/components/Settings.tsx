import React, { useState, useEffect } from 'react';
import { CloudSyncConfig } from '../services/cloudSync';
import { timeSimulator } from '../services/timeSimulator';
import { ipTimeService } from '../services/ipTimeService';

interface SettingsProps {
  onClose: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ onClose }) => {
  const [config, setConfig] = useState<CloudSyncConfig>({
    provider: 'github-gist',
    region: 'global'
  });
  const [savedKeys, setSavedKeys] = useState<any>({});
  const [showKeys, setShowKeys] = useState(false);
  const [useIPTime, setUseIPTime] = useState(true);
  const [timeOffsetInfo, setTimeOffsetInfo] = useState(ipTimeService.getTimeOffsetInfo());

  useEffect(() => {
    // 加载已保存的配置（密钥加密存储）
    loadSecureConfig();

    // 加载时间设置
    const savedUseIPTime = localStorage.getItem('useIPTime');
    if (savedUseIPTime !== null) {
      setUseIPTime(savedUseIPTime === 'true');
    }

    // 监听IP时间信息变化
    const updateTimeInfo = () => {
      setTimeOffsetInfo(ipTimeService.getTimeOffsetInfo());
    };
    ipTimeService.addListener(updateTimeInfo);

    return () => {
      ipTimeService.removeListener(updateTimeInfo);
    };
  }, []);

  const loadSecureConfig = async () => {
    try {
      // 从chrome.storage.local安全加载
      const stored = await chrome.storage.local.get(['cloudSyncConfig']);
      if (stored.cloudSyncConfig) {
        setConfig(stored.cloudSyncConfig);
        // 不显示实际密钥，只显示是否已配置
        setSavedKeys({
          github: !!stored.cloudSyncConfig.apiKey,
          cloudbase: !!stored.cloudSyncConfig.envId
        });
      }
    } catch (error) {
      console.error('Failed to load config:', error);
    }
  };

  const saveConfig = async () => {
    try {
      // 验证配置
      if (!validateConfig()) {
        alert('请填写必要的配置信息');
        return;
      }

      // 保存到chrome.storage（Chrome会自动加密）
      await chrome.storage.local.set({ cloudSyncConfig: config });
      
      // 初始化云同步
      const { cloudSyncManager } = await import('../services/cloudSync');
      await cloudSyncManager.initialize(config);
      
      alert('配置保存成功！云同步已启用。');
      onClose();
    } catch (error) {
      console.error('Failed to save config:', error);
      alert('保存失败：' + (error as Error).message);
    }
  };

  const validateConfig = () => {
    switch (config.provider) {
      case 'github-gist':
        return !!config.apiKey;
      case 'cloudbase':
        return !!config.envId;
      default:
        return false;
    }
  };

  const handleProviderChange = (provider: string) => {
    setConfig({ ...config, provider: provider as any });
  };

  const clearConfig = async () => {
    if (confirm('确定要清除所有云同步配置吗？')) {
      await chrome.storage.local.remove(['cloudSyncConfig', 'gistId']);
      setConfig({ provider: 'github-gist', region: 'global' });
      setSavedKeys({});
      alert('配置已清除');
    }
  };

  const handleTimeSourceChange = (use: boolean) => {
    setUseIPTime(use);
    timeSimulator.setUseIPTime(use);
    localStorage.setItem('useIPTime', use.toString());
  };

  const refreshIPTime = async () => {
    await ipTimeService.fetchIPTime();
    setTimeOffsetInfo(ipTimeService.getTimeOffsetInfo());
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 max-h-[80vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          🔐 云同步配置
        </h2>

        {/* 安全提示 */}
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-yellow-800">
            <strong>⚠️ 安全提示：</strong><br/>
            • 请使用您自己的API密钥，不要与他人共享<br/>
            • 密钥将安全存储在浏览器本地<br/>
            • 永远不要将密钥提交到代码仓库
          </p>
        </div>

        {/* 服务选择 */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            选择云服务提供商
          </label>
          <select
            value={config.provider}
            onChange={(e) => handleProviderChange(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="github-gist">GitHub Gist（国际）</option>
            <option value="cloudbase">腾讯云开发（国内）</option>
          </select>
        </div>

        {/* GitHub配置 */}
        {config.provider === 'github-gist' && (
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                GitHub Personal Access Token
                {savedKeys.github && (
                  <span className="ml-2 text-green-600 text-xs">✓ 已配置</span>
                )}
              </label>
              <input
                type={showKeys ? "text" : "password"}
                value={config.apiKey || ''}
                onChange={(e) => setConfig({ ...config, apiKey: e.target.value })}
                placeholder="ghp_xxxxxxxxxxxxxxxxxxxx"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                获取方式：GitHub Settings → Developer settings → Personal access tokens → 
                Generate new token（需要gist权限）
              </p>
            </div>
          </div>
        )}

        {/* 腾讯云配置 */}
        {config.provider === 'cloudbase' && (
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                环境ID
                {savedKeys.cloudbase && (
                  <span className="ml-2 text-green-600 text-xs">✓ 已配置</span>
                )}
              </label>
              <input
                type="text"
                value={config.envId || ''}
                onChange={(e) => setConfig({ ...config, envId: e.target.value })}
                placeholder="your-env-id"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                在腾讯云开发控制台获取您的环境ID
              </p>
            </div>
          </div>
        )}

        {/* 显示/隐藏密钥 */}
        <div className="flex items-center mb-6">
          <input
            type="checkbox"
            id="showKeys"
            checked={showKeys}
            onChange={(e) => setShowKeys(e.target.checked)}
            className="mr-2"
          />
          <label htmlFor="showKeys" className="text-sm text-gray-700">
            显示密钥
          </label>
        </div>

        {/* 操作按钮 */}
        <div className="flex justify-between">
          <button
            onClick={clearConfig}
            className="px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            清除配置
          </button>
          <div className="space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              onClick={saveConfig}
              className="px-4 py-2 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-colors"
            >
              保存配置
            </button>
          </div>
        </div>

        {/* 时间设置部分 */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="text-lg font-semibold text-gray-800 mb-4">
            ⏰ 时间设置
          </h3>

          {/* 时间源选择 */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              时间源选择
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="timeSource"
                  checked={useIPTime}
                  onChange={() => handleTimeSourceChange(true)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">
                  自动使用IP地址对应的时区时间（推荐）
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="timeSource"
                  checked={!useIPTime}
                  onChange={() => handleTimeSourceChange(false)}
                  className="mr-2"
                />
                <span className="text-sm text-gray-700">
                  使用系统时间
                </span>
              </label>
            </div>
          </div>

          {/* IP时间信息显示 */}
          {useIPTime && timeOffsetInfo.location && (
            <div className="bg-blue-50 rounded-lg p-3 mb-4">
              <p className="text-sm text-blue-800 font-medium mb-1">
                📍 当前IP位置
              </p>
              <p className="text-xs text-blue-700">
                {timeOffsetInfo.location}
              </p>
              {timeOffsetInfo.timezone && (
                <p className="text-xs text-blue-600 mt-1">
                  时区: {timeOffsetInfo.timezone}
                </p>
              )}
              {Math.abs(timeOffsetInfo.offsetHours) >= 0.5 && (
                <p className="text-xs text-blue-600 mt-1">
                  与系统时间相差: {Math.abs(timeOffsetInfo.offsetHours).toFixed(1)} 小时
                </p>
              )}
            </div>
          )}

          {/* 刷新按钮 */}
          {useIPTime && (
            <button
              onClick={refreshIPTime}
              className="text-sm text-blue-600 hover:text-blue-700 underline"
            >
              🔄 刷新IP时间信息
            </button>
          )}

          {/* 说明 */}
          <div className="mt-3 text-xs text-gray-500">
            <p>• IP时间会自动检测您的网络位置并使用对应时区</p>
            <p>• 适合经常旅行或使用VPN的用户</p>
            <p>• 如果系统时间准确，两者差异不会超过30分钟</p>
          </div>
        </div>

        {/* 使用说明 */}
        <div className="mt-6 pt-6 border-t border-gray-200">
          <h3 className="text-sm font-medium text-gray-700 mb-2">
            🔍 为什么需要配置？
          </h3>
          <ul className="text-xs text-gray-600 space-y-1">
            <li>• 实现跨浏览器（Chrome、Edge、Firefox）数据同步</li>
            <li>• 保护您的数据隐私，使用您自己的云存储</li>
            <li>• 国内外用户可选择最适合的服务</li>
          </ul>
        </div>
      </div>
    </div>
  );
};