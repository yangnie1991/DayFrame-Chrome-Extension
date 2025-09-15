import React from 'react';
import { DailyPlan } from '../types';
import { Moon, CheckCircle2, Star, Circle, Calendar, Clock, Heart } from 'lucide-react';

interface SealedPlanViewProps {
  plan: DailyPlan;
  onContinue: () => void;
}

export const SealedPlanView: React.FC<SealedPlanViewProps> = ({ plan, onContinue }) => {
  const getPriorityIcon = (priority: 'low' | 'medium' | 'high') => {
    switch (priority) {
      case 'high': return <Star className="w-4 h-4 text-red-400" fill="currentColor" />;
      case 'medium': return <Circle className="w-4 h-4 text-yellow-400" fill="currentColor" />;
      case 'low': return <Circle className="w-4 h-4 text-green-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-indigo-900 p-8">
      <div className="max-w-2xl mx-auto">
        {/* 成功提示 */}
        <div className="text-center mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-white/20 rounded-full mb-4 animate-pulse">
            <Moon className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl font-bold text-white mb-2">封印成功</h1>
          <p className="text-blue-200">明日计划已妥善保存，等待晨曦唤醒</p>
        </div>

        {/* 计划详情卡片 */}
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6 mb-6 border border-white/20">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-5 h-5 text-blue-300" />
            <span className="text-lg font-semibold text-white">
              {new Date(plan.date).toLocaleDateString('zh-CN', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric',
                weekday: 'long'
              })}
            </span>
          </div>

          {/* 任务列表 */}
          <div className="mb-6">
            <h3 className="text-sm font-medium text-blue-200 mb-3">明日任务 ({plan.tasks.length})</h3>
            <div className="space-y-2">
              {plan.tasks.map((task, index) => (
                <div key={task.id} className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                  <span className="text-white/60 text-sm">{index + 1}.</span>
                  <CheckCircle2 className="w-4 h-4 text-white/40" />
                  <span className="flex-1 text-white">{task.text}</span>
                  {getPriorityIcon(task.priority)}
                </div>
              ))}
            </div>
          </div>

          {/* 晚间反思 */}
          {plan.eveningReflection && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-blue-200 mb-2">今日反思</h3>
              <div className="p-3 bg-white/5 rounded-lg">
                <p className="text-white/90 text-sm leading-relaxed">{plan.eveningReflection}</p>
              </div>
            </div>
          )}

          {/* 明日意图 */}
          {plan.morningIntention && (
            <div className="mb-6">
              <h3 className="text-sm font-medium text-blue-200 mb-2 flex items-center gap-2">
                <Heart className="w-4 h-4" />
                明日意图
              </h3>
              <div className="p-4 bg-gradient-to-r from-pink-500/10 to-purple-500/10 rounded-lg border border-pink-500/20">
                <p className="text-white font-medium italic">{plan.morningIntention}</p>
              </div>
            </div>
          )}

          {/* 封印时间 */}
          <div className="flex items-center gap-2 text-sm text-white/60">
            <Clock className="w-4 h-4" />
            <span>封印时间：{new Date(plan.createdAt).toLocaleTimeString('zh-CN')}</span>
          </div>
        </div>

        {/* 提示信息 */}
        <div className="bg-blue-500/20 backdrop-blur-lg rounded-2xl p-4 mb-6 border border-blue-400/30">
          <p className="text-blue-100 text-sm leading-relaxed">
            💫 计划已安全封存。明天早上打开时，将自动展示为今日任务。
            记得早点休息，为明天储备能量！
          </p>
        </div>

        {/* 继续按钮 */}
        <button
          onClick={onContinue}
          className="w-full py-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white font-semibold rounded-2xl transition-all transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <span className="text-lg">晚安，好梦 ✨</span>
        </button>
      </div>
    </div>
  );
};