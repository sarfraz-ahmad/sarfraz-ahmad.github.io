// Small progressive enhancements: theme toggle, mobile menu, footer year.
// The site is fully readable without JavaScript.
(function () {
  var root = document.documentElement;
  root.classList.remove("no-js");

  var themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) {
    themeBtn.hidden = false;
    var current = function () {
      return root.dataset.theme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    };
    var label = function () {
      themeBtn.setAttribute("aria-label", current() === "dark" ? "Switch to light theme" : "Switch to dark theme");
    };
    label();
    themeBtn.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.dataset.theme = next;
      try { localStorage.setItem("portfolio-theme", next); } catch (e) { /* storage unavailable */ }
      label();
    });
  }

  var navBtn = document.getElementById("nav-toggle");
  var nav = document.getElementById("site-nav");
  if (navBtn && nav) {
    navBtn.hidden = false;
    var close = function () { nav.classList.remove("open"); navBtn.setAttribute("aria-expanded", "false"); };
    navBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      navBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { close(); navBtn.focus(); }
    });
  }

  var year = document.getElementById("year");
  if (year) year.textContent = String(new Date().getFullYear());
})();
