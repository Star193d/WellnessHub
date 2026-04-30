import { db, saveDb, getUserDoc } from '../db.js';
import Chart from 'chart.js/auto';

function timeSince(date) {
  const seconds = Math.floor((new Date() - date) / 1000);
  let interval = seconds / 31536000;
  if (interval > 1) return Math.floor(interval) + " years ago";
  interval = seconds / 2592000;
  if (interval > 1) return Math.floor(interval) + " months ago";
  interval = seconds / 86400;
  if (interval > 1) return Math.floor(interval) + " days ago";
  interval = seconds / 3600;
  if (interval > 1) return Math.floor(interval) + " hours ago";
  interval = seconds / 60;
  if (interval > 1) return Math.floor(interval) + " minutes ago";
  return Math.floor(seconds) + " seconds ago";
}

export async function renderCounsellorDashboard(container, user, navigate) {
  container.innerHTML = `
    <div class="flex-grow flex flex-col h-full gap-4 pt-4 px-4 sm:px-0">
      
      <!-- Content Grid -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 flex-grow">
        
        <!-- Left Column -->
        <div class="md:col-span-8 flex flex-col gap-6">
          
          <!-- Institution Trend Chart -->
          <div class="bg-white p-4 sm:p-6 rounded-3xl shadow-sm border border-zinc-100 flex flex-col">
            <h3 class="text-sm font-bold text-zinc-800 mb-4 flex items-center gap-2">
              <span class="text-lg">📈</span> Institution Mood Trends (Last 14 Days)
            </h3>
            <div class="w-full h-[250px] sm:h-[300px] relative">
               <canvas id="institution-trend-chart"></canvas>
            </div>
          </div>

          <!-- Alerts Feed -->
          <div class="bg-white p-4 sm:p-6 rounded-3xl shadow-sm border border-zinc-100 flex flex-col flex-grow min-h-[400px]">
            <div class="flex justify-between items-center mb-6">
              <h3 class="text-lg font-bold text-zinc-800 flex items-center gap-2">
                <span class="w-3 h-3 bg-red-500 rounded-full animate-pulse"></span>
                Active Crisis Alerts
              </h3>
              <span class="text-xs bg-red-50 text-red-600 border border-red-100 px-3 py-1 rounded-full font-bold uppercase tracking-wider" id="alert-count">0</span>
            </div>
            
            <div id="alerts-container" class="space-y-4 flex-grow overflow-y-auto pr-2">
              <div class="text-center py-12 text-zinc-400 bg-zinc-50 rounded-2xl border border-dashed border-zinc-200">Loading alerts...</div>
            </div>
          </div>
        </div>

        <!-- Right Column -->
        <div class="md:col-span-4 flex flex-col gap-6">
          
          <!-- Counsellor Details Header -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-6 shadow-sm flex items-center gap-4">
             <div class="w-12 h-12 bg-[#006837] rounded-full flex items-center justify-center text-white text-xl">⚕️</div>
             <div>
                <h2 class="text-lg font-bold text-zinc-800 leading-none mb-1" id="c-name">Counsellor</h2>
                <p class="text-xs text-zinc-400 font-medium tracking-tight">On-Duty</p>
             </div>
          </div>

          <!-- Daily Mood Distribution -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-6 shadow-sm flex flex-col">
            <h3 class="text-sm font-bold text-zinc-800 mb-4 flex items-center gap-2">
               <span class="text-lg">📊</span> Today's Distribution
            </h3>
            <div class="w-full h-[200px] relative">
               <canvas id="mood-distribution-chart"></canvas>
            </div>
          </div>

          <!-- Appointments -->
          <div class="bg-[#f8faf9] p-6 rounded-3xl shadow-sm border border-[#e6f0eb] flex-grow flex flex-col">
            <h3 class="text-sm font-bold text-zinc-800 mb-2 flex items-center gap-2">
               <span class="text-lg">📅</span> Appointments
            </h3>
            <p class="text-xs text-zinc-500 mb-4 leading-relaxed">View your upcoming scheduled appointments with students.</p>
            <div id="counsellor-appointments" class="bg-white rounded-2xl p-4 border border-zinc-100 flex-grow flex flex-col gap-2 overflow-y-auto max-h-[250px]">
              <div class="text-center py-6">
                <p class="text-xs font-semibold text-zinc-400 uppercase tracking-widest">Loading...</p>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  `;

  const userDoc = getUserDoc(user.uid);
  if (userDoc) {
    document.getElementById('c-name').innerText = `Counsellor ${userDoc.name.split(' ')[0]}`;
  }

  // Calculate Trend Chart Data (Last 14 days)
  const past14Days = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date();
    d.setHours(0,0,0,0);
    d.setDate(d.getDate() - i);
    past14Days.push(d.getTime());
  }

  const trendLabels = past14Days.map(ts => new Date(ts).toLocaleDateString('en-ZA', { month: 'short', day: 'numeric' }));
  const trendData = past14Days.map(ts => {
    const end = ts + 86400000;
    const dayLogs = db.mood_logs.filter(l => l.timestamp >= ts && l.timestamp < end);
    if(dayLogs.length === 0) return null;
    const sum = dayLogs.reduce((acc, curr) => acc + curr.score, 0);
    return (sum / dayLogs.length).toFixed(1);
  });

  const trendCtx = document.getElementById('institution-trend-chart').getContext('2d');
  new Chart(trendCtx, {
    type: 'line',
    data: {
      labels: trendLabels,
      datasets: [{
        label: 'Avg Mood Score',
        data: trendData,
        borderColor: '#0284c7', // calm blue
        backgroundColor: 'rgba(2, 132, 199, 0.1)',
        borderWidth: 2,
        tension: 0.4,
        fill: true,
        pointBackgroundColor: '#0284c7',
        pointRadius: 4,
        spanGaps: true
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 10 }
      },
      plugins: {
        legend: { display: false }
      }
    }
  });

  // Calculate Donut Chart Data (Today)
  const todayStart = new Date();
  todayStart.setHours(0,0,0,0);
  const todayLogs = db.mood_logs.filter(l => l.timestamp >= todayStart.getTime());
  
  let lowCount = 0;
  let medCount = 0;
  let highCount = 0;
  
  todayLogs.forEach(l => {
    if(l.score <= 3) lowCount++;
    else if(l.score <= 6) medCount++;
    else highCount++;
  });

  const donutCtx = document.getElementById('mood-distribution-chart').getContext('2d');
  new Chart(donutCtx, {
    type: 'doughnut',
    data: {
      labels: ['Low (1-3)', 'Medium (4-6)', 'High (7-10)'],
      datasets: [{
        data: [lowCount, medCount, highCount],
        backgroundColor: ['#ef4444', '#f97316', '#22c55e'],
        borderWidth: 0
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { position: 'right', labels: { boxWidth: 12, font: { size: 10 } } }
      }
    }
  });

  // Real-time alerts
  function renderAlerts() {
    const alertsContainer = document.getElementById('alerts-container');
    const alerts = db.crisis_alerts.filter(a => a.status === 'open').sort((a, b) => b.flagged_at - a.flagged_at);
    
    document.getElementById('alert-count').innerText = alerts.length;

    if (alerts.length === 0) {
      alertsContainer.innerHTML = '<div class="text-center py-8 text-gray-500 bg-gray-50 rounded-lg">No active alerts. Good job!</div>';
      return;
    }

    let html = '';
    
    for (const data of alerts) {
      // Find latest log for student to get score/emoji
      const studentLogs = db.mood_logs.filter(l => l.uid === data.uid).sort((a,b) => b.timestamp - a.timestamp);
      
      let lastScore = '?';
      let lastEmoji = '❓';
      if(studentLogs.length > 0) {
         lastScore = studentLogs[0].score;
         lastEmoji = studentLogs[0].emoji;
      }
      
      const studentIdExcerpt = "Student #" + data.uid.substring(data.uid.length - 4);
      const timeStr = timeSince(new Date(data.flagged_at));
      const alertId = data.flagged_at; // we use flagged_at as id since we don't have unique doc ids

      html += `
        <div class="border-l-4 border-red-500 bg-red-50 p-4 rounded-r-xl relative transition-all hover:bg-red-100 flex flex-col sm:flex-row justify-between sm:items-center gap-3">
          <div>
            <div class="flex items-center gap-2 mb-1">
              <h4 class="font-bold text-gray-900">${studentIdExcerpt}</h4>
              <span class="text-[10px] bg-red-200 text-red-800 px-2 py-0.5 rounded-sm font-bold uppercase tracking-wider">${timeStr}</span>
            </div>
            <p class="text-xs font-bold text-zinc-600 mb-1">Last Log: ${lastEmoji} (Score: ${lastScore})</p>
            <p class="text-sm text-gray-700">Triggered risk engine: Critical mood levels reported.</p>
          </div>
          <button data-id="${alertId}" class="resolve-btn text-sm bg-white text-red-600 border border-red-200 px-4 py-2 rounded-xl hover:bg-red-600 hover:text-white transition font-bold shadow-sm whitespace-nowrap">
            Resolve Alert
          </button>
        </div>
      `;
    }

    alertsContainer.innerHTML = html;

    // Attach event listeners to newly rendered buttons
    document.querySelectorAll('.resolve-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = parseInt(e.target.dataset.id);
        const btnElem = e.target;
        btnElem.innerText = 'Resolving...';
        btnElem.disabled = true;
        try {
          const alertToUpdate = db.crisis_alerts.find(a =>a.flagged_at === id);
          if (alertToUpdate) {
             alertToUpdate.status = 'resolved';
             saveDb('crisis_alerts');
          }
          renderAlerts();
        } catch (error) {
          console.error(error);
          btnElem.innerText = 'Resolve Alert';
          btnElem.disabled = false;
        }
      });
    });
  }
  
  renderAlerts();

  // Render Appointments for Counsellor
  function renderAppointments() {
    const aptContainer = document.getElementById('counsellor-appointments');
    const myAppointments = db.appointments
      .filter(a => a.counsellorId === user.uid && new Date(a.date) >= new Date(new Date().setHours(0,0,0,0)))
      .sort((a, b) => new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time));
    
    if (myAppointments.length > 0) {
      aptContainer.innerHTML = myAppointments.map(apt => {
        const student = db.users.find(u => u.uid === apt.studentId);
        const sName = student ? student.name : 'Unknown Student';
        return `
          <div class="bg-zinc-50 border border-zinc-100 rounded-xl p-3 flex justify-between items-center">
            <div>
              <p class="text-sm font-bold text-zinc-800">${sName}</p>
              <p class="text-xs text-zinc-500">${new Date(apt.date).toLocaleDateString()} at ${apt.time}</p>
            </div>
            <span class="text-[10px] font-black text-[#006837] bg-[#e6f0eb] px-2 py-1 rounded-md border border-[#d0e2d8] uppercase tracking-widest shadow-sm">Scheduled</span>
          </div>
        `;
      }).join('');
    } else {
      aptContainer.innerHTML = `
        <div class="text-center py-8">
          <p class="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">No scheduled appointments today.</p>
        </div>
      `;
    }
  }
  
  renderAppointments();
}
