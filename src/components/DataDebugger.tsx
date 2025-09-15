import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, Trash2, Save, Calendar } from 'lucide-react';
import { useStorage } from '../hooks/useStorage';
import { timeSimulator } from '../services/timeSimulator';
import { formatDate } from '../utils';

export const DataDebugger: React.FC = () => {
  const { currentPlan, savePlan, clearData, reload } = useStorage();
  const [isOpen, setIsOpen] = useState(false);
  const [storageData, setStorageData] = useState<any>(null);
  const [showDebugger] = useState(localStorage.getItem('showTestTools') !== 'false');

  useEffect(() => {
    if (isOpen) {
      loadStorageData();
    }
  }, [isOpen]);

  const loadStorageData = async () => {
    const [localData, syncData] = await Promise.all([
      chrome.storage.local.get(null),
      chrome.storage.sync.get(null)
    ]);
    setStorageData({ local: localData, sync: syncData });
  };

  const testSaveData = async () => {
    const testPlan = {
      id: 'test-' + Date.now(),
      date: formatDate(new Date()),
      tasks: [
        {
          id: 'task1',
          text: '测试任务1',
          completed: false,
          priority: 'high' as const,
          createdAt: Date.now()
        }
      ],
      eveningReflection: '测试反思',
      morningIntention: '测试意图',
      createdAt: Date.now(),
      sealed: true
    };
    
    await savePlan(testPlan);
    alert('测试数据已保存');
    await loadStorageData();
  };

  const simulateYesterdayPlan = async () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    
    const yesterdayPlan = {
      id: 'yesterday-' + Date.now(),
      date: formatDate(yesterday),
      tasks: [
        {
          id: 'task1',
          text: '昨天的任务1',
          completed: false,
          priority: 'high' as const,
          createdAt: Date.now()
        },
        {
          id: 'task2',
          text: '昨天的任务2',
          completed: true,
          priority: 'medium' as const,
          createdAt: Date.now(),
          completedAt: Date.now()
        }
      ],
      eveningReflection: '昨天的反思',
      morningIntention: '昨天的意图',
      createdAt: yesterday.getTime(),
      sealed: true
    };
    
    await savePlan(yesterdayPlan);
    alert('昨天的计划已创建');
    await loadStorageData();
  };

  const simulateTodayPlan = async () => {
    const today = new Date();
    
    const todayPlan = {
      id: 'today-' + Date.now(),
      date: formatDate(today),
      tasks: [
        {
          id: 'task1',
          text: '今天的任务1',
          completed: false,
          priority: 'high' as const,
          createdAt: Date.now()
        },
        {
          id: 'task2',
          text: '今天的任务2',
          completed: false,
          priority: 'low' as const,
          createdAt: Date.now()
        }
      ],
      eveningReflection: '今天的反思',
      morningIntention: '今天的意图',
      createdAt: today.getTime(),
      sealed: true
    };
    
    await savePlan(todayPlan);
    alert('今天的计划已创建');
    await loadStorageData();
  };

  if (!showDebugger) return null;

  return (
    <>
      {/* 浮动按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 p-3 bg-green-500 hover:bg-green-600 rounded-full shadow-lg text-white z-50"
        title="数据调试器"
      >
        <Database className="w-5 h-5" />
      </button>

      {/* 调试面板 */}
      {isOpen && (
        <div className="fixed bottom-20 right-4 w-96 max-h-[600px] bg-white rounded-lg shadow-2xl overflow-hidden z-50">
          <div className="bg-green-500 text-white p-3 flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <Database className="w-5 h-5" />
              数据调试器
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-white/80 hover:text-white"
            >
              ✕
            </button>
          </div>

          <div className="p-4 max-h-[500px] overflow-y-auto">
            {/* 当前计划信息 */}
            <div className="mb-4 p-3 bg-gray-100 rounded">
              <h4 className="font-semibold text-gray-700 mb-2">当前计划</h4>
              {currentPlan ? (
                <div className="text-sm space-y-1">
                  <p><span className="font-medium">ID:</span> {currentPlan.id}</p>
                  <p><span className="font-medium">日期:</span> {currentPlan.date}</p>
                  <p><span className="font-medium">任务数:</span> {currentPlan.tasks.length}</p>
                  <p><span className="font-medium">已封印:</span> {currentPlan.sealed ? '是' : '否'}</p>
                  <p><span className="font-medium">创建时间:</span> {new Date(currentPlan.createdAt).toLocaleString()}</p>
                </div>
              ) : (
                <p className="text-gray-500">无当前计划</p>
              )}
            </div>

            {/* 时间信息 */}
            <div className="mb-4 p-3 bg-blue-50 rounded">
              <h4 className="font-semibold text-gray-700 mb-2">时间信息</h4>
              <div className="text-sm space-y-1">
                <p><span className="font-medium">当前时间:</span> {timeSimulator.formatCurrentTime()}</p>
                <p><span className="font-medium">模拟模式:</span> {timeSimulator.isSimulating() ? '是' : '否'}</p>
                <p><span className="font-medium">今天日期:</span> {formatDate(timeSimulator.getCurrentTime())}</p>
              </div>
            </div>

            {/* 操作按钮 */}
            <div className="space-y-2 mb-4">
              <button
                onClick={loadStorageData}
                className="w-full px-3 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                刷新存储数据
              </button>
              
              <button
                onClick={testSaveData}
                className="w-full px-3 py-2 bg-green-500 hover:bg-green-600 text-white rounded flex items-center justify-center gap-2"
              >
                <Save className="w-4 h-4" />
                保存测试数据
              </button>

              <button
                onClick={simulateYesterdayPlan}
                className="w-full px-3 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                创建昨天的计划
              </button>

              <button
                onClick={simulateTodayPlan}
                className="w-full px-3 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded flex items-center justify-center gap-2"
              >
                <Calendar className="w-4 h-4" />
                创建今天的计划
              </button>
              
              <button
                onClick={async () => {
                  await clearData();
                  await loadStorageData();
                  alert('数据已清除');
                }}
                className="w-full px-3 py-2 bg-red-500 hover:bg-red-600 text-white rounded flex items-center justify-center gap-2"
              >
                <Trash2 className="w-4 h-4" />
                清除所有数据
              </button>

              <button
                onClick={async () => {
                  await reload();
                  await loadStorageData();
                }}
                className="w-full px-3 py-2 bg-gray-500 hover:bg-gray-600 text-white rounded flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-4 h-4" />
                重新加载数据
              </button>
            </div>

            {/* 存储数据详情 */}
            {storageData && (
              <div className="space-y-3">
                <div className="p-3 bg-yellow-50 rounded">
                  <h4 className="font-semibold text-gray-700 mb-2">Local Storage</h4>
                  <pre className="text-xs overflow-x-auto bg-white p-2 rounded">
                    {JSON.stringify(storageData.local, null, 2)}
                  </pre>
                </div>
                
                <div className="p-3 bg-green-50 rounded">
                  <h4 className="font-semibold text-gray-700 mb-2">Sync Storage</h4>
                  <pre className="text-xs overflow-x-auto bg-white p-2 rounded">
                    {JSON.stringify(storageData.sync, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};