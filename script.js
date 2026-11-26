
const STORAGE_KEY = "MMP_GREEN_PRO_V3";

const categories = {
  income: "Income",
  savings: "Savings",
  investment: "Investment",
  consuming: "Consuming",
  sada9a: "Sada9a"
};

const defaultData = {
  balances: {
    income: 0,
    savings: 0,
    investment: 0,
    consuming: 0,
    sada9a: 0,
    total: 0
  },
  entries: []
};

const $ = id => document.getElementById(id);

let data = loadData();
let dashboardChart = null;
let categoryChart = null;

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatMoney(value) {
  return Number(value || 0).toLocaleString("fr-FR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }) + " DH";
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

// STORAGE
function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));

    if (saved && saved.balances && Array.isArray(saved.entries)) {
      const loaded = {
        balances: {
          ...defaultData.balances,
          ...saved.balances
        },
        entries: saved.entries
      };

      loaded.balances.total = Number(loaded.balances.savings || 0);
      return loaded;
    }
  } catch (error) {
    console.error("Loading error:", error);
  }

  return JSON.parse(JSON.stringify(defaultData));
}

function saveData() {
  data.balances.total = Number(data.balances.savings || 0);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

// TOAST
function showToast(message) {
  const toast = $("toast");
  toast.textContent = message;
  toast.classList.add("show");

  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => {
    toast.classList.remove("show");
  }, 2600);
}

// LOGIN
$("loginForm").addEventListener("submit", event => {
  event.preventDefault();

  const username = $("username").value.trim();
  const password = $("password").value;

  if (username === "abd el adim" && password === "abdou.2005") {
    sessionStorage.setItem("mmp_logged_in", "yes");
    openApp();
  } else {
    $("loginError").textContent = "Incorrect username or password.";
  }
});

function openApp() {
  $("loginPage").classList.add("hidden");
  $("app").classList.remove("hidden");
  renderAll();
}

function logout() {
  sessionStorage.removeItem("mmp_logged_in");
  $("app").classList.add("hidden");
  $("loginPage").classList.remove("hidden");
  $("password").value = "";
}

$("logoutBtn").addEventListener("click", logout);

if (sessionStorage.getItem("mmp_logged_in") === "yes") {
  openApp();
}

// NAVIGATION
const pageTitles = {
  dashboardPage: "Dashboard",
  entriesPage: "Add Amount",
  historyPage: "History",
  reportsPage: "Reports & Chart"
};

function goToPage(pageId) {
  document.querySelectorAll(".page").forEach(page => {
    page.classList.add("hidden");
  });

  $(pageId).classList.remove("hidden");

  document.querySelectorAll(".nav-btn").forEach(button => {
    button.classList.toggle("active", button.dataset.page === pageId);
  });

  $("pageTitle").textContent = pageTitles[pageId];

  if (pageId === "reportsPage" || pageId === "dashboardPage") {
    setTimeout(renderCharts, 100);
  }
}

document.querySelectorAll(".nav-btn").forEach(button => {
  button.addEventListener("click", () => goToPage(button.dataset.page));
});

document.querySelectorAll("[data-goto]").forEach(button => {
  button.addEventListener("click", () => goToPage(button.dataset.goto));
});

// DEFAULT DATE
$("entryDate").value = getLocalDateString();

// ADD AMOUNT
$("entryForm").addEventListener("submit", event => {
  event.preventDefault();

  const category = $("entryCategory").value;
  const amount = Number($("entryAmount").value);
  const date = $("entryDate").value;

  if (!categories[category]) {
    showToast("Please choose a category.");
    return;
  }

  if (!Number.isFinite(amount) || amount <= 0) {
    showToast("Enter a valid amount.");
    return;
  }

  if (!date) {
    showToast("Please select a date.");
    return;
  }

  data.balances[category] =
    Number(data.balances[category] || 0) + amount;

  data.entries.unshift({
    id: Date.now().toString() + Math.random().toString(16).slice(2),
    category,
    amount,
    date
  });

  saveData();
  renderAll();

  $("entryAmount").value = "";
  $("entryDate").value = getLocalDateString();

  showToast(categories[category] + " saved successfully!");

  if (category === "sada9a") openAyah();
});

