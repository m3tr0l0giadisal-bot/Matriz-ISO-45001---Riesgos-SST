const rawRows = window.SST_DATA.registros || [];

const colors = {
  SIGNIFICATIVO: "#c43e3e",
  MODERADO: "#c97916",
  TOLERABLE: "#16805d",
  "SIN DATO": "#777d83"
};

const els = {
  filters: {
    actividad: document.getElementById("filterActividad"),
    tipoPeligro: document.getElementById("filterTipoPeligro"),
    nivel: document.getElementById("filterNivel"),
    emergencia: document.getElementById("filterEmergencia")
  },
  search: document.getElementById("searchBox"),
  activeCount: document.getElementById("activeCount"),
  reset: document.getElementById("resetFilters"),
  export: document.getElementById("exportCsv"),
  kpiTotal: document.getElementById("kpiTotal"),
  kpiSignificativo: document.getElementById("kpiSignificativo"),
  kpiModerado: document.getElementById("kpiModerado"),
  kpiTolerable: document.getElementById("kpiTolerable"),
  kpiEmergencia: document.getElementById("kpiEmergencia"),
  pctSignificativo: document.getElementById("pctSignificativo"),
  pctModerado: document.getElementById("pctModerado"),
  pctTolerable: document.getElementById("pctTolerable"),
  levelLegend: document.getElementById("levelLegend"),
  priorityCount: document.getElementById("priorityCount"),
  priorityList: document.getElementById("priorityList"),
  rowCount: document.getElementById("rowCount"),
  table: document.getElementById("riskTable")
};

const rows = rawRows.map((row) => ({
  ...row,
  nivelInicialNorm: normalize(row.nivelInicial),
  emergenciaNorm: row.emergencia && row.emergencia.trim() ? "SI" : "NO",
  searchText: [
    row.puesto, row.actividad, row.tipoPeligro, row.peligro, row.riesgo,
    row.accionesExistentes, row.accionesAImplementar, row.referente
  ].join(" ").toLowerCase()
}));

function normalize(value) {
  return String(value || "Sin dato").trim().toUpperCase() || "SIN DATO";
}

function value(row, key) {
  const val = row[key];
  return val && String(val).trim() ? String(val).trim() : "Sin dato";
}

function percent(part, total) {
  if (!total) return "0%";
  return `${Math.round((part / total) * 100)}%`;
}

function groupCount(data, keyFn) {
  return data.reduce((acc, row) => {
    const key = keyFn(row);
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});
}

function sortedEntries(counts, limit = Infinity) {
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "es"))
    .slice(0, limit);
}

function populateSelect(select, data, keyFn, selected) {
  const options = [...new Set(data.map(keyFn).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, "es"));
  select.innerHTML = `<option value="">Todos</option>` + options.map((option) => {
    const safe = escapeHtml(option);
    return `<option value="${safe}" ${option === selected ? "selected" : ""}>${safe}</option>`;
  }).join("");
}

function getFilterState() {
  return {
    actividad: els.filters.actividad.value,
    tipoPeligro: els.filters.tipoPeligro.value,
    nivel: els.filters.nivel.value,
    emergencia: els.filters.emergencia.value,
    search: els.search.value.trim().toLowerCase()
  };
}

function rowMatches(row, state) {
  return (!state.actividad || value(row, "actividad") === state.actividad)
    && (!state.tipoPeligro || value(row, "tipoPeligro") === state.tipoPeligro)
    && (!state.nivel || row.nivelInicialNorm === state.nivel)
    && (!state.emergencia || row.emergenciaNorm === state.emergencia)
    && (!state.search || row.searchText.includes(state.search));
}

function refreshFilterOptions(state) {
  const configs = [
    ["actividad", (row) => value(row, "actividad")],
    ["tipoPeligro", (row) => value(row, "tipoPeligro")],
    ["nivel", (row) => row.nivelInicialNorm]
  ];
  configs.forEach(([key, keyFn]) => {
    const scoped = { ...state, [key]: "" };
    populateSelect(els.filters[key], rows.filter((row) => rowMatches(row, scoped)), keyFn, state[key]);
  });
}

