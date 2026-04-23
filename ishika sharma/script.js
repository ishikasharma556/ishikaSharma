/* ============================================================
   SCRIPT.JS — Customer Churn Dashboard
   Author: Nakul Sharma
   ============================================================ */

// ─── Helper: random int between min and max (inclusive) ───
function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// ─── Helper: pick random item from array ───
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

// ============================================================
// 1. GENERATE DUMMY DATASET (200 records)
// ============================================================
const contractTypes = ['Month-to-month', 'One year', 'Two year'];
const internetTypes = ['Fiber optic', 'DSL', 'None'];
const genders = ['Male', 'Female'];

function generateDataset(n = 200) {
  const data = [];
  for (let i = 1; i <= n; i++) {
    const contract = pick(contractTypes);
    const internet = pick(internetTypes);
    const tenure = randInt(1, 72);
    const monthlyCharges = internet === 'None'
      ? parseFloat((randInt(18, 35) + Math.random()).toFixed(2))
      : internet === 'DSL'
        ? parseFloat((randInt(25, 70) + Math.random()).toFixed(2))
        : parseFloat((randInt(55, 110) + Math.random()).toFixed(2));

    // Churn probability depends on contract, tenure, and charges
    let churnProb = 0.15; // base
    if (contract === 'Month-to-month') churnProb += 0.2;
    if (tenure < 12) churnProb += 0.15;
    if (monthlyCharges > 70) churnProb += 0.12;
    if (internet === 'Fiber optic') churnProb += 0.08;
    // cap it
    churnProb = Math.min(churnProb, 0.85);

    const churn = Math.random() < churnProb ? 'Yes' : 'No';

    data.push({
      CustomerID: `CUST-${String(i).padStart(4, '0')}`,
      Age: randInt(18, 72),
      Gender: pick(genders),
      Tenure: tenure,
      MonthlyCharges: monthlyCharges,
      ContractType: contract,
      InternetService: internet,
      Churn: churn,
    });
  }
  return data;
}

const fullDataset = generateDataset(200);

// ============================================================
// 2. POPULATE TABLE
// ============================================================
const tbody = document.querySelector('#dataTable tbody');
let showingRows = 15;