// BALANCES
function renderBalances() {
  data.balances.total = Number(data.balances.savings || 0);

  $("bal-total").textContent = formatMoney(data.balances.total);
  $("bal-income").textContent = formatMoney(data.balances.income);
  $("bal-savings").textContent = formatMoney(data.balances.savings);
  $("bal-investment").textContent = formatMoney(data.balances.investment);
  $("bal-consuming").textContent = formatMoney(data.balances.consuming);
  $("bal-sada9a").textContent = formatMoney(data.balances.sada9a);

  const body = $("reportBalances");
  body.innerHTML = "";

  const rows = [
    ["Total Balance", data.balances.total],
    ...Object.keys(categories).map(key => [categories[key], data.balances[key]])
  ];

  rows.forEach(([name, amount]) => {
    body.insertAdjacentHTML("beforeend", `
      <tr><td>${name}</td><td>${formatMoney(amount)}</td></tr>
    `);
  });
}

// HISTORY
function renderHistory() {
  const body = $("historyBody");
  body.innerHTML = "";

  $("emptyHistory").style.display = data.entries.length ? "none" : "block";

  data.entries.forEach(entry => {
    body.insertAdjacentHTML("beforeend", `
      <tr>
        <td>${safeText(categories[entry.category] || entry.category)}</td>
        <td>${formatMoney(entry.amount)}</td>
        <td>${safeText(entry.date)}</td>
        <td>
          <button class="delete-btn" data-delete="${safeText(entry.id)}">Delete</button>
        </td>
      </tr>
    `);
  });
}

// DELETE ENTRY
$("historyBody").addEventListener("click", event => {
  const button = event.target.closest("[data-delete]");
  if (!button) return;

  const entry = data.entries.find(item => item.id === button.dataset.delete);
  if (!entry) return;

  if (!confirm("Delete this entry and reverse its amount?")) return;

  data.balances[entry.category] = Math.max(
    0,
    Number(data.balances[entry.category] || 0) - Number(entry.amount)
  );

  data.entries = data.entries.filter(item => item.id !== entry.id);

  saveData();
  renderAll();
  showToast("Entry deleted and balance updated.");
});

// REPORT DATE DEFAULTS
const today = getLocalDateString();

$("dailyDate").value = today;
$("weeklyStart").value = today;
$("weeklyEnd").value = today;
$("monthlyDate").value = today.slice(0, 7);

// REPORT FILTERING
function getEntriesForSelectedPeriod() {
  const period = $("reportPeriod").value;
  let start;
  let end;

  if (period === "daily") {
    start = $("dailyDate").value;
    end = start;
    if (!start) return [];
  } else if (period === "weekly") {
    start = $("weeklyStart").value;
    end = $("weeklyEnd").value;

    if (!start || !end || start > end) return [];
  } else {
    const selectedMonth = $("monthlyDate").value;
    if (!selectedMonth) return [];

    start = selectedMonth + "-01";

    const [year, month] = selectedMonth.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();

    end = `${selectedMonth}-${String(lastDay).padStart(2, "0")}`;
  }

  return data.entries.filter(entry =>
    entry.date >= start && entry.date <= end
  );
}

function getPeriodName() {
  const period = $("reportPeriod").value;

  if (period === "daily") {
    return "Daily Report - " + $("dailyDate").value;
  }

  if (period === "weekly") {
    return "Weekly Report: " +
      $("weeklyStart").value + " to " + $("weeklyEnd").value;
  }

  return "Monthly Report - " + $("monthlyDate").value;
}

function updatePeriodFilters() {
  const period = $("reportPeriod").value;

  $("dailyFilter").classList.toggle("hidden", period !== "daily");
  $("weeklyFilter").classList.toggle("hidden", period !== "weekly");
  $("monthlyFilter").classList.toggle("hidden", period !== "monthly");

  renderCharts();
}