function renderKpis(data) {
  const total = data.length;
  const levels = groupCount(data, (row) => row.nivelInicialNorm);
  const significativo = levels.SIGNIFICATIVO || 0;
  const moderado = levels.MODERADO || 0;
  const tolerable = levels.TOLERABLE || 0;
  const emergencia = data.filter((row) => row.emergenciaNorm === "SI").length;
  els.kpiTotal.textContent = total;
  els.kpiSignificativo.textContent = significativo;
  els.kpiModerado.textContent = moderado;
  els.kpiTolerable.textContent = tolerable;
  els.kpiEmergencia.textContent = emergencia;
  els.pctSignificativo.textContent = percent(significativo, total);
  els.pctModerado.textContent = percent(moderado, total);
  els.pctTolerable.textContent = percent(tolerable, total);
}

function drawDonut(canvas, entries) {
  const ctx = canvas.getContext("2d");
  const size = Math.min(canvas.width, canvas.height);
  const center = size / 2;
  const radius = size * 0.42;
  const inner = radius * 0.58;
  const total = entries.reduce((sum, item) => sum + item[1], 0);
  let angle = -Math.PI / 2;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (!total) return;
  entries.forEach(([label, count]) => {
    const slice = (count / total) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, angle, angle + slice);
    ctx.closePath();
    ctx.fillStyle = colors[label] || colors["SIN DATO"];
    ctx.fill();
    angle += slice;
  });
  ctx.beginPath();
  ctx.arc(center, center, inner, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.fillStyle = "#202423";
  ctx.font = "800 30px Segoe UI, Arial";
  ctx.textAlign = "center";
  ctx.fillText(total, center, center - 2);
  ctx.fillStyle = "#66706c";
  ctx.font = "700 12px Segoe UI, Arial";
  ctx.fillText("riesgos", center, center + 20);
}

function drawBarChart(canvas, entries, options = {}) {
  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth;
  const height = Number(canvas.getAttribute("height"));
  const ratio = window.devicePixelRatio || 1;
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.scale(ratio, ratio);
  ctx.clearRect(0, 0, width, height);
  const left = options.left || 145;
  const right = 36;
  const top = 18;
  const rowH = Math.max(26, (height - top - 20) / Math.max(entries.length, 1));
  const max = Math.max(...entries.map((entry) => entry[1]), 1);
  ctx.font = "700 12px Segoe UI, Arial";
  entries.forEach(([label, count], index) => {
    const y = top + index * rowH;
    const barW = ((width - left - right) * count) / max;
    ctx.fillStyle = "#4d5752";
    ctx.textAlign = "right";
    ctx.fillText(trimLabel(label, 22), left - 12, y + 17);
    ctx.fillStyle = options.color || "#2f6fb0";
    ctx.fillRect(left, y + 3, Math.max(3, barW), 16);
    ctx.fillStyle = "#202423";
    ctx.textAlign = "left";
    ctx.fillText(String(count), left + barW + 8, y + 17);
  });
}

function trimLabel(label, size) {
  return label.length > size ? `${label.slice(0, size - 1)}.` : label;
}

function renderCharts(data) {
  const levelEntries = sortedEntries(groupCount(data, (row) => row.nivelInicialNorm));
  drawDonut(document.getElementById("levelDonut"), levelEntries);
  els.levelLegend.innerHTML = levelEntries.map(([label, count]) => `
    <div class="legend-row">
      <span class="dot" style="background:${colors[label] || colors["SIN DATO"]}"></span>
      <span>${escapeHtml(label)}</span>
      <strong>${count} (${percent(count, data.length)})</strong>
    </div>
  `).join("");
  drawBarChart(document.getElementById("typeChart"), sortedEntries(groupCount(data, (row) => value(row, "tipoPeligro")), 10), { color: "#2f6fb0" });
  drawBarChart(document.getElementById("controlsChart"), sortedEntries(countControlLetters(data), 8), { color: "#16805d", left: 210 });
}

