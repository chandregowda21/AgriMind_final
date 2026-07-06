/* ============ AgriMind Farmer Dashboard (Vanilla JS, multi-page) ============ */
(function () {
  "use strict";
  var esc = Agri.esc, fmtDate = Agri.fmtDate, api = Agri.api, toast = Agri.toast;

  /* ---------- section navigation ---------- */
  document.querySelectorAll("[data-section]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var name = btn.getAttribute("data-section");
      document.querySelectorAll(".section").forEach(function (s) { s.classList.remove("active"); });
      var target = document.getElementById("f-section-" + name);
      if (target) target.classList.add("active");
      document.querySelectorAll("[data-section]").forEach(function (b) {
        b.classList.toggle("active", b.getAttribute("data-section") === name);
      });
    });
  });

  /* ---------- auth guard ---------- */
  Agri.initPortal("FARMER", function (user) {
    document.getElementById("loading").style.display = "none";
    document.getElementById("portal").style.display = "flex";
    document.getElementById("f-name").textContent = user.name;
    document.getElementById("f-role").textContent = user.role;
    document.getElementById("f-avatar").textContent = (user.name || "?").charAt(0).toUpperCase();
    document.getElementById("f-welcome").textContent = "Welcome back, " + user.name + " 👋";
    loadAll();
  });

  var loadedOnce = false;
  function loadAll() {
    if (loadedOnce) return;
    loadedOnce = true;
    loadStats(); loadCrops(); loadSoil(); loadDisease(); loadProducts();
  }

  /* ---------- stats ---------- */
  function loadStats() {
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

  /* ---------- crops ---------- */
  function loadCrops() {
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
            if (res.ok) { toast("Crop deleted"); row.remove(); loadStats(); }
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
        if (r.ok) { toast("Crop added successfully!"); f.reset(); loadCrops(); loadStats(); }
        else { toast(r.data.error || "Failed to add crop", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "Add Crop"; });
  });

  /* ---------- soil ---------- */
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
        if (r.ok) { toast("Soil report generated!"); f.reset(); loadSoil(); loadStats(); }
        else { toast(r.data.error || "Failed to analyze soil", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "Analyze Soil"; });
  });

  /* ---------- disease detection ---------- */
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
            loadDisease(); loadStats();
          } else {
            toast(r.data.error || "Analysis failed", "error");
          }
        })
        .catch(function () { toast("Network error", "error"); })
        .finally(function () { btn.disabled = false; btn.textContent = "Detect Disease"; });
    }, 1500);
  });

  function loadDisease() {
    api("/api/disease").then(function (r) { return r.json(); }).then(function (d) {
      var el = document.getElementById("f-disease-history");
      var history = d.history || [];
      el.innerHTML = history.length === 0
        ? '<div class="empty"><div class="icon">🔬</div><p class="title">No previous detections</p><p class="sub">Upload a crop image to run your first analysis.</p></div>'
        : history.map(function (h) {
            return '<div class="history-item"><div style="display:flex;justify-content:space-between;align-items:flex-start">' +
              "<div><h4>" + esc(h.diseaseName) + '</h4><div class="meta">Confidence: ' + esc(h.confidenceScore) + "%</div></div>" +
              '<span class="meta">' + fmtDate(h.detectedAt) + "</span></div>" +
              '<p class="tr">' + esc(h.suggestedTreatment) + "</p></div>";
          }).join("");
    }).catch(function () {});
  }

  /* ---------- marketplace ---------- */
  function productHtml(p) {
    return '<div class="product-card"><div class="product-img">🧺</div><div class="product-body">' +
      "<h4>" + esc(p.productName) + '</h4><div class="price">₹' + esc(p.price) + " <span>/ " + esc(p.unit) + "</span></div>" +
      '<p style="font-size:13px;color:var(--gray-500);margin-bottom:12px">Available: ' + esc(p.quantity) + " " + esc(p.unit) + "</p>" +
      '<a class="btn btn-outline btn-block" href="tel:' + esc(p.contactDetails) + '">📞 ' + esc(p.contactDetails || "Contact") + "</a></div></div>";
  }

  function loadProducts() {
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
        if (r.ok) { toast("Product listed!"); f.reset(); loadProducts(); loadStats(); }
        else { toast(r.data.error || "Failed to list product", "error"); }
      })
      .catch(function () { toast("Network error", "error"); })
      .finally(function () { btn.disabled = false; btn.textContent = "List Product"; });
  });
})();
