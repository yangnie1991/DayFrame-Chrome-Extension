import React, { useEffect, useState } from 'react';
import { EveningSeal } from './components/EveningSeal';
import { MorningWake } from './components/MorningWake';
import { SealedPlanView } from './components/SealedPlanView';
import { Settings } from './components/Settings';
import { TimeController } from './components/TimeController';
import { DataDebugger } from './components/DataDebugger';
import { DebugPanel } from './components/DebugPanel';
import { useStorage } from './hooks/useStorage';
import { DailyPlan } from './types';
import { isToday, getDetailedTimePeriod, isWeekend } from './utils';
import { timeSimulator } from './services/timeSimulator';
import { ipTimeService } from './services/ipTimeService';

const App: React.FC = () => {
  const { currentPlan, isLoading, reload } = useStorage();
  const [showingComponent, setShowingComponent] = useState<'evening' | 'morning' | 'welcome' | 'sealed'>('welcome');
  const [sealedPlan, setSealedPlan] = useState<DailyPlan | null>(null);
  const [hasViewedSealedPlan, setHasViewedSealedPlan] = useState(false);
  const [, forceUpdate] = useState({});
  const [isInitializing, setIsInitializing] = useState(true);
  const [showDebugPanel, setShowDebugPanel] = useState(false);

  // 初始化时间服务
  useEffect(() => {
    const initializeTime = async () => {
      await timeSimulator.initialize();
      setIsInitializing(false);
    };
    initializeTime();
  }, []);

  const updateComponentBasedOnTime = () => {
    if (isLoading) return;

    // Don't auto-update when showing sealed view
    if (showingComponent === 'sealed') return;

    const timePeriod = getDetailedTimePeriod();
    const currentTime = timeSimulator.getCurrentTime();

    // 调试信息
    console.log('🔍 时间判断调试:', {
      currentTime: currentTime.toLocaleString('zh-CN'),
      timePeriod,
      currentPlan: currentPlan ? {
        date: currentPlan.date,
        sealed: currentPlan.sealed,
        tasksCount: currentPlan.tasks?.length || 0
      } : null,
      isToday: currentPlan ? isToday(currentPlan.date) : false,
      timeSource: timeSimulator.getTimeSource()
    });

    // Check if we have a plan for today
    if (currentPlan && isToday(currentPlan.date)) {
      console.log('📍 有今天的计划:', currentPlan.date, '已封印:', currentPlan.sealed);

      // Morning to evening (5:00-18:59): Show task execution
      if (currentPlan.sealed && ['dawn', 'morning', 'late-morning', 'noon', 'afternoon', 'evening'].includes(timePeriod)) {
        console.log('✅ 显示执行页面 - 时段:', timePeriod);
        setShowingComponent('morning');
      }
      // Night transition (19:00-19:59): Check if tasks are completed
      else if (timePeriod === 'night-transition') {
        // If there are uncompleted tasks, continue showing execution
        const hasUncompletedTasks = currentPlan.tasks.some(task => !task.completed);
        if (hasUncompletedTasks) {
          console.log('✅ 显示执行页面 - 有未完成任务');
          setShowingComponent('morning');
        } else {
          console.log('📝 显示欢迎页面 - 任务已完成');
          setShowingComponent('welcome');
        }
      }
      // Planning time or later: Show welcome (plan is already done for today)
      else {
        console.log('📝 显示欢迎页面 - 规划时间');
        setShowingComponent('welcome');
      }
    } else if (currentPlan && currentPlan.sealed && !hasViewedSealedPlan) {
      // We have a sealed plan for another day (likely tomorrow)
      // Show the sealed plan view so user can see what they planned
      setSealedPlan(currentPlan);
      setShowingComponent('sealed');
    } else if (currentPlan && currentPlan.sealed) {
      // Already viewed the sealed plan, show welcome
      setShowingComponent('welcome');
    } else {
      // No plan at all, check time period
      // Planning time (20:00-23:29): Show evening seal interface
      if (timePeriod === 'planning-time') {
        setShowingComponent('evening');
      } else {
        setShowingComponent('welcome');
      }
    }
  };

  useEffect(() => {
    updateComponentBasedOnTime();
  }, [currentPlan, isLoading]);

  // Reset viewed flag when plan changes
  useEffect(() => {
    if (currentPlan?.id) {
      // When a new plan is loaded or plan ID changes, reset the viewed flag
      setHasViewedSealedPlan(false);
    }
  }, [currentPlan?.id]);

  // 监听时间变化
  useEffect(() => {
    const handleTimeChange = () => {
      updateComponentBasedOnTime();
      forceUpdate({});
    };

    timeSimulator.addListener(handleTimeChange);
    return () => {
      timeSimulator.removeListener(handleTimeChange);
    };
  }, [currentPlan, isLoading]);

  const handlePlanComplete = async (plan: DailyPlan) => {
    console.log('Plan completed, showing sealed view...');
    // 重新加载数据以确保显示最新的计划
    await reload();
    // 显示封印成功的计划详情
    setSealedPlan(plan);
    setShowingComponent('sealed');
  };

  const handleSealedContinue = () => {
    // 用户明确点击继续后，不再显示封印页面
    // 标记已查看过封印计划
    setHasViewedSealedPlan(true);
    setSealedPlan(null);
    setShowingComponent('welcome');
  };

  if (isLoading || isInitializing) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-900 to-purple-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4" />
          <p className="text-white text-lg">
            {isInitializing ? '正在初始化时间服务...' : '正在加载...'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      {showDebugPanel && <DebugPanel onClose={() => setShowDebugPanel(false)} />}

      <TimeController onTimeChange={() => {
        updateComponentBasedOnTime();
        forceUpdate({});
      }} />
      <DataDebugger />

      {/* 调试面板按钮 */}
      <button
        onClick={() => setShowDebugPanel(true)}
        className="fixed bottom-4 left-4 p-3 bg-purple-600 text-white rounded-full shadow-lg hover:bg-purple-700 z-50"
        title="调试面板"
      >
        🛠️
      </button>

      {(() => {
        switch (showingComponent) {
          case 'evening':
            return <EveningSeal onComplete={handlePlanComplete} />;
            
          case 'morning':
            return currentPlan ? <MorningWake plan={currentPlan} /> : <WelcomeScreen sealedPlan={currentPlan} />;
            
          case 'sealed':
            return sealedPlan ? <SealedPlanView plan={sealedPlan} onContinue={handleSealedContinue} /> : <WelcomeScreen sealedPlan={currentPlan} />;
            
          default:
            return <WelcomeScreen sealedPlan={currentPlan} />;
        }
      })()}
    </>
  );
};