$("reportPeriod").addEventListener("change", updatePeriodFilters);

["dailyDate", "weeklyStart", "weeklyEnd", "monthlyDate"].forEach(id => {
  $(id).addEventListener("change", renderCharts);
});

// REPORT TABLE
function renderPeriodEntries(entries) {
  const body = $("periodEntriesBody");
  body.innerHTML = "";

  $("emptyPeriodEntries").style.display = entries.length ? "none" : "block";

  entries.forEach(entry => {
    body.insertAdjacentHTML("beforeend", `
      <tr>
        <td>${safeText(categories[entry.category] || entry.category)}</td>
        <td>${formatMoney(entry.amount)}</td>
        <td>${safeText(entry.date)}</td>
      </tr>
    `);
  });
}

// ACTIVITY SUMMARY
function renderActivitySummary(periodTotals) {
  const container = $("activitySummary");
  container.innerHTML = "";

  const values = Object.keys(categories).map(key => ({
    name: categories[key],
    amount: Number(periodTotals[key] || 0)
  }));

  const maxAmount = Math.max(...values.map(item => item.amount), 1);
  const hasActivity = values.some(item => item.amount > 0);

  if (!hasActivity) {
    container.innerHTML =
      '<div class="activity-empty">No activity in this period.</div>';
    return;
  }

  values.forEach(item => {
    const percentage = (item.amount / maxAmount) * 100;

    container.insertAdjacentHTML("beforeend", `
      <div class="activity-row">
        <div class="activity-info">
          <span>${safeText(item.name)}</span>
          <strong>${formatMoney(item.amount)}</strong>
        </div>
        <div class="activity-track">
          <div class="activity-fill" style="width:${percentage}%"></div>
        </div>
      </div>
    `);
  });
}

// SAVINGS TIMELINE
function getTotalBalanceTimeline() {
  const savingsEntries = data.entries
    .filter(entry => entry.category === "savings")
    .sort((a, b) => a.date.localeCompare(b.date));

  const recordedSavings = savingsEntries.reduce(
    (sum, entry) => sum + Number(entry.amount || 0), 0
  );

  const openingBalance =
    Number(data.balances.savings || 0) - recordedSavings;

  const dailyChanges = {};

  savingsEntries.forEach(entry => {
    dailyChanges[entry.date] =
      (dailyChanges[entry.date] || 0) + Number(entry.amount || 0);
  });

  const dates = Object.keys(dailyChanges).sort();

  if (dates.length === 0) {
    return {
      labels: ["Current Balance"],
      values: [Number(data.balances.savings || 0)]
    };
  }

  const labels = ["Opening Balance"];
  const values = [openingBalance];
  let runningBalance = openingBalance;

  dates.forEach(date => {
    runningBalance += dailyChanges[date];
    labels.push(date);
    values.push(runningBalance);
  });

  return { labels, values };
}

// CHARTS
const chartColors = ["#42d994", "#72b8ed", "#e6c56b", "#dc8bd0", "#f18b73"];

function destroyChart(chart) {
  if (chart) chart.destroy();
}

