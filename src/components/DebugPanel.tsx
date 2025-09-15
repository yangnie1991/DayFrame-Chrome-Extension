import React, { useState } from 'react';
import { useStorage } from '../hooks/useStorage';
import { DailyPlan, Task } from '../types';
import { generateId, formatDate } from '../utils';
import { clearAllStorageData, resetToInitialState } from '../utils/clearData';
import { timeSimulator } from '../services/timeSimulator';
import { ipTimeService } from '../services/ipTimeService';

interface DebugPanelProps {
  onClose: () => void;
}

export const DebugPanel: React.FC<DebugPanelProps> = ({ onClose }) => {
  const { currentPlan, savePlan, clearPlan, reload } = useStorage();
  const [customDate, setCustomDate] = useState(formatDate(timeSimulator.getCurrentTime()));

  const createTestPlan = async (forToday: boolean = true) => {
    const targetDate = forToday
      ? formatDate(timeSimulator.getCurrentTime())
      : customDate;

    const testPlan: DailyPlan = {
      id: generateId(),
      date: targetDate,
      tasks: [
        {
          id: generateId(),
          text: '完成项目文档',
          completed: false,
          priority: 'high',
          createdAt: Date.now()
        },
        {
          id: generateId(),
          text: '代码审查',
          completed: false,
          priority: 'medium',
          createdAt: Date.now()
        },
        {
          id: generateId(),
          text: '团队会议',
          completed: false,
          priority: 'low',
          createdAt: Date.now()
        }
      ],
      morningIntention: '今天要保持专注，完成重要任务',
      eveningReflection: '测试反思内容',
      createdAt: Date.now(),
      sealed: true
    };

    await savePlan(testPlan);
    await reload();
    alert(`已创建${targetDate}的测试计划`);
  };

  const toggleTaskCompletion = async (taskId: string) => {
    if (!currentPlan) return;

    const updatedPlan = {
      ...currentPlan,
      tasks: currentPlan.tasks.map(task =>
        task.id === taskId
          ? { ...task, completed: !task.completed, completedAt: !task.completed ? Date.now() : undefined }
          : task
      )
    };

    await savePlan(updatedPlan);
    await reload();
  };

  const timeInfo = ipTimeService.getTimeOffsetInfo();
  const currentTime = timeSimulator.getCurrentTime();
  const timeSource = timeSimulator.getTimeSource();

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-[9999]">
      <div className="bg-white rounded-lg max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-bold">🛠️ 调试面板</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        {/* 时间信息 */}
        <div className="bg-blue-50 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">⏰ 时间信息</h3>
          <div className="space-y-1 text-sm">
            <p><strong>当前时间:</strong> {currentTime.toLocaleString('zh-CN')}</p>
            <p><strong>时间源:</strong> {timeSource === 'ip' ? '🌍 IP时间' : timeSource === 'simulated' ? '🎭 模拟时间' : '🕰️ 系统时间'}</p>
            {timeInfo.location && (
              <p><strong>IP位置:</strong> {timeInfo.location}</p>
            )}
            {timeInfo.offsetHours !== 0 && (
              <p><strong>时间偏差:</strong> {timeInfo.offsetHours > 0 ? '+' : ''}{timeInfo.offsetHours.toFixed(1)}小时</p>
            )}
          </div>
        </div>

        {/* 当前计划信息 */}
        <div className="bg-gray-50 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-2">📋 当前计划</h3>
          {currentPlan ? (
            <div className="space-y-2 text-sm">
              <p><strong>日期:</strong> {currentPlan.date}</p>
              <p><strong>状态:</strong> {currentPlan.sealed ? '✅ 已封印' : '📝 未封印'}</p>
              <p><strong>任务数:</strong> {currentPlan.tasks.length}</p>
              <p><strong>完成数:</strong> {currentPlan.tasks.filter(t => t.completed).length}</p>

              {/* 任务列表 */}
              <div className="mt-3">
                <p className="font-medium mb-1">任务列表:</p>
                {currentPlan.tasks.map(task => (
                  <div key={task.id} className="flex items-center gap-2 ml-4">
                    <input
                      type="checkbox"
                      checked={task.completed}
                      onChange={() => toggleTaskCompletion(task.id)}
                      className="cursor-pointer"
                    />
                    <span className={task.completed ? 'line-through text-gray-500' : ''}>
                      {task.text}
                    </span>
                    <span className={`text-xs px-1 py-0.5 rounded ${
                      task.priority === 'high' ? 'bg-red-100 text-red-600' :
                      task.priority === 'medium' ? 'bg-yellow-100 text-yellow-600' :
                      'bg-green-100 text-green-600'
                    }`}>
                      {task.priority}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-gray-500 text-sm">没有计划</p>
          )}
        </div>

        {/* 快速操作 */}
        <div className="bg-yellow-50 rounded-lg p-4 mb-4">
          <h3 className="font-semibold mb-3">⚡ 快速操作</h3>
          <div className="space-y-2">
            <button
              onClick={() => createTestPlan(true)}
              className="w-full px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 text-sm"
            >
              创建今天的测试计划
            </button>

            <div className="flex gap-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                className="flex-1 px-3 py-2 border rounded text-sm"
              />
              <button
                onClick={() => createTestPlan(false)}
                className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600 text-sm"
              >
                创建指定日期计划
              </button>
            </div>

            <button
              onClick={async () => {
                await clearPlan();
                await reload();
                alert('已清除当前计划');
              }}
              className="w-full px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600 text-sm"
            >
              清除当前计划
            </button>

            <button
              onClick={async () => {
                try {
                  await clearAllStorageData();
                  alert('✅ 所有数据已清除！\n\n页面将在3秒后自动刷新...');
                  setTimeout(() => {
                    window.location.reload();
                  }, 3000);
                } catch (error) {
                  alert('清除数据失败：' + error);
                }
              }}
              className="w-full px-4 py-2 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
            >
              清除所有数据
            </button>

            <button
              onClick={async () => {
                try {
                  await resetToInitialState();
                  alert('✅ 已重置到初始状态！\n\n页面将在3秒后自动刷新...');
                  setTimeout(() => {
                    window.location.reload();
                  }, 3000);
                } catch (error) {
                  alert('重置失败：' + error);
                }
              }}
              className="w-full px-4 py-2 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-sm"
            >
              重置到初始状态
            </button>

            <button
              onClick={reload}
              className="w-full px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 text-sm"
            >
              刷新数据
            </button>
          </div>
        </div>

        {/* 时间模拟 */}
        <div className="bg-green-50 rounded-lg p-4">
          <h3 className="font-semibold mb-3">🎭 时间模拟</h3>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => {
                timeSimulator.setToMorning();
                window.location.reload();
              }}
              className="px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600 text-sm"
            >
              早晨 7:00
            </button>
            <button
              onClick={() => {
                timeSimulator.setToAfternoon();
                window.location.reload();
              }}
              className="px-3 py-1 bg-orange-500 text-white rounded hover:bg-orange-600 text-sm"
            >
              下午 14:00
            </button>
            <button
              onClick={() => {
                timeSimulator.setToEvening();
                window.location.reload();
              }}
              className="px-3 py-1 bg-indigo-500 text-white rounded hover:bg-indigo-600 text-sm"
            >
              晚上 20:00
            </button>
            <button
              onClick={() => {
                timeSimulator.clearSimulation();
                window.location.reload();
              }}
              className="col-span-3 px-3 py-1 bg-gray-500 text-white rounded hover:bg-gray-600 text-sm"
            >
              恢复真实时间
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};