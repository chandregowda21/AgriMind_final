/* =====================================================================
   AgriMind — shared helpers (pure JavaScript ES6, no frameworks)
   JWT auth via Fetch API + localStorage. Separate ADMIN/FARMER sessions.
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- storage (never throws) ---------- */
  function sSet(k, v) {
    try { window.localStorage.setItem(k, v); } catch (e) {}
    try { window.sessionStorage.setItem(k, v); } catch (e) {}
  }
  function sGet(k) {
    try { var v = window.localStorage.getItem(k); if (v) return v; } catch (e) {}
    try { var v2 = window.sessionStorage.getItem(k); if (v2) return v2; } catch (e) {}
    return null;
  }
  function sDel(k) {
    try { window.localStorage.removeItem(k); } catch (e) {}
    try { window.sessionStorage.removeItem(k); } catch (e) {}
  }

  /* ---------- separate sessions per portal ---------- */
  function activeScope() {
    return window.location.pathname.indexOf("admin") !== -1 ? "admin" : "farmer";
  }
  function scopeForRole(role) { return role === "ADMIN" ? "admin" : "farmer"; }
  function homeForRole(role) { return role === "ADMIN" ? "admin.html" : "dashboard.html"; }
  function tokenKey(s) { return "agrimind_" + s + "_token"; }
  function userKey(s) { return "agrimind_" + s + "_user"; }

  function setAuth(scope, token, user) {
    sSet(tokenKey(scope), token);
    sSet(userKey(scope), JSON.stringify(user));
  }
  function getToken(scope) { return sGet(tokenKey(scope || activeScope())); }
  function getStoredUser(scope) {
    var raw = sGet(userKey(scope || activeScope()));
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function clearAuth(scope) {
    var s = scope || activeScope();
    sDel(tokenKey(s)); sDel(userKey(s));
  }

  /* ---------- Fetch API wrapper ---------- */
  function api(path, options) {
    options = options || {};
    var token = getToken();
    var headers = Object.assign(
      { "Content-Type": "application/json" },
      token ? { Authorization: "Bearer " + token } : {},
      options.headers || {}
    );
    return fetch(API_BASE + path, Object.assign({}, options, { headers: headers }))
      .then(function (res) {
        if (res.status === 401) {
          // Verify the token is truly dead before kicking the session
          return fetch(API_BASE + "/api/me", { headers: { Authorization: "Bearer " + (getToken() || "") } })
            .then(function (chk) {
              if (chk.status === 401) {
                clearAuth();
                window.location.href = "login.html";
              }
              return res;
            })
            .catch(function () { return res; });
        }
        return res;
      });
  }

  function logout() {
    clearAuth(activeScope());
    try { fetch(API_BASE + "/api/auth/logout", { method: "POST" }); } catch (e) {}
    window.location.href = "login.html";
  }

  /* ---------- toasts ---------- */
  function toast(msg, type) {
    var wrap = document.getElementById("toast-wrap");
    if (!wrap) { wrap = document.createElement("div"); wrap.id = "toast-wrap"; document.body.appendChild(wrap); }
    var el = document.createElement("div");
    el.className = "toast " + (type === "error" ? "error" : "success");
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0"; el.style.transition = "opacity .3s";
      setTimeout(function () { el.remove(); }, 350);
    }, 3200);
  }

  /* ---------- misc ---------- */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function fmtDate(d) {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString(); } catch (e) { return "—"; }
  }

  /* ---------- portal guard (multi-page) ---------- */
  function initPortal(requiredRole, onReady) {
    var scope = activeScope();
    var token = getToken(scope);
    if (!token) { window.location.href = "login.html"; return; }

    var cached = getStoredUser(scope);
    if (cached && cached.role === requiredRole) onReady(cached, true);

    fetch(API_BASE + "/api/me", { headers: { Authorization: "Bearer " + token } })
      .then(function (res) {
        if (res.status === 401) { clearAuth(scope); window.location.href = "login.html"; return null; }
        return res.json();
      })
      .then(function (data) {
        if (!data) return;
        if (data.user.role !== requiredRole) {
          window.location.href = homeForRole(data.user.role);
          return;
        }
        setAuth(scope, token, data.user);
        onReady(data.user, false);
      })
      .catch(function () { /* offline: keep cached view */ });
  }

  window.Agri = {
    api: api, toast: toast, esc: esc, fmtDate: fmtDate, logout: logout,
    setAuth: setAuth, getToken: getToken, getStoredUser: getStoredUser,
    clearAuth: clearAuth, scopeForRole: scopeForRole, homeForRole: homeForRole,
    initPortal: initPortal
  };
})();
