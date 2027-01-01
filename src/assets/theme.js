(function () {
  var button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  button.addEventListener('click', function () {
    var root = document.documentElement;
    var current = root.getAttribute('data-theme');
    var prefersDark =
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    var dark = current ? current === 'dark' : prefersDark;
    var next = dark ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try {
      localStorage.setItem('eikobar-theme', next);
    } catch (e) {
      /* localStorage unavailable; the choice lasts for this page only */
    }
  });
})();
