(function () {
  window.DIARY_API_BASE = 'https://riyousuode-preview-api.onrender.com';
  window.diaryFetch = function (path, options) {
    return fetch((window.DIARY_API_BASE || '') + path, options);
  };
})();