function renderCharts() {
  if (typeof Chart === "undefined") return;

  const periodEntries = getEntriesForSelectedPeriod();
  const periodTotals = {};

  Object.keys(categories).forEach(key => {
    periodTotals[key] = 0;
  });

  periodEntries.forEach(entry => {
    if (periodTotals[entry.category] !== undefined) {
      periodTotals[entry.category] += Number(entry.amount || 0);
    }
  });

  const periodTotal = periodEntries.reduce(
    (sum, entry) => sum + Number(entry.amount || 0), 0
  );

  $("periodSummary").textContent =
    `${getPeriodName()}: ${periodEntries.length} entries · ${formatMoney(periodTotal)} total recorded`;

  renderPeriodEntries(periodEntries);
  renderActivitySummary(periodTotals);

  const timeline = getTotalBalanceTimeline();

  destroyChart(dashboardChart);
  destroyChart(categoryChart);

  dashboardChart = new Chart($("dashboardChart"), {
    type: "line",
    data: {
      labels: timeline.labels,
      datasets: [{
        label: "Total Balance (DH)",
        data: timeline.values,
        borderColor: "#42d994",
        backgroundColor: "rgba(66,217,148,.14)",
        fill: true,
        tension: .35,
        pointRadius: 4,
        pointBackgroundColor: "#42d994"
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#dce7df", font: { size: 10 } } },
        tooltip: {
          callbacks: {
            label: context => "Total Balance: " + formatMoney(context.raw)
          }
        }
      },
      scales: {
        x: {
          ticks: { color: "#87988c" },
          grid: { color: "#26372c" }
        },
        y: {
          ticks: {
            color: "#87988c",
            callback: value => formatMoney(value)
          },
          grid: { color: "#26372c" }
        }
      }
    }
  });

  categoryChart = new Chart($("categoryChart"), {
    type: "doughnut",
    data: {
      labels: Object.values(categories),
      datasets: [{
        data: Object.keys(categories).map(key => periodTotals[key]),
        backgroundColor: chartColors,
        borderColor: "#111a14",
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            color: "#dce7df",
            padding: 14,
            font: { size: 10 }
          }
        }
      }
    }
  });
}

// SADA9A MODAL
function openAyah() {
  $("ayahModal").classList.remove("hidden");
}

function closeAyah() {
  $("ayahModal").classList.add("hidden");
}

$("closeAyah").addEventListener("click", closeAyah);
$("ayahOk").addEventListener("click", closeAyah);

$("ayahModal").addEventListener("click", event => {
  if (event.target === $("ayahModal")) closeAyah();
});

