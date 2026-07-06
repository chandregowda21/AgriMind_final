/* =====================================================================
   AgriMind — shared frontend helpers (pure JavaScript, no frameworks)
   - JWT auth with separate ADMIN / FARMER sessions
   - Storage fallback chain: localStorage -> sessionStorage -> memory
   - Hash-token handoff so login survives blocked storage in iframes
   - fetch wrapper that attaches Authorization: Bearer <token>
   - Toast notifications
   ===================================================================== */
(function () {
  "use strict";

  /* ---------- storage that never throws ---------- */
  var mem = {};
  function sSet(k, v) {
    mem[k] = v;
    try { window.localStorage.setItem(k, v); } catch (e) {}
    try { window.sessionStorage.setItem(k, v); } catch (e) {}
  }
  function sGet(k) {
    try { var v = window.localStorage.getItem(k); if (v) return v; } catch (e) {}
    try { var v2 = window.sessionStorage.getItem(k); if (v2) return v2; } catch (e) {}
    return mem[k] || null;
  }
  function sDel(k) {
    delete mem[k];
    try { window.localStorage.removeItem(k); } catch (e) {}
    try { window.sessionStorage.removeItem(k); } catch (e) {}
  }

  /* ---------- separate sessions per portal ---------- */
  function activeScope() {
    return window.location.pathname.indexOf("admin") !== -1 ? "admin" : "farmer";
  }
  function scopeForRole(role) { return role === "ADMIN" ? "admin" : "farmer"; }
  function homeForRole(role) { return role === "ADMIN" ? "/admin.html" : "/dashboard.html"; }
  function tokenKey(s) { return "agrimind_" + s + "_token"; }
  function userKey(s) { return "agrimind_" + s + "_user"; }

  /* ---------- hash-token handoff ---------- */
  function persistedInRealStorage(key, expected) {
    // verify the value actually survived into localStorage OR sessionStorage
    try { if (window.localStorage.getItem(key) === expected) return true; } catch (e) {}
    try { if (window.sessionStorage.getItem(key) === expected) return true; } catch (e) {}
    return false;
  }

  function pickupHashToken() {
    var h = window.location.hash;
    if (!h || h.indexOf("agritoken=") === -1) return;
    var params = new URLSearchParams(h.slice(1));
    var t = params.get("agritoken");
    if (t) {
      var key = tokenKey(activeScope());
      sSet(key, t);
      // Only remove the token from the URL when real storage kept it.
      // If storage is blocked (sandboxed iframe), the hash is our ONLY way
      // to survive a page reload — so we must leave it in place.
      if (persistedInRealStorage(key, t)) {
        try { history.replaceState(null, "", window.location.pathname); } catch (e) {}
      }
    }
  }

  function setAuth(scope, token, user) {
    sSet(tokenKey(scope), token);
    sSet(userKey(scope), JSON.stringify(user));
  }
  function getToken(scope) {
    pickupHashToken();
    return sGet(tokenKey(scope || activeScope()));
  }
  function getStoredUser(scope) {
    var raw = sGet(userKey(scope || activeScope()));
    if (!raw) return null;
    try { return JSON.parse(raw); } catch (e) { return null; }
  }
  function clearAuth(scope) {
    var s = scope || activeScope();
    sDel(tokenKey(s));
    sDel(userKey(s));
  }

  /* ---------- API wrapper ---------- */
  function api(path, options) {
    options = options || {};
    pickupHashToken();
    var scope = activeScope();
    var token = getToken(scope);

    function doFetch(t) {
      var headers = Object.assign(
        { "Content-Type": "application/json" },
        t ? { Authorization: "Bearer " + t } : {},
        options.headers || {}
      );
      return fetch(path, Object.assign({}, options, { headers: headers }));
    }

    return doFetch(token).then(function (res) {
      if (res.status !== 401) return res;
      // token may have arrived after the request started — retry once
      var fresh = getToken(scope);
      if (fresh && fresh !== token) {
        return doFetch(fresh).then(function (res2) {
          if (res2.status === 401) { kickToLogin(scope); }
          return res2;
        });
      }
      kickToLogin(scope);
      return res;
    });
  }

  function kickToLogin(scope) {
    clearAuth(scope);
    window.location.href = "/login.html";
  }

  function logout() {
    clearAuth(activeScope());
    try { fetch("/api/auth/logout", { method: "POST" }); } catch (e) {}
    window.location.href = "/login.html";
  }

  /* ---------- toasts ---------- */
  function toast(msg, type) {
    var wrap = document.getElementById("toast-wrap");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "toast-wrap";
      document.body.appendChild(wrap);
    }
    var el = document.createElement("div");
    el.className = "toast " + (type === "error" ? "error" : "success");
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () {
      el.style.opacity = "0";
      el.style.transition = "opacity .3s";
      setTimeout(function () { el.remove(); }, 350);
    }, 3200);
  }

  /* ---------- tiny DOM helpers ---------- */
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function fmtDate(d) {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString(); } catch (e) { return "—"; }
  }

  /* ---------- portal bootstrapping (auth guard + role separation) ---------- */
  function initPortal(requiredRole, onReady) {
    pickupHashToken();
    var scope = activeScope();
    if (!getToken(scope)) { window.location.href = "/login.html"; return; }

    // render instantly from cache while verifying
    var cached = getStoredUser(scope);
    if (cached && cached.role === requiredRole) { onReady(cached, true); }

    api("/api/me").then(function (res) {
      if (!res.ok) return;
      return res.json().then(function (data) {
        if (data.user.role !== requiredRole) {
          // wrong portal — send to their own
          window.location.href = homeForRole(data.user.role);
          return;
        }
        setAuth(scope, getToken(scope), data.user);
        onReady(data.user, false);
      });
    }).catch(function () {});
  }

  /* ---------- expose ---------- */
  window.Agri = {
    api: api,
    toast: toast,
    esc: esc,
    fmtDate: fmtDate,
    logout: logout,
    setAuth: setAuth,
    getToken: getToken,
    getStoredUser: getStoredUser,
    clearAuth: clearAuth,
    scopeForRole: scopeForRole,
    homeForRole: homeForRole,
    initPortal: initPortal,
    pickupHashToken: pickupHashToken
  };
})();
