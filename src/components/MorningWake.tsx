import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle, Download, RotateCcw, Sunrise } from 'lucide-react';
import { DailyPlan, Task } from '../types';
import { useStorage } from '../hooks/useStorage';
import { useCanvas } from '../hooks/useCanvas';
import { getGreeting, getPriorityColor } from '../utils';
import { timeSimulator } from '../services/timeSimulator';
import { ipTimeService } from '../services/ipTimeService';

interface MorningWakeProps {
  plan: DailyPlan;
}

export const MorningWake: React.FC<MorningWakeProps> = ({ plan: initialPlan }) => {
  const { savePlan, updateAppState } = useStorage();
  const { generateWallpaper, downloadWallpaper } = useCanvas();
  const [plan, setPlan] = useState(initialPlan);
  const [wallpaperUrl, setWallpaperUrl] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [greeting] = useState(getGreeting());
  const [currentTime, setCurrentTime] = useState(timeSimulator.getCurrentTime());
  const [timeSource, setTimeSource] = useState(timeSimulator.getTimeSource());

  useEffect(() => {
    generateInitialWallpaper();
  }, []);

  // 更新时间显示
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(timeSimulator.getCurrentTime());
      setTimeSource(timeSimulator.getTimeSource());
    };

    const interval = setInterval(updateTime, 1000);
    timeSimulator.addListener(updateTime);

    return () => {
      clearInterval(interval);
      timeSimulator.removeListener(updateTime);
    };
  }, []);

  const generateInitialWallpaper = async () => {
    setIsGenerating(true);
    try {
      const url = await generateWallpaper(plan);
      setWallpaperUrl(url);
    } catch (error) {
      console.error('Failed to generate wallpaper:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleTask = async (taskId: string) => {
    const updatedTasks = plan.tasks.map(task => {
      if (task.id === taskId) {
        const updatedTask = {
          ...task,
          completed: !task.completed,
          completedAt: !task.completed ? Date.now() : undefined
        };
        return updatedTask;
      }
      return task;
    });

    const updatedPlan = { ...plan, tasks: updatedTasks };
    setPlan(updatedPlan);
    await savePlan(updatedPlan);

    // Update app state
    const completed = updatedTasks.filter(t => t.completed).length;
    await updateAppState({
      completedTasks: completed,
      totalTasks: updatedTasks.length,
      lastActiveTime: Date.now()
    });

    // Regenerate wallpaper
    try {
      const url = await generateWallpaper(updatedPlan);
      setWallpaperUrl(url);
    } catch (error) {
      console.error('Failed to regenerate wallpaper:', error);
    }
  };

  const handleDownload = () => {
    if (wallpaperUrl) {
      const today = new Date().toLocaleDateString('zh-CN').replace(/\//g, '-');
      downloadWallpaper(wallpaperUrl, `dayframe-${today}.png`);
    }
  };

  const resetDay = async () => {
    const resetTasks = plan.tasks.map(task => ({
      ...task,
      completed: false,
      completedAt: undefined
    }));

    const resetPlan = { ...plan, tasks: resetTasks };
    setPlan(resetPlan);
    await savePlan(resetPlan);
    await updateAppState({
      completedTasks: 0,
      totalTasks: resetTasks.length,
      lastActiveTime: Date.now()
    });

    await generateInitialWallpaper();
  };

  const completedTasks = plan.tasks.filter(t => t.completed);
  const pendingTasks = plan.tasks.filter(t => !t.completed);
  const progress = plan.tasks.length > 0 ? completedTasks.length / plan.tasks.length : 0;

  const getTaskStyle = (task: Task) => {
    const baseStyle = "flex items-center gap-3 p-4 rounded-xl transition-all duration-300 border";
    
    if (task.completed) {
      return `${baseStyle} bg-green-50 border-green-200 opacity-75`;
    }
    
    return `${baseStyle} bg-white border-gray-200 hover:border-gray-300 shadow-sm hover:shadow-md`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-100 via-pink-50 to-purple-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Sunrise className="w-8 h-8 text-orange-500" />
            <h1 className="text-4xl font-bold text-gray-800">{greeting}</h1>
          </div>
          <p className="text-lg text-gray-600">
            {currentTime.toLocaleDateString('zh-CN', {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
              weekday: 'long'
            })}
          </p>
          <p className="text-2xl font-semibold text-gray-700 mt-1">
            {currentTime.toLocaleTimeString('zh-CN', {
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit'
            })}
          </p>
          {/* 时间源标识 */}
          <p className="text-xs text-gray-500 mt-1">
            {timeSource === 'ip' && '🌍 IP时间'}
            {timeSource === 'simulated' && '🎭 模拟时间'}
            {timeSource === 'system' && '🕰️ 系统时间'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Tasks */}
          <div className="space-y-6">
            {/* Progress */}
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-semibold text-gray-800">进度跟踪</h2>
                <button
                  onClick={resetDay}
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  title="重置一天"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
              
              <div className="mb-4">
                <div className="flex justify-between text-sm text-gray-600 mb-2">
                  <span>已完成</span>
                  <span>{completedTasks.length}/{plan.tasks.length}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-gradient-to-r from-green-400 to-blue-500 h-3 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${progress * 100}%` }}
                  />
                </div>
              </div>
              
              <div className="text-center">
                <span className="text-3xl font-bold text-gray-800">
                  {Math.round(progress * 100)}%
                </span>
                <p className="text-sm text-gray-600">完成度</p>
              </div>
            </div>

            {/* Pending Tasks */}
            {pendingTasks.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">
                  待完成 ({pendingTasks.length})
                </h3>
                <div className="space-y-3">
                  {pendingTasks.map((task) => (
                    <div key={task.id} className={getTaskStyle(task)}>
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="text-gray-400 hover:text-green-500 transition-colors"
                      >
                        <Circle className="w-6 h-6" />
                      </button>
                      <div className="flex-1">
                        <span className="text-gray-800">{task.text}</span>
                      </div>
                      <div
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <div className="bg-white rounded-2xl p-6 shadow-lg">
                <h3 className="text-xl font-semibold text-gray-800 mb-4">
                  已完成 ({completedTasks.length})
                </h3>
                <div className="space-y-3">
                  {completedTasks.map((task) => (
                    <div key={task.id} className={getTaskStyle(task)}>
                      <button
                        onClick={() => toggleTask(task.id)}
                        className="text-green-500 hover:text-gray-400 transition-colors"
                      >
                        <CheckCircle2 className="w-6 h-6" />
                      </button>
                      <div className="flex-1">
                        <span className="text-gray-600 line-through">{task.text}</span>
                        {task.completedAt && (
                          <p className="text-xs text-gray-400 mt-1">
                            完成于 {new Date(task.completedAt).toLocaleTimeString('zh-CN', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        )}
                      </div>
                      <div
                        className="w-3 h-3 rounded-full opacity-50"
                        style={{ backgroundColor: getPriorityColor(task.priority) }}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Wallpaper */}
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 shadow-lg">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold text-gray-800">专属壁纸</h3>
                <button
                  onClick={handleDownload}
                  disabled={!wallpaperUrl || isGenerating}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-gray-300 text-white rounded-lg transition-colors"
                >
                  <Download className="w-4 h-4" />
                  下载
                </button>
              </div>
              
              {isGenerating ? (
                <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                  <div className="text-center">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2" />
                    <p className="text-gray-600">生成中...</p>
                  </div>
                </div>
              ) : wallpaperUrl ? (
                <div className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                  <img
                    src={wallpaperUrl}
                    alt="Generated wallpaper"
                    className="w-full h-full object-cover"
                  />
                </div>
              ) : (
                <div className="aspect-video bg-gray-100 rounded-lg flex items-center justify-center">
                  <p className="text-gray-600">壁纸生成失败</p>
                </div>
              )}
              
              <p className="text-sm text-gray-600 mt-3 text-center">
                点击下载按钮保存壁纸到本地，然后设置为桌面背景
              </p>
            </div>

            {/* Intention */}
            {plan.morningIntention && (
              <div className="bg-gradient-to-r from-purple-100 to-pink-100 rounded-2xl p-6">
                <h3 className="text-lg font-semibold text-gray-800 mb-3">今日意图</h3>
                <p className="text-gray-700 italic">"{plan.morningIntention}"</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};