// PDF
function buildPdf() {
  if (!window.jspdf || !window.jspdf.jsPDF) {
    showToast("PDF library could not load. Check your internet.");
    return null;
  }

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  if (typeof pdf.autoTable !== "function") {
    showToast("PDF table library could not load. Check your internet.");
    return null;
  }

  data.balances.total = Number(data.balances.savings || 0);

  const pageWidth = pdf.internal.pageSize.getWidth();
  const selectedEntries = getEntriesForSelectedPeriod();

  pdf.setFillColor(10, 25, 16);
  pdf.rect(0, 0, pageWidth, 48, "F");

  pdf.setFillColor(21, 150, 92);
  pdf.roundedRect(14, 12, 13, 13, 3, 3, "F");

  pdf.setTextColor(255, 255, 255);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(18);
  pdf.text("MONEY MANAGER PRO", 33, 20);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.setTextColor(185, 215, 195);
  pdf.text("PERSONAL FINANCE REPORT", 33, 27);
  pdf.text("Generated: " + new Date().toLocaleDateString("en-GB"), 14, 40);

  pdf.setTextColor(20, 65, 40);
  pdf.setFont("helvetica", "bold");
  pdf.setFontSize(12);
  pdf.text(getPeriodName(), 14, 57);

  pdf.setFont("helvetica", "normal");
  pdf.setFontSize(9);
  pdf.text(`${selectedEntries.length} entries recorded`, 14, 64);

  const summary = [
    ["TOTAL BALANCE", data.balances.total],
    ["INCOME", data.balances.income],
    ["SAVINGS", data.balances.savings],
    ["INVESTMENT", data.balances.investment],
    ["CONSUMING", data.balances.consuming],
    ["SADA9A", data.balances.sada9a]
  ];

  const gap = 4;
  const cardWidth = (pageWidth - 28 - gap * 2) / 3;

  summary.forEach((item, index) => {
    const row = Math.floor(index / 3);
    const col = index % 3;
    const x = 14 + col * (cardWidth + gap);
    const y = 72 + row * 26;

    pdf.setFillColor(237, 246, 240);
    pdf.roundedRect(x, y, cardWidth, 21, 2, 2, "F");

    pdf.setTextColor(35, 100, 62);
    pdf.setFontSize(7);
    pdf.setFont("helvetica", "bold");
    pdf.text(item[0], x + 4, y + 7);

    pdf.setTextColor(15, 35, 23);
    pdf.setFontSize(10);
    pdf.text(formatMoney(item[1]), x + 4, y + 15);
  });

  let currentY = 132;

  pdf.setTextColor(15, 45, 27);
  pdf.setFontSize(13);
  pdf.setFont("helvetica", "bold");
  pdf.text("Current Balance Summary", 14, currentY);

  pdf.autoTable({
    startY: currentY + 5,
    head: [["CATEGORY", "BALANCE"]],
    body: [
      ["Total Balance", formatMoney(data.balances.total)],
      ...Object.keys(categories).map(key => [
        categories[key],
        formatMoney(data.balances[key])
      ])
    ],
    theme: "grid",
    headStyles: { fillColor: [21, 110, 66], textColor: 255 },
    alternateRowStyles: { fillColor: [240, 247, 242] },
    styles: { fontSize: 9, cellPadding: 4, textColor: [30, 45, 35] },
    margin: { left: 14, right: 14 }
  });

  currentY = pdf.lastAutoTable.finalY + 13;

  if (currentY > 235) {
    pdf.addPage();
    currentY = 20;
  }

  pdf.setFontSize(13);
  pdf.setTextColor(15, 45, 27);
  pdf.setFont("helvetica", "bold");
  pdf.text("Selected Period Entries", 14, currentY);

  pdf.autoTable({
    startY: currentY + 5,
    head: [["CATEGORY", "AMOUNT", "DATE"]],
    body: selectedEntries.length
      ? selectedEntries.map(entry => [
          categories[entry.category] || entry.category,
          formatMoney(entry.amount),
          entry.date
        ])
      : [["No entries in this period", "-", "-"]],
    theme: "grid",
    headStyles: { fillColor: [21, 110, 66], textColor: 255 },
    alternateRowStyles: { fillColor: [240, 247, 242] },
    styles: { fontSize: 8, cellPadding: 3.5, textColor: [30, 45, 35] },
    margin: { left: 14, right: 14 }
  });

  if (categoryChart) {
    pdf.addPage();
    pdf.setFontSize(14);
    pdf.setTextColor(15, 45, 27);
    pdf.text("Selected Period Category Chart", 14, 20);

    try {
      const image = categoryChart.canvas.toDataURL("image/png", 1);
      pdf.addImage(image, "PNG", 25, 32, 160, 95);
    } catch (error) {
      console.warn("Chart image unavailable:", error);
    }
  }

  const totalPages = pdf.getNumberOfPages();

  for (let page = 1; page <= totalPages; page++) {
    pdf.setPage(page);
    pdf.setDrawColor(21, 150, 92);
    pdf.line(14, 284, pageWidth - 14, 284);

    pdf.setFontSize(8);
    pdf.setTextColor(100, 120, 105);
    pdf.text("Money Manager Pro", 14, 290);
    pdf.text(`Page ${page} / ${totalPages}`, pageWidth - 14, 290, { align: "right" });
  }

  return pdf;
}

$("downloadPdf").addEventListener("click", () => {
  const pdf = buildPdf();
  if (!pdf) return;

  pdf.save(`Money-Manager-${$("reportPeriod").value}-Report.pdf`);
  showToast("PDF report downloaded.");
});

$("printPdf").addEventListener("click", () => {
  const pdf = buildPdf();
  if (!pdf) return;

  const blob = pdf.output("blob");
  const url = URL.createObjectURL(blob);
  const printWindow = window.open(url, "_blank");

  if (!printWindow) {
    URL.revokeObjectURL(url);
    showToast("Allow pop-ups to open the PDF.");
    return;
  }

  showToast("PDF opened. Use the PDF viewer's Print button.");
});

// RENDER ALL
function renderAll() {
  data.balances.total = Number(data.balances.savings || 0);
  saveData();
  renderBalances();
  renderHistory();
  renderCharts();

  if ($("entryDate") && !$("entryDate").value) {
    $("entryDate").value = getLocalDateString();
  }
}

renderAll();
