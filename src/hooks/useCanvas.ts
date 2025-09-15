import { useCallback } from 'react';
import { DailyPlan, WallpaperConfig } from '../types';

export const useCanvas = () => {
  const generateWallpaper = useCallback(async (
    plan: DailyPlan,
    config: WallpaperConfig = {
      backgroundColor: '#1a1a2e',
      accentColor: '#16213e',
      textColor: '#eee',
      theme: 'minimal'
    }
  ): Promise<string> => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    if (!ctx) throw new Error('Canvas context not available');
    
    // Set canvas size (typical new tab dimensions)
    canvas.width = 1920;
    canvas.height = 1080;
    
    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, config.backgroundColor);
    gradient.addColorStop(1, config.accentColor);
    
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Title
    ctx.fillStyle = config.textColor;
    ctx.font = 'bold 48px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('今日使命 · Daily Mission', canvas.width / 2, 150);
    
    // Date
    const today = new Date().toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    });
    ctx.font = '24px system-ui, -apple-system, sans-serif';
    ctx.fillStyle = config.textColor + '80';
    ctx.fillText(today, canvas.width / 2, 200);
    
    // Tasks
    const completedTasks = plan.tasks.filter(t => t.completed);
    const pendingTasks = plan.tasks.filter(t => !t.completed);
    
    // Progress bar
    const progressWidth = 400;
    const progressHeight = 8;
    const progressX = (canvas.width - progressWidth) / 2;
    const progressY = 250;
    
    // Progress background
    ctx.fillStyle = config.textColor + '20';
    ctx.fillRect(progressX, progressY, progressWidth, progressHeight);
    
    // Progress fill
    const progress = plan.tasks.length > 0 ? completedTasks.length / plan.tasks.length : 0;
    ctx.fillStyle = config.textColor;
    ctx.fillRect(progressX, progressY, progressWidth * progress, progressHeight);
    
    // Progress text
    ctx.font = '18px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = config.textColor;
    ctx.fillText(
      `${completedTasks.length}/${plan.tasks.length} 已完成`,
      canvas.width / 2,
      progressY + 35
    );
    
    // Pending tasks
    let yOffset = 320;
    ctx.font = '20px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'left';
    
    pendingTasks.slice(0, 8).forEach((task, index) => {
      const x = canvas.width / 2 - 300;
      const y = yOffset + (index * 40);
      
      // Priority indicator
      const priorityColors = {
        high: '#ff6b6b',
        medium: '#ffd93d',
        low: '#6bcf7f'
      };
      
      ctx.fillStyle = priorityColors[task.priority];
      ctx.fillRect(x - 20, y - 15, 8, 20);
      
      // Task text
      ctx.fillStyle = config.textColor;
      ctx.fillText(`• ${task.text}`, x, y);
    });
    
    // Motivation quote at bottom
    if (plan.morningIntention) {
      ctx.font = 'italic 18px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = config.textColor + '60';
      ctx.fillText(`"${plan.morningIntention}"`, canvas.width / 2, canvas.height - 80);
    }
    
    return canvas.toDataURL('image/png');
  }, []);

  const downloadWallpaper = useCallback((dataUrl: string, filename: string = 'dayframe-wallpaper.png') => {
    const link = document.createElement('a');
    link.download = filename;
    link.href = dataUrl;
    link.click();
  }, []);

  return {
    generateWallpaper,
    downloadWallpaper
  };
};