/* GENERATED from the TypeScript source of the same name in this directory. Do not edit by hand. Regenerate with (from packages/vue): pnpm run gen:res-scripts */
;
(function () {
  function storagePrefix() {
    try {
      if (typeof localStorage !== "undefined") {
        if (localStorage.getItem("shittim-locale") !== null)
          return "shittim-";
        if (localStorage.getItem("arona-locale") !== null)
          return "arona-";
      }
    }
    catch { }
    return "celestia-";
  }
  var THEMES = {
    default: {
      dark: { primary: [136, 192, 208], bg: [21, 24, 29], surface: [34, 40, 54] },
      light: { primary: [214, 51, 132], bg: [246, 247, 249], surface: [255, 255, 255] }
    }
  };
  var FALLBACK_THEME = THEMES.default;
  if (window.__celestiaThemes) {
    for (var _k in window.__celestiaThemes)
      THEMES[_k] = window.__celestiaThemes[_k];
  }
  if (window.__celestiaDefaultTheme && THEMES[window.__celestiaDefaultTheme]) {
    FALLBACK_THEME = THEMES[window.__celestiaDefaultTheme];
  }
  var GEO_KEY = storagePrefix() + "geolocation";
  var DEG = Math.PI / 180;
  var RAD = 180 / Math.PI;
  function toJulianDate(date) {
    return date.getTime() / 86400000 + 2440587.5;
  }
  function greenwichSiderealTime(jd) {
    var T = (jd - 2451545.0) / 36525;
    var theta = (280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - T * T * T / 38710000) % 360;
    if (theta < 0)
      theta += 360;
    return theta;
  }
  function sunEquatorialCoordinates(jd) {
    var T = (jd - 2451545.0) / 36525;
    var L0 = (280.46646 + 36000.76983 * T) % 360;
    var M = ((357.52911 + 35999.05029 * T) % 360) * DEG;
    var C = (1.9146 - 0.004817 * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M);
    var sunLon = (L0 + C) % 360;
    if (sunLon < 0)
      sunLon += 360;
    var omega = (125.04 - 1934.136 * T) * DEG;
    var lambda = sunLon * DEG - 0.00569 * DEG - 0.00478 * DEG * Math.sin(omega);
    var epsilon = (23.439291 - 0.013004 * T) * DEG;
    var decl = Math.asin(Math.sin(epsilon) * Math.sin(lambda));
    var ra = Math.atan2(Math.cos(epsilon) * Math.sin(lambda), Math.cos(lambda));
    return { decl: decl, ra: ra };
  }
  function solarAltitude(latDeg, lngDeg, date) {
    var jd = toJulianDate(date);
    var eq = sunEquatorialCoordinates(jd);
    var haDeg = greenwichSiderealTime(jd) + lngDeg - eq.ra * RAD;
    haDeg = (((haDeg + 180) % 360) + 360) % 360 - 180;
    var ha = haDeg * DEG;
    var lat = latDeg * DEG;
    var alt = Math.asin(Math.sin(lat) * Math.sin(eq.decl) + Math.cos(lat) * Math.cos(eq.decl) * Math.cos(ha));
    return alt * RAD;
  }
  function isDaytimeBySolar(lat, lng) {
    return solarAltitude(lat, lng, new Date()) > 6;
  }
  function isDaytimeFallback() {
    var now = new Date();
    var offsetMin = -now.getTimezoneOffset();
    if (isFinite(offsetMin) && Math.abs(offsetMin) <= 840) {
      var lng = offsetMin / 4;
      return isDaytimeBySolar(31.23, lng);
    }
    var h = now.getHours();
    return h >= 7 && h < 18;
  }
  function resolveMode(mode) {
    if (mode === "light" || mode === "dark")
      return mode;
    var geo;
    try {
      geo = JSON.parse(localStorage.getItem(GEO_KEY) || "null");
    }
    catch {
      geo = null;
    }
    if (geo && typeof geo.lat === "number" && typeof geo.lng === "number" && isFinite(geo.lat) && isFinite(geo.lng)) {
      return isDaytimeBySolar(geo.lat, geo.lng) ? "light" : "dark";
    }
    return isDaytimeFallback() ? "light" : "dark";
  }
  var tid = localStorage.getItem(storagePrefix() + "theme") ||
    localStorage.getItem("hikari-theme") ||
    window.__celestiaDefaultTheme ||
    "default";
  var mode = resolveMode(localStorage.getItem(storagePrefix() + "theme-mode") ||
    localStorage.getItem("hikari-theme-mode") ||
    "system");
  var theme = THEMES[tid] || FALLBACK_THEME;
  var scheme = theme[mode] || theme.dark;
  var primary = scheme.primary;
  var bg = scheme.bg;
  var surface = scheme.surface;
  var isDark = mode === "dark";
  function relLum(c) {
    const f = (v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  }
  const surfaceIsLight = relLum(surface) > 0.169;
  function rgb(arr) { return "rgb(" + arr[0] + "," + arr[1] + "," + arr[2] + ")"; }
  document.documentElement.style.setProperty("--loader-r", primary[0]);
  document.documentElement.style.setProperty("--loader-g", primary[1]);
  document.documentElement.style.setProperty("--loader-b", primary[2]);
  document.documentElement.style.setProperty("--loader-bg", rgb(bg));
  document.documentElement.style.setProperty("--loader-fg", surfaceIsLight ? "#1a1a1a" : "#e0e0e0");
  document.documentElement.style.setProperty("--loader-fg-muted", surfaceIsLight ? "#666" : "#999");
  document.documentElement.style.setProperty("--loader-card-bg", rgb(surface));
  document.documentElement.style.setProperty("--loader-card-border", surfaceIsLight ? "#ddd" : "#333");
  document.documentElement.style.setProperty("--loader-overlay-bg", "rgba(" + bg[0] + "," + bg[1] + "," + bg[2] + ",0.93)");
  document.documentElement.style.setProperty("--hk-chrome-band-h", "var(--s-header-height, 3rem)");
})();
