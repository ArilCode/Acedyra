/* Dijalankan di <head> sebelum halaman digambar, supaya gaya dan mode tersimpan langsung terpasang tanpa kedipan. */
/* ==================================================================
   TAMPILAN AWAL SEBELUM HALAMAN DIGAMBAR
   ================================================================== */
var SETTINGS_KEY = "acedyra.settings";

/* mode: "light" | "dark" | "system" | "time". Hasilnya selalu "light" atau "dark". */
function resolveMode(mode) {
  if (mode === "light" || mode === "dark") return mode;
  if (mode === "time") {
    var h = new Date().getHours();
    return h >= 6 && h < 18 ? "light" : "dark";
  }
  return window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

(function () {
  var s = {};
  try {
    s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") || {};
  } catch (e) {}
  var root = document.documentElement;
  root.dataset.style = s.style || "glass";
  root.dataset.mode = resolveMode(s.mode || "system");
  root.dataset.nav = s.navStyle || "bar";
  root.style.setProperty(
    "--panel-blur",
    (s.panelBlur == null ? 22 : s.panelBlur) + "px",
  );
  root.style.setProperty("--bg-blur", (s.bgBlur || 0) + "px");
})();
