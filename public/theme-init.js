// Runs before first paint to avoid a light flash. External file because the CSP forbids inline scripts.
(function () {
  var saved = null;
  try { saved = localStorage.getItem('digital-saathi.theme'); } catch (e) { /* storage unavailable */ }
  var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', dark);
})();
