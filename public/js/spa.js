/* =====================================================================
   AgriMind SPA — login + farmer portal + admin portal in ONE page.
   After sign-in we simply switch views in the SAME document, so the
   session token lives in a JS variable and NO navigation can lose it.
   Storage/hash are used only as best-effort so reloads stay signed in.
   ===================================================================== */
(function () {
  "use strict";

  /* =================== state =================== */
  var TOKEN = null;
  var USER = null;
  // Session generation counter: every login/logout bumps it, so async
  // results from a PREVIOUS session (e.g. a slow boot-time token check)
  // can never stomp the current session.
  var GEN = 0;

  /* =================== storage that never throws =================== */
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
  function keyFor(role) { return "agrimind_" + (role === "ADMIN" ? "admin" : "farmer") + "_token"; }

  /* =================== helpers =================== */
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }
  function fmtDate(d) {
    if (!d) return "—";
    try { return new Date(d).toLocaleDateString(); } catch (e) { return "—"; }
  }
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

  /* =================== API (in-memory token) =================== */
  var expiredToastShown = false;
  function api(path, options) {
    options = options || {};
    var tokenUsed = TOKEN;
    var genUsed = GEN;
    var headers = Object.assign(
      { "Content-Type": "application/json" },
      tokenUsed ? { Authorization: "Bearer " + tokenUsed } : {},
      options.headers || {}
    );
    return fetch(path, Object.assign({}, options, { headers: headers })).then(function (res) {
      if (res.status === 401) {
        // Ignore stale responses: the session changed (user logged in/out)
        // after this request was fired — do NOT kick the current session.
        if (genUsed !== GEN || tokenUsed !== TOKEN || !TOKEN) return res;
        // DOUBLE-CHECK before kicking: only log out if the CURRENT token is
        // truly dead according to /api/me. A transient/glitchy 401 from a
        // single endpoint must never destroy a valid session.
        return fetch("/api/me", { headers: { Authorization: "Bearer " + TOKEN } })
          .then(function (chk) {
            if (chk.status === 401 && genUsed === GEN && tokenUsed === TOKEN) {
              if (!expiredToastShown) {
                expiredToastShown = true;
                toast("Session expired. Please sign in again.", "error");
              }
              showLogin();
            }
            return res;
          })
          .catch(function () { return res; });
      }
      return res;
    });
  }

  /* =================== view switching =================== */
  var VIEWS = ["screen-loading", "view-login", "view-farmer", "view-admin"];
  function show(id) {
    VIEWS.forEach(function (v) {
      var el = document.getElementById(v);
      if (el) el.style.display = (v === id) ? (id.indexOf("view-") === 0 && id !== "view-login" ? "flex" : "") : "none";
    });
    var t = document.getElementById(id);
    if (t && id === "view-login") t.style.display = "flex";
    if (t && (id === "view-farmer" || id === "view-admin")) t.style.display = "flex";
    if (t && id === "screen-loading") t.style.display = "flex";
  }

  function showLogin() {
    TOKEN = null; USER = null;
    GEN++; // invalidate all in-flight requests from the old session
    show("view-login");
  }

  function showPortal() {
    if (!USER) { showLogin(); return; }
    if (USER.role === "ADMIN") {
      document.getElementById("a-name").textContent = USER.name;
      document.getElementById("a-role").textContent = USER.role;
      document.getElementById("a-avatar").textContent = (USER.name || "?").charAt(0).toUpperCase();
      show("view-admin");
      loadAdmin();
    } else {
      document.getElementById("f-name").textContent = USER.name;
      document.getElementById("f-role").textContent = USER.role;
      document.getElementById("f-avatar").textContent = (USER.name || "?").charAt(0).toUpperCase();
      document.getElementById("f-welcome").textContent = "Welcome back, " + USER.name + " 👋";
      show("view-farmer");
      loadFarmer();
    }
  }

  /* =================== section navigation (scoped per portal) =================== */
  function wireSections(viewId, prefix) {
    var view = document.getElementById(viewId);
    view.querySelectorAll("[data-section]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var name = btn.getAttribute("data-section");
        view.querySelectorAll(".section").forEach(function (s) { s.classList.remove("active"); });
        var target = document.getElementById(prefix + "-section-" + name);
        if (target) target.classList.add("active");
        view.querySelectorAll("[data-section]").forEach(function (b) {
          b.classList.toggle("active", b.getAttribute("data-section") === name);
        });
      });
    });
  }
  wireSections("view-farmer", "f");
  wireSections("view-admin", "a");

  /* =================== login =================== */
  document.querySelectorAll(".demo-btn").forEach(function (b) {
    b.addEventListener("click", function () {
      document.getElementById("l-email").value = b.getAttribute("data-email");
      document.getElementById("l-password").value = b.getAttribute("data-pass");
    });
  });

  document.getElementById("l-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var btn = document.getElementById("l-btn");
    btn.disabled = true; btn.textContent = "Signing in...";

    fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: document.getElementById("l-email").value,
        password: document.getElementById("l-password").value
      })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (r) {
        if (r.ok) {
          // THE FIX: no navigation. Keep token in memory, swap views in place.
          TOKEN = r.data.token;
          USER = r.data.user;
          GEN++; // new session: any still-pending old requests are now ignored
          expiredToastShown = false;
          sSet(keyFor(USER.role), TOKEN); // best-effort so reloads stay logged in
          toast("Login successful!");
          document.getElementById("l-form").reset();
          showPortal();
        } else {
          toast(r.data.error || "Login failed", "error");
        }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "Sign in"; });
  });

  function logout() {
    if (USER) sDel(keyFor(USER.role));
    sDel("agrimind_admin_token"); sDel("agrimind_farmer_token");
    try { fetch("/api/auth/logout", { method: "POST" }); } catch (e) {}
    toast("Logged out");
    showLogin();
  }

  /* =================== FARMER portal =================== */
  var farmerLoaded = false;
  function loadFarmer() {
    loadFStats(); loadFCrops(); loadFSoil(); loadFDisease(); loadFProducts();
    farmerLoaded = true;
  }

  function loadFStats() {
    api("/api/dashboard/stats").then(function (r) { return r.json(); }).then(function (s) {
      var cards = [
        { label: "Total Crops", value: s.totalCrops, ico: "🌱", bg: "bg-green" },
        { label: "Soil Reports", value: s.totalSoilReports, ico: "🧪", bg: "bg-blue" },
        { label: "Marketplace Items", value: s.activeProducts, ico: "🏪", bg: "bg-purple" },
        { label: "AI Predictions", value: s.totalPredictions, ico: "🔬", bg: "bg-yellow" }
      ];
      document.getElementById("f-stats").innerHTML = cards.map(function (c) {
        return '<div class="stat-card"><div class="stat-ico ' + c.bg + '">' + c.ico + '</div>' +
          '<div><div class="lbl">' + c.label + '</div><div class="val">' + (c.value || 0) + '</div></div></div>';
      }).join("");
      var rc = document.getElementById("f-recent");
      if (!s.recentCrops || s.recentCrops.length === 0) {
        rc.innerHTML = '<div class="empty"><div class="icon">🌱</div><p class="title">No crops yet</p><p class="sub">Add your first crop!</p></div>';
      } else {
        rc.innerHTML = s.recentCrops.map(function (c) {
          var badge = c.status === "GROWING" ? "badge-green" : "badge-gray";
          return '<div class="row-item"><div><div class="t">' + esc(c.name) + '</div>' +
            '<div class="s">' + esc(c.variety || "") + " • " + esc(c.season || "") + '</div></div>' +
            '<span class="badge ' + badge + '">' + esc(c.status) + '</span></div>';
        }).join("");
      }
    }).catch(function () {});
  }

  function loadFCrops() {
    api("/api/crops").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("f-crops-list");
      var list = d.crops || [];
      if (list.length === 0) {
        el.innerHTML = '<div class="empty"><div class="icon">🌱</div><p class="title">No crops found</p><p class="sub">Add your first crop using the form above.</p></div>';
        return;
      }
      el.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
        "<th>Name</th><th>Season</th><th>Variety</th><th>Duration</th><th>Yield</th><th>Status</th><th></th>" +
        "</tr></thead><tbody>" +
        list.map(function (c) {
          var badge = c.status === "GROWING" ? "badge-green" : "badge-gray";
          return "<tr><td style='font-weight:600'>" + esc(c.name) + "</td><td>" + esc(c.season || "—") +
            "</td><td>" + esc(c.variety || "—") + "</td><td>" + (c.growthDuration || "—") + " days</td><td>" +
            esc(c.expectedYield || "—") + '</td><td><span class="badge ' + badge + '">' + esc(c.status) + "</span></td>" +
            '<td><button class="btn-danger" data-del-crop="' + c.id + '" title="Delete">🗑️</button></td></tr>';
        }).join("") + "</tbody></table></div>";

      el.querySelectorAll("[data-del-crop]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          var id = btn.getAttribute("data-del-crop");
          var row = btn.closest("tr");
          row.style.opacity = "0.4";
          api("/api/crops/" + id, { method: "DELETE" }).then(function (res) {
            if (res.ok) { toast("Crop deleted"); row.remove(); loadFStats(); }
            else { row.style.opacity = "1"; toast("Failed to delete crop", "error"); }
          }).catch(function () { row.style.opacity = "1"; toast("Network error", "error"); });
        });
      });
    }).catch(function () {});
  }

  document.getElementById("f-crop-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Adding...";
    api("/api/crops", {
      method: "POST",
      body: JSON.stringify({
        name: f.name.value, season: f.season.value, variety: f.variety.value,
        growthDuration: f.growthDuration.value, expectedYield: f.expectedYield.value
      })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (r) {
        if (r.ok) { toast("Crop added successfully!"); f.reset(); loadFCrops(); loadFStats(); }
        else { toast(r.data.error || "Failed to add crop", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "Add Crop"; });
  });

  function soilCardHtml(r) {
    return '<div class="card"><div class="card-header" style="background:var(--gray-50)">' +
      "<h3>Report #" + r.id + '</h3><p style="font-size:12px;color:var(--gray-500);margin-top:3px">' + fmtDate(r.reportDate) + "</p></div>" +
      '<div class="card-body"><div class="kv">' +
      '<div class="k">pH Level:</div><div class="v">' + esc(r.ph) + "</div>" +
      '<div class="k">Nitrogen:</div><div class="v">' + esc(r.nitrogen) + "</div>" +
      '<div class="k">Potassium:</div><div class="v">' + esc(r.potassium) + "</div>" +
      '<div class="k">Phosphorus:</div><div class="v">' + esc(r.phosphorus) + "</div>" +
      '<div class="k">Moisture:</div><div class="v">' + esc(r.moisture) + "%</div></div>" +
      '<div class="reco"><div class="cap">AI Recommendation:</div><p>' + esc(r.recommendations) + "</p></div></div></div>";
  }

  function loadFSoil() {
    api("/api/soil").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("f-soil-list");
      var reports = d.reports || [];
      el.innerHTML = reports.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🧪</div><p class="title">No soil reports yet</p><p class="sub">Submit soil data above to get AI recommendations.</p></div></div>'
        : reports.map(soilCardHtml).join("");
    }).catch(function () {});
  }

  document.getElementById("f-soil-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Analyzing...";
    api("/api/soil", {
      method: "POST",
      body: JSON.stringify({
        ph: f.ph.value, nitrogen: f.nitrogen.value, potassium: f.potassium.value,
        phosphorus: f.phosphorus.value, moisture: f.moisture.value
      })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (r) {
        if (r.ok) { toast("Soil report generated!"); f.reset(); loadFSoil(); loadFStats(); }
        else { toast(r.data.error || "Failed to analyze soil", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "Analyze Soil"; });
  });

  var selectedFile = null;
  document.getElementById("f-disease-file").addEventListener("change", function (e) {
    if (e.target.files && e.target.files[0]) {
      selectedFile = e.target.files[0];
      document.getElementById("f-file-name").textContent = selectedFile.name;
      document.getElementById("f-analyze-btn").disabled = false;
      document.getElementById("f-result-card").style.display = "none";
    }
  });

  document.getElementById("f-analyze-btn").addEventListener("click", function () {
    if (!selectedFile) return;
    var btn = this;
    btn.disabled = true; btn.textContent = "Analyzing Image with AI...";
    setTimeout(function () {
      api("/api/disease", { method: "POST", body: JSON.stringify({ fileName: selectedFile.name }) })
        .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
        .then(function (r) {
          if (r.ok) {
            var p = r.data.prediction;
            document.getElementById("f-result-card").style.display = "block";
            document.getElementById("f-result-name").textContent = p.diseaseName;
            document.getElementById("f-result-severity").textContent = "⚠ " + p.severity;
            document.getElementById("f-result-treatment").textContent = p.treatment;
            document.getElementById("f-conf-label").textContent = p.confidence + "% match";
            setTimeout(function () {
              document.getElementById("f-conf-fill").style.width = p.confidence + "%";
            }, 60);
            toast("Analysis complete and saved!");
            loadFDisease(); loadFStats();
          } else {
            toast(r.data.error || "Analysis failed", "error");
          }
        })
        .catch(function () { toast("Network error", "error"); })
        .finally(function () { btn.disabled = false; btn.textContent = "Detect Disease"; });
    }, 1500);
  });

  function historyHtml(h) {
    return '<div class="history-item"><div style="display:flex;justify-content:space-between;align-items:flex-start">' +
      "<div><h4>" + esc(h.diseaseName) + '</h4><div class="meta">Confidence: ' + esc(h.confidenceScore) + "%</div></div>" +
      '<span class="meta">' + fmtDate(h.detectedAt) + "</span></div>" +
      '<p class="tr">' + esc(h.suggestedTreatment) + "</p></div>";
  }

  function loadFDisease() {
    api("/api/disease").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("f-disease-history");
      var history = d.history || [];
      el.innerHTML = history.length === 0
        ? '<div class="empty"><div class="icon">🔬</div><p class="title">No previous detections</p><p class="sub">Upload a crop image to run your first analysis.</p></div>'
        : history.map(historyHtml).join("");
    }).catch(function () {});
  }

  function productHtml(p) {
    return '<div class="product-card"><div class="product-img">🧺</div><div class="product-body">' +
      "<h4>" + esc(p.productName) + '</h4><div class="price">₹' + esc(p.price) + " <span>/ " + esc(p.unit) + "</span></div>" +
      '<p style="font-size:13px;color:var(--gray-500);margin-bottom:12px">Available: ' + esc(p.quantity) + " " + esc(p.unit) + "</p>" +
      '<a class="btn btn-outline btn-block" href="tel:' + esc(p.contactDetails) + '">📞 ' + esc(p.contactDetails || "Contact") + "</a></div></div>";
  }

  function loadFProducts() {
    api("/api/marketplace").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("f-product-list");
      var products = d.products || [];
      el.innerHTML = products.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🏪</div><p class="title">No products listed yet</p><p class="sub">Be the first to list a product.</p></div></div>'
        : products.map(productHtml).join("");
    }).catch(function () {});
  }

  document.getElementById("f-product-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = f.querySelector("button[type=submit]");
    btn.disabled = true; btn.textContent = "Listing...";
    api("/api/marketplace", {
      method: "POST",
      body: JSON.stringify({
        productName: f.productName.value, price: f.price.value, quantity: f.quantity.value,
        unit: f.unit.value, contactDetails: f.contactDetails.value
      })
    })
      .then(function (res) { return res.json().then(function (d) { return { ok: res.ok, data: d }; }); })
      .then(function (r) {
        if (r.ok) { toast("Product listed!"); f.reset(); loadFProducts(); loadFStats(); }
        else { toast(r.data.error || "Failed to list product", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "List Product"; });
  });

  /* =================== ADMIN portal =================== */
  var aChart = null;
  var allUsers = [];

  function loadAdmin() {
    loadAStats(); loadAUsers(); loadACrops(); loadASoil(); loadADisease(); loadAProducts();
  }

  function loadAStats() {
    api("/api/dashboard/stats").then(function (r) { return r.json(); }).then(function (s) {
      var cards = [
        { label: "Total Users", value: s.totalUsers, ico: "👥", bg: "bg-red" },
        { label: "Total Crops", value: s.totalCrops, ico: "🌱", bg: "bg-green" },
        { label: "Soil Reports", value: s.totalSoilReports, ico: "🧪", bg: "bg-blue" },
        { label: "Marketplace Items", value: s.activeProducts, ico: "🏪", bg: "bg-purple" },
        { label: "AI Predictions", value: s.totalPredictions, ico: "🔬", bg: "bg-yellow" }
      ];
      document.getElementById("a-stats").innerHTML = cards.map(function (c) {
        return '<div class="stat-card"><div class="stat-ico ' + c.bg + '">' + c.ico + '</div>' +
          '<div><div class="lbl">' + c.label + '</div><div class="val">' + (c.value || 0) + '</div></div></div>';
      }).join("");

      if (window.Chart) {
        var ctx = document.getElementById("a-chart");
        if (aChart) aChart.destroy();
        aChart = new Chart(ctx, {
          type: "bar",
          data: {
            labels: ["Users", "Crops", "Soil Reports", "Products", "Predictions"],
            datasets: [{
              label: "Count",
              data: [s.totalUsers, s.totalCrops, s.totalSoilReports, s.activeProducts, s.totalPredictions],
              backgroundColor: ["#f87171", "#4ade80", "#60a5fa", "#c084fc", "#facc15"],
              borderRadius: 6
            }]
          },
          options: {
            responsive: true,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
          }
        });
      }

      var rc = document.getElementById("a-recent");
      if (!s.recentCrops || s.recentCrops.length === 0) {
        rc.innerHTML = '<div class="empty"><div class="icon">🌱</div><p class="title">No crops registered yet</p></div>';
      } else {
        rc.innerHTML = s.recentCrops.map(function (c) {
          var badge = c.status === "GROWING" ? "badge-green" : "badge-gray";
          return '<div class="row-item"><div><div class="t">' + esc(c.name) + '</div>' +
            '<div class="s">' + esc(c.variety || "") + " • " + esc(c.season || "") + '</div></div>' +
            '<span class="badge ' + badge + '">' + esc(c.status) + '</span></div>';
        }).join("");
      }
    }).catch(function () {});
  }

  function renderAUsers(list) {
    var el = document.getElementById("a-users-list");
    document.getElementById("a-users-count").textContent = "All Registered Users (" + list.length + ")";
    if (list.length === 0) {
      el.innerHTML = '<div class="empty"><div class="icon">👥</div><p class="title">No users found</p></div>';
      return;
    }
    el.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
      "<th>Name</th><th>Email</th><th>Role</th><th>Location</th><th>Land (Acres)</th><th>Joined</th>" +
      "</tr></thead><tbody>" +
      list.map(function (u) {
        var badge = u.role === "ADMIN" ? "badge-red" : "badge-green";
        var loc = [u.village, u.district, u.state].filter(Boolean).join(", ") || "—";
        return "<tr><td style='font-weight:600'>" + esc(u.name) + "</td><td>" + esc(u.email) + "</td>" +
          '<td><span class="badge ' + badge + '">' + esc(u.role) + "</span></td><td>" + esc(loc) + "</td>" +
          "<td>" + esc(u.landArea || "—") + "</td><td>" + fmtDate(u.createdAt) + "</td></tr>";
      }).join("") + "</tbody></table></div>";
  }

  function loadAUsers() {
    api("/api/admin/users").then(function (r) { return r.json(); }).then(function (d) {
      allUsers = d.users || [];
      renderAUsers(allUsers);
    }).catch(function () {});
  }

  document.getElementById("a-user-search").addEventListener("input", function (e) {
    var q = e.target.value.toLowerCase();
    renderAUsers(allUsers.filter(function (u) {
      return (u.name || "").toLowerCase().indexOf(q) !== -1 ||
             (u.email || "").toLowerCase().indexOf(q) !== -1;
    }));
  });

  function loadACrops() {
    api("/api/crops").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-crops-list");
      var list = d.crops || [];
      if (list.length === 0) {
        el.innerHTML = '<div class="empty"><div class="icon">🌱</div><p class="title">No crops found</p></div>';
        return;
      }
      el.innerHTML = '<div class="table-wrap"><table class="data"><thead><tr>' +
        "<th>Name</th><th>Season</th><th>Variety</th><th>Duration</th><th>Yield</th><th>Status</th>" +
        "</tr></thead><tbody>" +
        list.map(function (c) {
          var badge = c.status === "GROWING" ? "badge-green" : "badge-gray";
          return "<tr><td style='font-weight:600'>" + esc(c.name) + "</td><td>" + esc(c.season || "—") +
            "</td><td>" + esc(c.variety || "—") + "</td><td>" + (c.growthDuration || "—") + " days</td><td>" +
            esc(c.expectedYield || "—") + '</td><td><span class="badge ' + badge + '">' + esc(c.status) + "</span></td></tr>";
        }).join("") + "</tbody></table></div>";
    }).catch(function () {});
  }

  function loadASoil() {
    api("/api/soil").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-soil-list");
      var reports = d.reports || [];
      el.innerHTML = reports.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🧪</div><p class="title">No soil reports yet</p></div></div>'
        : reports.map(soilCardHtml).join("");
    }).catch(function () {});
  }

  function loadADisease() {
    api("/api/disease").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-disease-history");
      var history = d.history || [];
      el.innerHTML = history.length === 0
        ? '<div class="empty"><div class="icon">🔬</div><p class="title">No disease reports yet</p></div>'
        : history.map(historyHtml).join("");
    }).catch(function () {});
  }

  function loadAProducts() {
    api("/api/marketplace").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-product-list");
      var products = d.products || [];
      el.innerHTML = products.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🏪</div><p class="title">No products listed yet</p></div></div>'
        : products.map(productHtml).join("");
    }).catch(function () {});
  }

  /* =================== boot =================== */
  function boot() {
    // Try restoring a previous session (best effort; login view otherwise)
    var saved = sGet("agrimind_farmer_token") || sGet("agrimind_admin_token");
    // Also accept a token from the URL hash (old links)
    var h = window.location.hash;
    if (h && h.indexOf("agritoken=") !== -1) {
      try {
        var t = new URLSearchParams(h.slice(1)).get("agritoken");
        if (t) saved = t;
      } catch (e) {}
    }

    if (!saved) { showLogin(); return; }

    // Show the login view IMMEDIATELY so the user can sign in right away;
    // if the saved token turns out to be valid we upgrade to the portal.
    show("view-login");
    var bootGen = GEN;

    fetch("/api/me", { headers: { Authorization: "Bearer " + saved } })
      .then(function (res) {
        if (!res.ok) throw new Error("invalid");
        return res.json();
      })
      .then(function (d) {
        // RACE GUARD: if the user logged in (or anything changed the session)
        // while this check was in flight, discard this result entirely.
        if (GEN !== bootGen) return;
        TOKEN = saved;
        USER = d.user;
        GEN++;
        sSet(keyFor(USER.role), saved);
        showPortal();
      })
      .catch(function () {
        // Stale/invalid saved token: clean it up, but ONLY if the user
        // hasn't already logged in while we were checking.
        if (GEN !== bootGen) return;
        sDel("agrimind_farmer_token");
        sDel("agrimind_admin_token");
        // already on login view — nothing else to do
      });
  }

  window.AgriApp = { logout: logout };
  boot();
})();
