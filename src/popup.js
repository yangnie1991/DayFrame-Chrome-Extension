function openNewWindow() {
  chrome.windows.create({ 
    url: chrome.runtime.getURL('app.html'),
    type: 'popup',
    width: 1200,
    height: 800,
    focused: true
  });
  window.close();
}

// 添加事件监听器而不是使用内联事件
document.addEventListener('DOMContentLoaded', function() {
  const button = document.querySelector('.button');
  if (button) {
    button.addEventListener('click', openNewWindow);
  }
});