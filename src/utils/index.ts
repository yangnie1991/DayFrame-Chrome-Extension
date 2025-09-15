import { timeSimulator } from '../services/timeSimulator';

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const formatDate = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export const isToday = (dateString: string): boolean => {
  return dateString === formatDate(timeSimulator.getCurrentTime());
};

export type TimePeriod = 
  | 'dawn'           // 5:00-6:59 黎明
  | 'morning'        // 7:00-8:59 早晨
  | 'late-morning'   // 9:00-11:59 上午
  | 'noon'           // 12:00-13:59 午间
  | 'afternoon'      // 14:00-16:59 下午
  | 'evening'        // 17:00-18:59 傍晚
  | 'night-transition' // 19:00-19:59 晚间过渡
  | 'planning-time'  // 20:00-23:29 规划时间
  | 'late-night'     // 23:30-23:59 深夜
  | 'midnight';      // 0:00-4:59 凌晨

export const getDetailedTimePeriod = (): TimePeriod => {
  const hour = timeSimulator.getCurrentTime().getHours();
  const minute = timeSimulator.getCurrentTime().getMinutes();
  
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 9) return 'morning';
  if (hour >= 9 && hour < 12) return 'late-morning';
  if (hour >= 12 && hour < 14) return 'noon';
  if (hour >= 14 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 19) return 'evening';
  if (hour === 19) return 'night-transition';
  if (hour >= 20 && hour < 23) return 'planning-time';
  if (hour === 23 && minute >= 30) return 'late-night';
  if (hour === 23 && minute < 30) return 'planning-time';
  return 'midnight'; // 0:00-4:59
};

export const isWeekend = (): boolean => {
  const day = timeSimulator.getCurrentTime().getDay();
  return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
};

export const getTimeOfDay = (): 'morning' | 'afternoon' | 'evening' => {
  const hour = timeSimulator.getCurrentTime().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'afternoon';
  return 'evening';
};

export const getGreeting = (): string => {
  const hour = timeSimulator.getCurrentTime().getHours();

  // 更细致的时间段问候
  if (hour >= 5 && hour < 7) {
    const greetings = ['黎明破晓', '早起的鸟儿', '晨曦初现'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 7 && hour < 9) {
    const greetings = ['早安', '美好的早晨', '新的一天开始了'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 9 && hour < 12) {
    const greetings = ['上午好', '充满活力的上午', '继续努力'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 12 && hour < 14) {
    const greetings = ['午安', '午餐时间', '中午好'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 14 && hour < 17) {
    const greetings = ['下午好', '午后时光', '保持专注'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 17 && hour < 19) {
    const greetings = ['傍晚好', '夕阳西下', '即将收工'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 19 && hour < 22) {
    const greetings = ['晚上好', '夜幕降临', '放松时刻'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }
  if (hour >= 22 || hour < 5) {
    const greetings = ['夜深了', '注意休息', '早点睡觉'];
    return greetings[Math.floor(Math.random() * greetings.length)];
  }

  // 默认
  return '你好';
};

export const getPriorityColor = (priority: 'low' | 'medium' | 'high'): string => {
  const colors = {
    low: '#6bcf7f',
    medium: '#ffd93d', 
    high: '#ff6b6b'
  };
  return colors[priority];
};

export const getMotivationalQuote = (): string => {
  const quotes = [
    "每一个不曾起舞的日子，都是对生命的辜负",
    "今天的努力，是明天的礼物",
    "不是因为有希望才坚持，而是因为坚持才有希望",
    "做你想做的人，什么时候都不算晚",
    "星光不问赶路人，时光不负有心人",
    "愿你的每一步，都踏在自己的节拍上",
    "生活不是等待风暴过去，而是学会在雨中起舞"
  ];
  
  return quotes[Math.floor(Math.random() * quotes.length)];
};