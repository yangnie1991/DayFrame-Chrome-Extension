// Background script for Chrome startup handling and floating button management
let dayFrameWindowId = null;
let floatingButtonVisible = false;

chrome.runtime.onStartup.addListener(() => {
  // 当Chrome启动时打开DayFrame应用窗口
  openDayFrameWindow();
});

chrome.runtime.onInstalled.addListener((details) => {
  // 当扩展首次安装时也可以选择性地打开
  if (details.reason === 'install') {
    console.log('DayFrame extension installed');
  }
});

function openDayFrameWindow() {
  chrome.windows.create({
    url: chrome.runtime.getURL('app.html'),
    type: 'popup',
    width: 1200,
    height: 800,
    focused: true
  }).then(window => {
    dayFrameWindowId = window.id;
    hideFloatingButton();
    
    // 监听窗口关闭事件
    chrome.windows.onRemoved.addListener((windowId) => {
      if (windowId === dayFrameWindowId) {
        dayFrameWindowId = null;
        showFloatingButton();
      }
    });
  }).catch(error => {
    console.error('Failed to open DayFrame window:', error);
  });
}

// 显示悬浮按钮
function showFloatingButton() {
  floatingButtonVisible = true;
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
        chrome.tabs.sendMessage(tab.id, { action: 'showFloatingButton' }).catch(() => {
          // 忽略无法发送消息的标签页（如Chrome内置页面）
        });
      }
    });
  });
}

// 隐藏悬浮按钮
function hideFloatingButton() {
  floatingButtonVisible = false;
  chrome.tabs.query({}, (tabs) => {
    tabs.forEach(tab => {
      if (tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
        chrome.tabs.sendMessage(tab.id, { action: 'hideFloatingButton' }).catch(() => {
          // 忽略错误
        });
      }
    });
  });
}

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'openDayFrame':
      if (!dayFrameWindowId) {
        openDayFrameWindow();
      } else {
        // 如果窗口已存在，聚焦到该窗口
        chrome.windows.update(dayFrameWindowId, { focused: true }).catch(() => {
          // 如果窗口不存在，重新创建
          dayFrameWindowId = null;
          openDayFrameWindow();
        });
      }
      break;
      
    case 'checkFloatingButtonState':
      // 检查是否应该显示悬浮按钮
      if (floatingButtonVisible && !dayFrameWindowId) {
        chrome.tabs.sendMessage(sender.tab.id, { action: 'showFloatingButton' });
      }
      break;
  }
});

// 监听标签页更新，为新页面注入悬浮按钮
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && floatingButtonVisible && 
      tab.url && !tab.url.startsWith('chrome://') && !tab.url.startsWith('chrome-extension://')) {
    chrome.tabs.sendMessage(tabId, { action: 'showFloatingButton' }).catch(() => {
      // 忽略错误
    });
  }
});

// 监听扩展图标点击（作为备用方式）
chrome.action.onClicked.addListener(() => {
  openDayFrameWindow();
});