function countControlLetters(data) {
  const result = {};
  data.forEach((row) => {
    const text = value(row, "accionesExistentes");
    [...text.matchAll(/\b([A-G])-|\b([A-G])\s*-/g)].forEach((match) => {
      const letter = match[1] || match[2];
      const label = controlLabel(letter);
      result[label] = (result[label] || 0) + 1;
    });
  });
  return result;
}

function controlLabel(letter) {
  const labels = {
    A: "A Eliminacion",
    B: "B Sustitucion",
    C: "C Ingenieria",
    D: "D Senalizacion",
    E: "E Administrativo",
    F: "F EPP",
    G: "G Complementarias"
  };
  return labels[letter] || letter;
}

function renderPriority(data) {
  const priority = [...data].sort((a, b) => Number(b.riesgoInicialNum || 0) - Number(a.riesgoInicialNum || 0)).slice(0, 6);
  els.priorityCount.textContent = `${priority.length} riesgos`;
  els.priorityList.innerHTML = priority.map((row) => {
    const tone = toneForLevel(row.nivelInicialNorm);
    return `
      <div class="priority-row">
        <span class="score">${escapeHtml(value(row, "riesgoInicial"))}</span>
        <div class="priority-main">
          <strong>${escapeHtml(value(row, "riesgo"))}</strong>
          <span>${escapeHtml(value(row, "tipoPeligro"))} · ${escapeHtml(value(row, "peligro"))}</span>
          <span>${escapeHtml(value(row, "actividad"))}</span>
        </div>
        <span class="status-pill ${tone}">${escapeHtml(row.nivelInicialNorm)}</span>
      </div>
    `;
  }).join("");
}

function toneForLevel(level) {
  if (level === "SIGNIFICATIVO") return "danger";
  if (level === "MODERADO") return "warn";
  if (level === "TOLERABLE") return "ok";
  return "neutral";
}

function renderTable(data) {
  els.rowCount.textContent = `${data.length} registros`;
  els.table.innerHTML = data.map((row) => `
    <tr>
      <td class="text-cell">${escapeHtml(value(row, "actividad"))}</td>
      <td>${escapeHtml(value(row, "tipoPeligro"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "peligro"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "riesgo"))}</td>
      <td><strong>${escapeHtml(value(row, "riesgoInicial"))}</strong></td>
      <td><span class="status-pill ${toneForLevel(row.nivelInicialNorm)}">${escapeHtml(row.nivelInicialNorm)}</span></td>
      <td>${escapeHtml(value(row, "riesgoResidual"))}</td>
      <td class="text-cell">${escapeHtml(value(row, "accionesExistentes"))}</td>
    </tr>
  `).join("");
}

function updateDashboard() {
  const state = getFilterState();
  const data = rows.filter((row) => rowMatches(row, state));
  const active = Object.values(state).filter(Boolean).length;
  els.activeCount.textContent = `${active} ${active === 1 ? "activo" : "activos"}`;
  refreshFilterOptions(state);
  renderKpis(data);
  renderCharts(data);
  renderPriority(data);
  renderTable(data);
}

function resetFilters() {
  Object.values(els.filters).forEach((select) => { select.value = ""; });
  els.search.value = "";
  updateDashboard();
}

function exportCsv() {
  const state = getFilterState();
  const data = rows.filter((row) => rowMatches(row, state));
  const headers = ["actividad", "tipoPeligro", "peligro", "riesgo", "riesgoInicial", "nivelInicial", "accionesExistentes", "riesgoResidual"];
  const csv = [headers, ...data.map((row) => headers.map((header) => row[header] || ""))]
    .map((line) => line.map(csvCell).join(";")).join("\n");
  const blob = new Blob([`\ufeff${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "matriz-sst-metrologia.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function csvCell(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

Object.values(els.filters).forEach((select) => select.addEventListener("change", updateDashboard));
els.search.addEventListener("input", updateDashboard);
els.reset.addEventListener("click", resetFilters);
els.export.addEventListener("click", exportCsv);
window.addEventListener("resize", () => {
  window.clearTimeout(window._chartResize);
  window._chartResize = window.setTimeout(updateDashboard, 120);
});

updateDashboard();
