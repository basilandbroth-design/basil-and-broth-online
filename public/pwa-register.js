/* Registers the Basil and Broth PWA service worker without altering existing app logic. */
(function () {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(function () {
      // Service worker registration failure must never break the web app.
    });
  });
})();
