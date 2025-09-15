import React, { useState, useEffect } from 'react';
import { Clock, RotateCcw, Play, X } from 'lucide-react';
import { timeSimulator } from '../services/timeSimulator';

interface TimeControllerProps {
  onTimeChange?: () => void;
}

export const TimeController: React.FC<TimeControllerProps> = ({ onTimeChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [currentTime, setCurrentTime] = useState(timeSimulator.formatCurrentTime());
  const [isSimulating, setIsSimulating] = useState(timeSimulator.isSimulating());
  const [customHour, setCustomHour] = useState(12);
  const [customMinute, setCustomMinute] = useState(0);

  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(timeSimulator.formatCurrentTime());
      setIsSimulating(timeSimulator.isSimulating());
      onTimeChange?.();
    };

    // 添加监听器
    timeSimulator.addListener(updateTime);

    // 定时更新显示
    const interval = setInterval(updateTime, 1000);

    return () => {
      timeSimulator.removeListener(updateTime);
      clearInterval(interval);
    };
  }, [onTimeChange]);

  const handleQuickSet = (time: 'morning' | 'afternoon' | 'evening' | 'yesterday' | 'tomorrow-morning' | 'tomorrow-afternoon') => {
    switch (time) {
      case 'morning':
        timeSimulator.setToMorning();
        break;
      case 'afternoon':
        timeSimulator.setToAfternoon();
        break;
      case 'evening':
        timeSimulator.setToEvening();
        break;
      case 'yesterday':
        timeSimulator.setToYesterdayEvening();
        break;
      case 'tomorrow-morning':
        timeSimulator.setToTomorrowMorning();
        break;
      case 'tomorrow-afternoon':
        timeSimulator.setToTomorrowAfternoon();
        break;
    }
  };

  const handleCustomTime = () => {
    timeSimulator.setTime(customHour, customMinute);
  };

  const handleReset = () => {
    timeSimulator.clearSimulation();
  };

  // 显示测试工具的开关
  // 可以通过在控制台设置 localStorage.setItem('showTestTools', 'false') 来隐藏
  const showTestTools = localStorage.getItem('showTestTools') !== 'false';
  
  if (!showTestTools) {
    return null;
  }

  return (
    <>
      {/* 浮动按钮 */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-4 left-4 p-3 rounded-full shadow-lg transition-all z-50 ${
          isSimulating 
            ? 'bg-orange-500 hover:bg-orange-600 animate-pulse' 
            : 'bg-blue-500 hover:bg-blue-600'
        } text-white`}
        title="时间控制器"
      >
        <Clock className="w-5 h-5" />
      </button>

      {/* 控制面板 */}
      {isOpen && (
        <div className="fixed bottom-20 left-4 w-80 bg-white rounded-lg shadow-2xl p-4 z-50">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Clock className="w-5 h-5" />
              时间控制器
            </h3>
            <button
              onClick={() => setIsOpen(false)}
              className="text-gray-500 hover:text-gray-700"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 当前时间显示 */}
          <div className="mb-4 p-3 bg-gray-100 rounded-lg">
            <div className="text-sm text-gray-600 mb-1">当前时间</div>
            <div className="text-base font-medium text-gray-800">{currentTime}</div>
            {isSimulating && (
              <div className="text-xs text-orange-600 mt-1 flex items-center gap-1">
                <Play className="w-3 h-3" />
                模拟模式
              </div>
            )}
          </div>

          {/* 快捷时间按钮 */}
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">快捷设置</div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => handleQuickSet('morning')}
                className="px-3 py-2 bg-yellow-100 hover:bg-yellow-200 text-yellow-800 rounded-lg text-sm transition-colors"
              >
                🌅 今早 7:00
              </button>
              <button
                onClick={() => handleQuickSet('afternoon')}
                className="px-3 py-2 bg-blue-100 hover:bg-blue-200 text-blue-800 rounded-lg text-sm transition-colors"
              >
                ☀️ 今午 14:00
              </button>
              <button
                onClick={() => handleQuickSet('evening')}
                className="px-3 py-2 bg-purple-100 hover:bg-purple-200 text-purple-800 rounded-lg text-sm transition-colors"
              >
                🌙 今晚 20:00
              </button>
              <button
                onClick={() => handleQuickSet('yesterday')}
                className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg text-sm transition-colors"
              >
                📅 昨晚 22:00
              </button>
              <button
                onClick={() => handleQuickSet('tomorrow-morning')}
                className="px-3 py-2 bg-green-100 hover:bg-green-200 text-green-800 rounded-lg text-sm transition-colors"
              >
                🌆 明早 7:00
              </button>
              <button
                onClick={() => handleQuickSet('tomorrow-afternoon')}
                className="px-3 py-2 bg-cyan-100 hover:bg-cyan-200 text-cyan-800 rounded-lg text-sm transition-colors"
              >
                🌤️ 明午 14:00
              </button>
            </div>
          </div>

          {/* 日期导航 */}
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">日期导航</div>
            <div className="flex items-center justify-between gap-2">
              <button
                onClick={() => timeSimulator.addDays(-1)}
                className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white rounded text-sm transition-colors"
              >
                ← 前一天
              </button>
              <span className="text-sm font-medium text-gray-700">
                {timeSimulator.getCurrentTime().toLocaleDateString('zh-CN')}
              </span>
              <button
                onClick={() => timeSimulator.addDays(1)}
                className="px-3 py-1 bg-gray-500 hover:bg-gray-600 text-white rounded text-sm transition-colors"
              >
                后一天 →
              </button>
            </div>
          </div>

          {/* 自定义时间 */}
          <div className="mb-4">
            <div className="text-sm text-gray-600 mb-2">自定义时间</div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="0"
                max="23"
                value={customHour}
                onChange={(e) => setCustomHour(Number(e.target.value))}
                className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                placeholder="时"
              />
              <span className="text-gray-600">:</span>
              <input
                type="number"
                min="0"
                max="59"
                value={customMinute}
                onChange={(e) => setCustomMinute(Number(e.target.value))}
                className="w-16 px-2 py-1 border border-gray-300 rounded text-center"
                placeholder="分"
              />
              <button
                onClick={handleCustomTime}
                className="px-3 py-1 bg-green-500 hover:bg-green-600 text-white rounded text-sm transition-colors"
              >
                设置
              </button>
            </div>
          </div>

          {/* 重置按钮 */}
          {isSimulating && (
            <button
              onClick={handleReset}
              className="w-full px-4 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              恢复真实时间
            </button>
          )}

          {/* 测试场景说明 */}
          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <div className="text-xs text-blue-800">
              <div className="font-semibold mb-1">测试场景：</div>
              <ul className="space-y-1">
                <li>• 早上：显示晨间执行界面</li>
                <li>• 下午：显示执行进度</li>
                <li>• 晚上：显示晚间规划界面</li>
                <li>• 昨晚：测试跨日计划</li>
              </ul>
            </div>
          </div>
        </div>
      )}
    </>
  );
};