(function () {
  window.DIARY_API_BASE = 'https://riyousuode-preview-api.onrender.com';
  window.warmDiaryBackend = function () {
    const key = 'diary-last-warmup';
    try {
      if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
      sessionStorage.setItem(key, String(Date.now()));
    } catch {}
    if (window.DIARY_API_BASE) fetch(window.DIARY_API_BASE + '/health').catch(() => {});
  };
  if (!location.pathname.endsWith('metrics-dashboard.html')) window.warmDiaryBackend();
  window.diaryFetch = function (path, options) {
    return fetch((window.DIARY_API_BASE || '') + path, options);
  };
})();
