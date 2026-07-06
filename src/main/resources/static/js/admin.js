/* ============ AgriMind Admin Portal (Vanilla JS + Chart.js CDN) ============ */
(function () {
  "use strict";
  var esc = Agri.esc, fmtDate = Agri.fmtDate, api = Agri.api;

  /* ---------- section navigation ---------- */
  document.querySelectorAll("[data-section]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var name = btn.getAttribute("data-section");
      document.querySelectorAll(".section").forEach(function (s) { s.classList.remove("active"); });
      var target = document.getElementById("a-section-" + name);
      if (target) target.classList.add("active");
      document.querySelectorAll("[data-section]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-section") === name);
      });
    });
  });

  /* ---------- auth guard ---------- */
  Agri.initPortal("ADMIN", function (user) {
    document.getElementById("loading").style.display = "none";
    document.getElementById("portal").style.display = "flex";
    document.getElementById("a-name").textContent = user.name;
    document.getElementById("a-role").textContent = user.role;
    document.getElementById("a-avatar").textContent = (user.name || "?").charAt(0).toUpperCase();
    loadAll();
  });

  var loadedOnce = false;
  function loadAll() {
    if (loadedOnce) return;
    loadedOnce = true;
    loadStats(); loadUsers(); loadCrops(); loadSoil(); loadDisease(); loadProducts();
  }

  /* ---------- stats + chart ---------- */
  var chart = null;
  function loadStats() {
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
        if (chart) chart.destroy();
        chart = new Chart(ctx, {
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

  /* ---------- users ---------- */
  var allUsers = [];
  function renderUsers(list) {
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

  function loadUsers() {
    api("/api/admin/users").then(function (r) { return r.json(); }).then(function (d) {
      allUsers = d.users || [];
      renderUsers(allUsers);
    }).catch(function () {});
  }

  document.getElementById("a-user-search").addEventListener("input", function (e) {
    var q = e.target.value.toLowerCase();
    renderUsers(allUsers.filter(function (u) {
      return (u.name || "").toLowerCase().indexOf(q) !== -1 ||
             (u.email || "").toLowerCase().indexOf(q) !== -1;
    }));
  });

  /* ---------- read-only platform views ---------- */
  function loadCrops() {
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

  function loadSoil() {
    api("/api/soil").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-soil-list");
      var reports = d.reports || [];
      el.innerHTML = reports.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🧪</div><p class="title">No soil reports yet</p></div></div>'
        : reports.map(soilCardHtml).join("");
    }).catch(function () {});
  }

  function loadDisease() {
    api("/api/disease").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-disease-history");
      var history = d.history || [];
      el.innerHTML = history.length === 0
        ? '<div class="empty"><div class="icon">🔬</div><p class="title">No disease reports yet</p></div>'
        : history.map(function (h) {
            return '<div class="history-item"><div style="display:flex;justify-content:space-between;align-items:flex-start">' +
              "<div><h4>" + esc(h.diseaseName) + '</h4><div class="meta">Confidence: ' + esc(h.confidenceScore) + "%</div></div>" +
              '<span class="meta">' + fmtDate(h.detectedAt) + "</span></div>" +
              '<p class="tr">' + esc(h.suggestedTreatment) + "</p></div>";
          }).join("");
    }).catch(function () {});
  }

  function loadProducts() {
    api("/api/marketplace").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("a-product-list");
      var products = d.products || [];
      el.innerHTML = products.length === 0
        ? '<div class="card" style="grid-column:1/-1"><div class="empty"><div class="icon">🏪</div><p class="title">No products listed yet</p></div></div>'
        : products.map(function (p) {
            return '<div class="product-card"><div class="product-img">🧺</div><div class="product-body">' +
              "<h4>" + esc(p.productName) + '</h4><div class="price">₹' + esc(p.price) + " <span>/ " + esc(p.unit) + "</span></div>" +
              '<p style="font-size:13px;color:var(--gray-500);margin-bottom:12px">Available: ' + esc(p.quantity) + " " + esc(p.unit) + "</p>" +
              '<a class="btn btn-outline btn-block" href="tel:' + esc(p.contactDetails) + '">📞 ' + esc(p.contactDetails || "Contact") + "</a></div></div>";
          }).join("");
    }).catch(function () {});
  }
})();
