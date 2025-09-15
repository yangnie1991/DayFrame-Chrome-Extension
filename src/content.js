// Content script for floating button
(function() {
  'use strict';
  
  let floatingButton = null;
  let isDragging = false;
  let dragOffset = { x: 0, y: 0 };
  
  // 创建悬浮按钮
  function createFloatingButton() {
    if (floatingButton) return;
    
    floatingButton = document.createElement('div');
    floatingButton.id = 'dayframe-floating-button';
    floatingButton.innerHTML = `
      <div class="dayframe-btn-icon">🌅</div>
      <div class="dayframe-btn-tooltip">打开 DayFrame</div>
    `;
    
    // 添加样式
    const style = document.createElement('style');
    style.textContent = `
      #dayframe-floating-button {
        position: fixed;
        bottom: 20px;
        right: 20px;
        width: 56px;
        height: 56px;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 50%;
        cursor: pointer;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.3s ease;
        user-select: none;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      }
      
      #dayframe-floating-button:hover {
        transform: scale(1.1);
        box-shadow: 0 6px 20px rgba(0, 0, 0, 0.2);
      }
      
      #dayframe-floating-button:active {
        transform: scale(0.95);
      }
      
      .dayframe-btn-icon {
        font-size: 24px;
        line-height: 1;
      }
      
      .dayframe-btn-tooltip {
        position: absolute;
        right: 100%;
        top: 50%;
        transform: translateY(-50%);
        background: rgba(0, 0, 0, 0.8);
        color: white;
        padding: 6px 12px;
        border-radius: 6px;
        font-size: 12px;
        white-space: nowrap;
        margin-right: 10px;
        opacity: 0;
        visibility: hidden;
        transition: all 0.3s ease;
        pointer-events: none;
      }
      
      .dayframe-btn-tooltip::after {
        content: '';
        position: absolute;
        left: 100%;
        top: 50%;
        transform: translateY(-50%);
        border: 5px solid transparent;
        border-left-color: rgba(0, 0, 0, 0.8);
      }
      
      #dayframe-floating-button:hover .dayframe-btn-tooltip {
        opacity: 1;
        visibility: visible;
      }
      
      #dayframe-floating-button.dragging {
        transition: none;
      }
    `;
    
    document.head.appendChild(style);
    document.body.appendChild(floatingButton);
    
    // 添加事件监听
    setupButtonEvents();
  }
  
  // 设置按钮事件
  function setupButtonEvents() {
    if (!floatingButton) return;
    
    // 点击打开DayFrame
    floatingButton.addEventListener('click', (e) => {
      if (!isDragging) {
        chrome.runtime.sendMessage({ action: 'openDayFrame' });
      }
    });
    
    // 拖拽功能
    floatingButton.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);
    
    // 触摸设备支持
    floatingButton.addEventListener('touchstart', startDrag, { passive: false });
    document.addEventListener('touchmove', drag, { passive: false });
    document.addEventListener('touchend', endDrag);
  }
  
  function startDrag(e) {
    e.preventDefault();
    isDragging = true;
    floatingButton.classList.add('dragging');
    
    const event = e.type === 'touchstart' ? e.touches[0] : e;
    const rect = floatingButton.getBoundingClientRect();
    
    dragOffset.x = event.clientX - rect.left;
    dragOffset.y = event.clientY - rect.top;
  }
  
  function drag(e) {
    if (!isDragging) return;
    
    e.preventDefault();
    const event = e.type === 'touchmove' ? e.touches[0] : e;
    
    let newX = event.clientX - dragOffset.x;
    let newY = event.clientY - dragOffset.y;
    
    // 限制在视窗范围内
    const maxX = window.innerWidth - floatingButton.offsetWidth;
    const maxY = window.innerHeight - floatingButton.offsetHeight;
    
    newX = Math.max(0, Math.min(newX, maxX));
    newY = Math.max(0, Math.min(newY, maxY));
    
    floatingButton.style.right = 'auto';
    floatingButton.style.bottom = 'auto';
    floatingButton.style.left = newX + 'px';
    floatingButton.style.top = newY + 'px';
  }
  
  function endDrag() {
    isDragging = false;
    floatingButton?.classList.remove('dragging');
    
    // 延迟重置拖拽状态，避免点击事件误触发
    setTimeout(() => {
      isDragging = false;
    }, 100);
  }
  
  // 移除悬浮按钮
  function removeFloatingButton() {
    if (floatingButton) {
      floatingButton.remove();
      floatingButton = null;
    }
  }
  
  // 监听来自background script的消息
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'showFloatingButton':
        createFloatingButton();
        break;
      case 'hideFloatingButton':
        removeFloatingButton();
        break;
    }
  });
  
  // 页面可见性变化时的处理
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && floatingButton) {
      // 页面变为可见时，确保按钮在正确位置
      floatingButton.style.display = 'flex';
    }
  });
  
  // 避免在特殊页面显示按钮
  function shouldShowButton() {
    const url = window.location.href;
    
    // 不在Chrome内置页面显示
    if (url.startsWith('chrome://') || 
        url.startsWith('chrome-extension://') || 
        url.startsWith('edge://') ||
        url.startsWith('about:')) {
      return false;
    }
    
    return true;
  }
  
  // 初始化检查
  if (shouldShowButton()) {
    // 检查是否需要显示悬浮按钮
    chrome.runtime.sendMessage({ action: 'checkFloatingButtonState' });
  }
})();