interface WelcomeScreenProps {
  sealedPlan?: DailyPlan | null;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ sealedPlan }) => {
  const timePeriod = getDetailedTimePeriod();
  const isWeekendDay = isWeekend();
  const { syncStatus } = useStorage();
  const [showSettings, setShowSettings] = useState(false);
  const [currentTime, setCurrentTime] = useState(timeSimulator.formatCurrentTime());
  const [timeSource, setTimeSource] = useState(timeSimulator.getTimeSource());
  const [timeOffsetInfo, setTimeOffsetInfo] = useState(ipTimeService.getTimeOffsetInfo());
  
  useEffect(() => {
    const updateTime = () => {
      setCurrentTime(timeSimulator.formatCurrentTime());
      setTimeSource(timeSimulator.getTimeSource());
      setTimeOffsetInfo(ipTimeService.getTimeOffsetInfo());
    };

    const interval = setInterval(updateTime, 1000);
    timeSimulator.addListener(updateTime);
    ipTimeService.addListener(updateTime);

    return () => {
      clearInterval(interval);
      timeSimulator.removeListener(updateTime);
      ipTimeService.removeListener(updateTime);
    };
  }, []);
  
  const getWelcomeMessage = () => {
    // 如果有封印的计划
    if (sealedPlan && sealedPlan.sealed) {
      const planDate = new Date(sealedPlan.date);
      const taskCount = sealedPlan.tasks.length;
      const dateStr = `${planDate.toLocaleDateString('zh-CN', { month: 'long', day: 'numeric' })}`;
      
      // 根据时间段返回不同的消息
      const messages: Record<string, any> = {
        'dawn': {
          title: '黎明破晓 🌅',
          subtitle: `${isWeekendDay ? '周末的黎明，享受宁静' : '早起者，今天也要加油'}`,
          action: `${dateStr} 的 ${taskCount} 项任务已封印`
        },
        'morning': {
          title: '早安 ☀️',
          subtitle: `${isWeekendDay ? '周末早安，放松心情' : '新的工作日开始了'}`,
          action: `${dateStr} 的 ${taskCount} 项任务已准备就绪`
        },
        'late-morning': {
          title: '上午好 🌤️',
          subtitle: `${isWeekendDay ? '周末上午，自由时光' : '工作黄金时间'}`,
          action: `${dateStr} 的计划已封印`
        },
        'noon': {
          title: '午安 🌞',
          subtitle: `${isWeekendDay ? '悠闲的午后时光' : '补充能量，下午继续'}`,
          action: `${dateStr} 的 ${taskCount} 项任务等待执行`
        },
        'afternoon': {
          title: '下午好 🌆',
          subtitle: `${isWeekendDay ? '周末下午，自在随心' : '保持专注，继续前进'}`,
          action: `${dateStr} 的计划已就绪`
        },
        'evening': {
          title: '傍晚好 🌇',
          subtitle: `${isWeekendDay ? '黄昏时分，格外惬意' : '即将完成今天的工作'}`,
          action: `${dateStr} 的 ${taskCount} 项任务已封印`
        },
        'night-transition': {
          title: '晚上好 🌙',
          subtitle: `${isWeekendDay ? '周末晚上，轻松一刻' : '今天辛苦了'}`,
          action: `${dateStr} 的计划已准备完毕`
        },
        'planning-time': {
          title: '计划已封印 ✨',
          subtitle: `明天的 ${taskCount} 项任务已准备就绪`,
          action: `${dateStr} 早上见`
        },
        'late-night': {
          title: '夜深了 🌌',
          subtitle: '计划已封印，该休息了',
          action: `${dateStr} 的 ${taskCount} 项任务明天执行`
        },
        'midnight': {
          title: '凌晨了 🌃',
          subtitle: `${isWeekendDay ? '享受夜晚，也要注意休息' : '夜猫子，注意身体'}`,
          action: `${dateStr} 的计划已就绪`
        }
      };
      
      return { ...messages[timePeriod], hasPlan: true };
    }
    
    // 没有封印的计划
    const messages: Record<string, any> = {
      'dawn': {
        title: '黎明破晓 🌅',
        subtitle: `${isWeekendDay ? '周末的清晨，格外宁静' : '新的征程即将开始'}`,
        action: '今晚记得制定明日计划'
      },
      'morning': {
        title: '早安 ☀️',
        subtitle: `${isWeekendDay ? '美好的周末早晨' : '开启高效的一天'}`,
        action: '等待今晚制定计划'
      },
      'late-morning': {
        title: '上午好 🌤️',
        subtitle: `${isWeekendDay ? '享受悠闲的上午' : '专注时刻'}`,
        action: '晚上20点后可以开始规划'
      },
      'noon': {
        title: '午安 🌞',
        subtitle: `${isWeekendDay ? '周末午安，慢慢享受' : '享受午休时光'}`,
        action: '今晚别忘了规划明天'
      },
      'afternoon': {
        title: '下午好 🌆',
        subtitle: `${isWeekendDay ? '享受属于自己的时间' : '继续推进今天的目标'}`,
        action: '晚上记得制定计划'
      },
      'evening': {
        title: '傍晚好 🌇',
        subtitle: `${isWeekendDay ? '准备晚餐时间' : '收尾时间'}`,
        action: '晚上8点后开始规划'
      },
      'night-transition': {
        title: '晚上好 🌙',
        subtitle: '放松一下，准备规划',
        action: '即将进入规划时间'
      },
      'planning-time': {
        title: '规划时间 📝',
        subtitle: '是时候为明天做准备了',
        action: '开始制定明日计划'
      },
      'late-night': {
        title: '夜深了 🌌',
        subtitle: `${isWeekendDay ? '周末夜深，好好休息' : '快去休息吧'}`,
        action: '明天再制定计划'
      },
      'midnight': {
        title: '凌晨了 🌃',
        subtitle: `${isWeekendDay ? '别太晚睡' : '注意身体，早点休息'}`,
        action: '先休息，明天再说'
      }
    };
    
    return { ...messages[timePeriod], hasPlan: false };
  };

  const message = getWelcomeMessage();

  return (
    <>
      {showSettings && <Settings onClose={() => setShowSettings(false)} />}
      
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center p-8">
        {/* 设置按钮 */}
        <button
          onClick={() => setShowSettings(true)}
          className="fixed top-4 right-4 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
          title="设置"
        >
          ⚙️
        </button>
        
        <div className="text-center max-w-lg">
        <h1 className="text-4xl font-bold text-white mb-4">{message.title}</h1>
        <p className="text-xl text-indigo-200 mb-2">{message.subtitle}</p>
        
        {/* 显示当前时间状态 */}
        <div className="mb-6">
          <p className="text-sm text-white/70">
            {timeSource === 'simulated' && '🎭 模拟时间: '}
            {timeSource === 'ip' && '🌍 IP时间: '}
            {timeSource === 'system' && '🕰️ 系统时间: '}
            {currentTime}
          </p>

          {/* IP时间详细信息 */}
          {timeSource === 'ip' && timeOffsetInfo.location && (
            <p className="text-xs text-white/50 mt-1">
              📍 {timeOffsetInfo.location} ({timeOffsetInfo.timezone})
              {timeOffsetInfo.offsetHours !== 0 && (
                <span className="ml-2">
                  {timeOffsetInfo.offsetHours > 0 ? '+' : ''}{timeOffsetInfo.offsetHours.toFixed(1)}h
                </span>
              )}
            </p>
          )}

          {/* 时间偏差提示 */}
          {timeOffsetInfo.isUsingIPTime && Math.abs(timeOffsetInfo.offsetHours) >= 1 && (
            <div className="mt-2 px-3 py-1 bg-yellow-500/20 rounded-lg inline-block">
              <p className="text-xs text-yellow-300">
                ⚠️ 检测到系统时间与实际时区相差 {Math.abs(timeOffsetInfo.offsetHours).toFixed(1)} 小时
              </p>
              <p className="text-xs text-yellow-200/80">
                已自动切换到IP地址对应的时区时间
              </p>
            </div>
          )}
        </div>
        
        {/* 同步状态指示器 */}
        <div className="mb-4">
          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
            syncStatus === 'synced' ? 'bg-green-500/20 text-green-300' :
            syncStatus === 'syncing' ? 'bg-yellow-500/20 text-yellow-300' :
            syncStatus === 'error' ? 'bg-red-500/20 text-red-300' :
            'bg-gray-500/20 text-gray-300'
          }`}>
            {syncStatus === 'synced' && '☁️ 已同步'}
            {syncStatus === 'syncing' && '🔄 同步中...'}
            {syncStatus === 'error' && '❌ 同步失败'}
            {syncStatus === 'idle' && '⏸️ 等待同步'}
          </span>
        </div>
        
        <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6">
          <p className="text-white/80 mb-4">{message.action}</p>
          
          {/* 显示封印的计划详情 */}
          {sealedPlan && sealedPlan.sealed && (
            <div className="mt-4 space-y-3">
              <div className="border-t border-white/20 pt-4">
                <h3 className="text-sm font-medium text-blue-200 mb-2">📋 已封印的任务</h3>
                <div className="space-y-2">
                  {sealedPlan.tasks.slice(0, 3).map((task, index) => (
                    <div key={task.id} className="flex items-center gap-2 text-left">
                      <span className="text-white/40 text-xs">{index + 1}.</span>
                      <span className="text-white/90 text-sm flex-1">{task.text}</span>
                      {task.priority === 'high' && <span className="text-red-400 text-xs">⚡</span>}
                      {task.priority === 'medium' && <span className="text-yellow-400 text-xs">●</span>}
                      {task.priority === 'low' && <span className="text-green-400 text-xs">○</span>}
                    </div>
                  ))}
                  {sealedPlan.tasks.length > 3 && (
                    <p className="text-white/60 text-xs">...还有 {sealedPlan.tasks.length - 3} 项任务</p>
                  )}
                </div>
              </div>
              
              {sealedPlan.morningIntention && (
                <div className="border-t border-white/20 pt-3">
                  <p className="text-xs text-blue-200 mb-1">💭 明日意图</p>
                  <p className="text-white/80 text-sm italic">{sealedPlan.morningIntention}</p>
                </div>
              )}
              
              <div className="text-xs text-white/50 pt-2">
                封印时间：{new Date(sealedPlan.createdAt).toLocaleTimeString('zh-CN')}
              </div>
            </div>
          )}
          
          {/* 没有计划时的提示 */}
          {timePeriod === 'planning-time' && !sealedPlan?.sealed && (
            <p className="text-sm text-white/60 mt-4">
              每天晚上，通过制定明日计划来封印今夜的思考，<br />
              第二天早上，解封计划并开始执行。
            </p>
          )}
        </div>
      </div>
    </div>
    </>
  );
};

export default App;