function renderTable(data, limit) {
  tbody.innerHTML = '';
  const rows = data.slice(0, limit);
  rows.forEach(d => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${d.CustomerID}</td>
      <td>${d.Age}</td>
      <td>${d.Gender}</td>
      <td>${d.Tenure}</td>
      <td>$${d.MonthlyCharges.toFixed(2)}</td>
      <td>${d.ContractType}</td>
      <td>${d.InternetService}</td>
      <td><span class="badge ${d.Churn === 'Yes' ? 'badge-yes' : 'badge-no'}">${d.Churn}</span></td>
    `;
    tbody.appendChild(tr);
  });
}

renderTable(fullDataset, showingRows);

// "Show more" button
const showMoreBtn = document.getElementById('showMoreBtn');
showMoreBtn.addEventListener('click', () => {
  showingRows += 15;
  if (showingRows >= fullDataset.length) showingRows = fullDataset.length;
  renderTable(fullDataset, showingRows);
  if (showingRows >= fullDataset.length) {
    showMoreBtn.textContent = 'All rows shown ✓';
    showMoreBtn.disabled = true;
  }
});

// ============================================================
// 3. FILTERS & FILTERED DATA
// ============================================================
const filterContract = document.getElementById('filterContract');
const filterInternet = document.getElementById('filterInternet');
const filterGender = document.getElementById('filterGender');
const resetBtn = document.getElementById('resetFilters');

function getFilteredData() {
  return fullDataset.filter(d => {
    const cMatch = filterContract.value === 'All' || d.ContractType === filterContract.value;
    const iMatch = filterInternet.value === 'All' || d.InternetService === filterInternet.value;
    const gMatch = filterGender.value === 'All' || d.Gender === filterGender.value;
    return cMatch && iMatch && gMatch;
  });
}

function updateAll() {
  const data = getFilteredData();
  updateKPIs(data);
  updateCharts(data);
}

filterContract.addEventListener('change', updateAll);
filterInternet.addEventListener('change', updateAll);
filterGender.addEventListener('change', updateAll);
resetBtn.addEventListener('click', () => {
  filterContract.value = 'All';
  filterInternet.value = 'All';
  filterGender.value = 'All';
  updateAll();
});

// ============================================================
// 4. KPI CARDS
// ============================================================
function updateKPIs(data) {
  const total = data.length;
  const churned = data.filter(d => d.Churn === 'Yes').length;
  const rate = total > 0 ? ((churned / total) * 100).toFixed(1) : '0.0';
  const avgCharges = total > 0
    ? (data.reduce((s, d) => s + d.MonthlyCharges, 0) / total).toFixed(1)
    : '0.0';

  document.getElementById('kpiTotal').textContent = total;
  document.getElementById('kpiChurned').textContent = churned;
  document.getElementById('kpiRate').textContent = rate + '%';
  document.getElementById('kpiAvgCharges').textContent = '$' + avgCharges;
}

updateKPIs(fullDataset);

// ============================================================
// 5. CHART.JS SETUP
// ============================================================

// -- shared defaults
Chart.defaults.color = '#9a9db8';
Chart.defaults.font.family = "'Inter', sans-serif";
Chart.defaults.font.size = 12;
Chart.defaults.plugins.legend.labels.padding = 16;
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.tooltip.backgroundColor = 'rgba(16, 20, 42, .92)';
Chart.defaults.plugins.tooltip.titleFont = { family: "'Poppins', sans-serif", weight: '600' };
Chart.defaults.plugins.tooltip.padding = 12;
Chart.defaults.plugins.tooltip.cornerRadius = 10;
Chart.defaults.plugins.tooltip.borderColor = 'rgba(108,99,255,.3)';
Chart.defaults.plugins.tooltip.borderWidth = 1;

const purple = 'rgba(108, 99, 255, .8)';
const purpleLight = 'rgba(167, 139, 250, .7)';
const blue = 'rgba(56, 189, 248, .8)';
const red = 'rgba(248, 113, 113, .8)';
const green = 'rgba(74, 222, 128, .8)';

// ─── PIE CHART ───
const ctxPie = document.getElementById('chartPie').getContext('2d');
const chartPie = new Chart(ctxPie, {
  type: 'doughnut',
  data: {
    labels: ['Retained', 'Churned'],
    datasets: [{
      data: [0, 0],
      backgroundColor: [purple, red],
      borderColor: 'transparent',
      borderWidth: 0,
      hoverOffset: 8,
    }],
  },
  options: {
    cutout: '62%',
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: { position: 'bottom' },
    },
    animation: { animateRotate: true, duration: 900 },
  },
});

// ─── BAR CHART — Monthly Charges vs Churn ───
const ctxBar = document.getElementById('chartBar').getContext('2d');
const chartBar = new Chart(ctxBar, {
  type: 'bar',
  data: {
    labels: [],
    datasets: [
      { label: 'Retained', data: [], backgroundColor: purple, borderRadius: 6 },
      { label: 'Churned', data: [], backgroundColor: red, borderRadius: 6 },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: { grid: { display: false }, stacked: false },
      y: { grid: { color: 'rgba(255,255,255,.04)' }, beginAtZero: true },
    },
    plugins: { legend: { position: 'bottom' } },
    animation: { duration: 800 },
  },
});

// ─── LINE CHART — Tenure vs Churn Rate ───
const ctxLine = document.getElementById('chartLine').getContext('2d');
const chartLine = new Chart(ctxLine, {
  type: 'line',
  data: {
    labels: [],
    datasets: [{
      label: 'Churn Rate %',
      data: [],
      borderColor: purpleLight,
      backgroundColor: 'rgba(167, 139, 250, .1)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: purpleLight,
      pointBorderColor: '#fff',
      pointBorderWidth: 1,
      pointHoverRadius: 7,
    }],
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: { grid: { display: false } },
      y: { grid: { color: 'rgba(255,255,255,.04)' }, beginAtZero: true, max: 100 },
    },
    plugins: { legend: { position: 'bottom' } },
    animation: { duration: 800 },
  },
});

// ─── STACKED BAR — Contract Type vs Churn ───
const ctxStacked = document.getElementById('chartStacked').getContext('2d');
const chartStacked = new Chart(ctxStacked, {
  type: 'bar',
  data: {
    labels: contractTypes,
    datasets: [
      { label: 'Retained', data: [0, 0, 0], backgroundColor: blue, borderRadius: 6 },
      { label: 'Churned', data: [0, 0, 0], backgroundColor: red, borderRadius: 6 },
    ],
  },
  options: {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: { grid: { display: false }, stacked: true },
      y: { grid: { color: 'rgba(255,255,255,.04)' }, stacked: true, beginAtZero: true },
    },
    plugins: { legend: { position: 'bottom' } },
    animation: { duration: 800 },
  },
});

// ============================================================
// 6. UPDATE CHARTS WITH DATA
// ============================================================
function updateCharts(data) {
  // -- Pie
  const churned = data.filter(d => d.Churn === 'Yes').length;
  const retained = data.length - churned;
  chartPie.data.datasets[0].data = [retained, churned];
  chartPie.update();

  // -- Bar: Monthly Charges buckets
  const buckets = ['$0–30', '$30–50', '$50–70', '$70–90', '$90+'];
  const bucketRanges = [[0, 30], [30, 50], [50, 70], [70, 90], [90, Infinity]];
  const retainedCounts = new Array(5).fill(0);
  const churnedCounts = new Array(5).fill(0);

  data.forEach(d => {
    for (let i = 0; i < bucketRanges.length; i++) {
      if (d.MonthlyCharges >= bucketRanges[i][0] && d.MonthlyCharges < bucketRanges[i][1]) {
        if (d.Churn === 'Yes') churnedCounts[i]++;
        else retainedCounts[i]++;
        break;
      }
    }
  });

  chartBar.data.labels = buckets;
  chartBar.data.datasets[0].data = retainedCounts;
  chartBar.data.datasets[1].data = churnedCounts;
  chartBar.update();

  // -- Line: Tenure groups → churn rate
  const tenureLabels = ['0–6mo', '7–12mo', '13–24mo', '25–36mo', '37–48mo', '49–60mo', '61–72mo'];
  const tenureRanges = [[0, 6], [7, 12], [13, 24], [25, 36], [37, 48], [49, 60], [61, 72]];
  const tenureRates = tenureRanges.map(([lo, hi]) => {
    const group = data.filter(d => d.Tenure >= lo && d.Tenure <= hi);
    if (group.length === 0) return 0;
    return parseFloat(((group.filter(d => d.Churn === 'Yes').length / group.length) * 100).toFixed(1));
  });

  chartLine.data.labels = tenureLabels;
  chartLine.data.datasets[0].data = tenureRates;
  chartLine.update();

  // -- Stacked: Contract type
  const contractRetained = contractTypes.map(c =>
    data.filter(d => d.ContractType === c && d.Churn === 'No').length
  );
  const contractChurned = contractTypes.map(c =>
    data.filter(d => d.ContractType === c && d.Churn === 'Yes').length
  );

  chartStacked.data.datasets[0].data = contractRetained;
  chartStacked.data.datasets[1].data = contractChurned;
  chartStacked.update();
}

// initial render
updateCharts(fullDataset);

// ============================================================
// 7. SCROLL ANIMATIONS (Intersection Observer)
// ============================================================
const fadeEls = document.querySelectorAll('.fade-up');

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target); // animate once
      }
    });
  },
  { threshold: 0.15 }
);

fadeEls.forEach(el => observer.observe(el));

// ============================================================
// 8. MOBILE NAV TOGGLE
// ============================================================
const navToggle = document.getElementById('navToggle');
const navLinks = document.querySelector('.nav-links');

navToggle.addEventListener('click', () => {
  navLinks.classList.toggle('open');
});

// close on link click
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
  });
});

// ============================================================
// 9. DRAGGABLE FLOATING CARDS (optional anti-gravity feel)
// ============================================================
document.querySelectorAll('.float-card').forEach(card => {
  let isDragging = false;
  let startX, startY, origX, origY;

  card.style.position = 'relative';
  card.style.cursor = 'grab';

  card.addEventListener('mousedown', (e) => {
    isDragging = true;
    card.style.cursor = 'grabbing';
    card.style.animation = 'none'; // pause float
    startX = e.clientX;
    startY = e.clientY;
    origX = parseInt(card.style.left || 0);
    origY = parseInt(card.style.top || 0);
    e.preventDefault();
  });

  document.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    card.style.left = origX + dx + 'px';
    card.style.top = origY + dy + 'px';
  });

  document.addEventListener('mouseup', () => {
    if (isDragging) {
      isDragging = false;
      card.style.cursor = 'grab';
      // spring back
      card.style.transition = 'left .5s ease, top .5s ease';
      card.style.left = '0px';
      card.style.top = '0px';
      setTimeout(() => {
        card.style.transition = '';
        card.style.animation = ''; // resume float
      }, 600);
    }
  });
});

// ============================================================
// 10. SMOOTH CTA SCROLL
// ============================================================
document.getElementById('ctaBtn').addEventListener('click', (e) => {
  e.preventDefault();
  document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
});

console.log('🚀 ChurnLens Dashboard loaded — dataset has', fullDataset.length, 'records.');
