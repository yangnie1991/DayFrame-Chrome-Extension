import React, { useState, useEffect } from 'react';
import { Plus, Trash2, Star, Circle, CheckCircle2 } from 'lucide-react';
import { Task, DailyPlan } from '../types';
import { generateId, formatDate, getMotivationalQuote } from '../utils';
import { timeSimulator } from '../services/timeSimulator';
import { ipTimeService } from '../services/ipTimeService';
import { useStorage } from '../hooks/useStorage';

interface EveningSealProps {
  onComplete: (plan: DailyPlan) => void;
}

export const EveningSeal: React.FC<EveningSealProps> = ({ onComplete }) => {
  const { savePlan, currentPlan } = useStorage();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTaskText, setNewTaskText] = useState('');
  const [reflection, setReflection] = useState('');
  const [intention, setIntention] = useState('');
  const [isSealing, setIsSealing] = useState(false);
  const [currentTime, setCurrentTime] = useState(timeSimulator.getCurrentTime());
  const [timeSource, setTimeSource] = useState(timeSimulator.getTimeSource());

  useEffect(() => {
    setIntention(getMotivationalQuote());

    // 检查是否已经有明天的计划
    if (currentPlan && currentPlan.sealed) {
      const tomorrow = new Date(timeSimulator.getCurrentTime());
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = formatDate(tomorrow);

      if (currentPlan.date === tomorrowDate) {
        // 已经有明天的计划，直接跳转
        onComplete(currentPlan);
      }
    }
  }, [currentPlan]);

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

  const addTask = () => {
    if (!newTaskText.trim()) return;
    
    const task: Task = {
      id: generateId(),
      text: newTaskText.trim(),
      completed: false,
      priority: 'medium',
      createdAt: Date.now()
    };
    
    setTasks([...tasks, task]);
    setNewTaskText('');
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  const setPriority = (id: string, priority: Task['priority']) => {
    setTasks(tasks.map(t => t.id === id ? { ...t, priority } : t));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      addTask();
    }
  };

  const sealPlan = async () => {
    if (tasks.length === 0) {
      alert('请至少添加一个任务');
      return;
    }

    if (isSealing) {
      console.log('Already sealing, preventing duplicate operation');
      return;
    }

    // 检查是否已经有明天的计划
    if (currentPlan && currentPlan.sealed) {
      const tomorrow = new Date(timeSimulator.getCurrentTime());
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowDate = formatDate(tomorrow);
      
      if (currentPlan.date === tomorrowDate) {
        alert('明天的计划已经创建，请在明天早上查看执行');
        return;
      }
    }

    setIsSealing(true);

    try {
      // 使用时间模拟器获取当前时间，然后加一天
      const currentTime = timeSimulator.getCurrentTime();
      const tomorrow = new Date(currentTime);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const plan: DailyPlan = {
        id: generateId(),
        date: formatDate(tomorrow), // Tomorrow based on simulated time
        tasks,
        eveningReflection: reflection,
        morningIntention: intention,
        createdAt: currentTime.getTime(),
        sealed: true
      };

      console.log('Sealing plan for date:', plan.date, 'with', plan.tasks.length, 'tasks');
      
      // 保存计划
      await savePlan(plan);
      
      // 验证保存成功
      const savedData = await chrome.storage.local.get(['currentPlan']);
      if (savedData.currentPlan && savedData.currentPlan.id === plan.id) {
        console.log('Plan verified in storage:', savedData.currentPlan.id);
        // 保存成功后才调用完成回调
        onComplete(plan);
      } else {
        throw new Error('保存验证失败');
      }
    } catch (error) {
      console.error('Failed to seal plan:', error);
      alert('保存计划失败，请重试');
      setIsSealing(false);
    }
  };

  const getPriorityIcon = (priority: Task['priority']) => {
    switch (priority) {
      case 'high': return <Star className="w-4 h-4 text-red-400" fill="currentColor" />;
      case 'medium': return <Circle className="w-4 h-4 text-yellow-400" fill="currentColor" />;
      case 'low': return <Circle className="w-4 h-4 text-green-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 p-8">
      <div className="max-w-2xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">晚安封印</h1>
          <p className="text-indigo-200">为明天的自己准备一份礼物</p>
          {/* 时间显示 */}
          <div className="mt-4">
            <p className="text-lg text-white/80">
              {currentTime.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                weekday: 'long'
              })}
            </p>
            <p className="text-2xl font-semibold text-white mt-1">
              {currentTime.toLocaleTimeString('zh-CN', {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit'
              })}
            </p>
            <p className="text-xs text-white/60 mt-1">
              {timeSource === 'ip' && '🌍 IP时间'}
              {timeSource === 'simulated' && '🎭 模拟时间'}
              {timeSource === 'system' && '🕰️ 系统时间'}
            </p>
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">明日任务</h2>
          
          <div className="flex gap-2 mb-4">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="添加明日要完成的任务..."
              className="flex-1 px-4 py-2 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/40"
            />
            <button
              onClick={addTask}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 border border-white/30 rounded-lg text-white transition-colors"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-3">
            {tasks.map((task) => (
              <div key={task.id} className="flex items-center gap-3 p-3 bg-white/10 rounded-lg">
                <CheckCircle2 className="w-5 h-5 text-white/40" />
                <span className="flex-1 text-white">{task.text}</span>
                
                <div className="flex gap-1">
                  {(['low', 'medium', 'high'] as const).map((priority) => (
                    <button
                      key={priority}
                      onClick={() => setPriority(task.id, priority)}
                      className={`p-1 rounded ${task.priority === priority ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'} transition-colors`}
                    >
                      {getPriorityIcon(priority)}
                    </button>
                  ))}
                </div>

                <button
                  onClick={() => removeTask(task.id)}
                  className="p-1 text-red-400 hover:text-red-300 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6">
          <h2 className="text-xl font-semibold text-white mb-4">今日反思</h2>
          <textarea
            value={reflection}
            onChange={(e) => setReflection(e.target.value)}
            placeholder="今天做得好的地方，需要改进的地方..."
            className="w-full h-24 px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/40 resize-none"
          />
        </div>

        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">明日意图</h2>
          <textarea
            value={intention}
            onChange={(e) => setIntention(e.target.value)}
            placeholder="明天想要达成的状态和心境..."
            className="w-full h-24 px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-white/60 focus:outline-none focus:ring-2 focus:ring-white/40 resize-none"
          />
        </div>

        <button
          onClick={sealPlan}
          disabled={tasks.length === 0 || isSealing}
          className="w-full py-4 bg-gradient-to-r from-pink-500 to-purple-600 hover:from-pink-600 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 disabled:cursor-not-allowed text-white font-semibold rounded-2xl transition-all transform hover:scale-[1.02] active:scale-[0.98] relative"
        >
          {isSealing ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin h-5 w-5 mr-3" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              正在封印中...
            </span>
          ) : (
            <span className="text-lg">🌙 封印今夜，唤醒明日</span>
          )}
        </button>
      </div>
    </div>
  );
};