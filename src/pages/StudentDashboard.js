import { db, saveDb, getUserDoc } from '../db.js';
import Chart from 'chart.js/auto';
import CryptoJS from 'crypto-js';
import { openPaymentModal } from './Payment.js';

// Secret key for AES encryption
function getDerivationKey(uid) {
  return uid + "_secret_salt_for_demo"; // Very simplified for demo
}

const bannedWords = ['kill', 'hurt', 'harm', 'attack', 'abuse', 'suicide', 'die', 'blood', 'weapon', 'threat', 'rape', 'assault'];

function hasViolentLanguage(text) {
  const lowerText = text.toLowerCase();
  return bannedWords.some(word => lowerText.includes(word));
}

export async function renderStudentDashboard(container, user, navigate) {
  const dailyQuotes = {
    0: "Be gentle with yourself. You're doing the best you can.",
    1: "A new week is a chance to change your path.",
    2: "Focus on one positive thing today.",
    3: "You've made it to the middle of the week. Take a breath.",
    4: "Keep going. Your future self will thank you.",
    5: "Celebrate the small wins. They matter.",
    6: "Rest. Recharge. You deserve it."
  };

  function getDailyQuote() {
    return dailyQuotes[new Date().getDay()];
  }

  container.innerHTML = `
    <div class="flex-grow flex flex-col h-full gap-4 pb-10 sm:pb-0 pt-4 px-4 sm:px-0">
      
      <!-- Greeting (needed for reference) -->
      <h1 id="dash-greeting" class="text-2xl font-black text-zinc-800 mb-2">Welcome!</h1>
      
      <!-- Content Grid -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 flex-grow">
        
        <!-- Left Column -->
        <div class="md:col-span-8 flex flex-col gap-6">
          
          <!-- Chart -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-4 sm:p-6 shadow-sm flex flex-col min-h-[350px]">
            <div class="flex flex-col sm:flex-row justify-between sm:items-center mb-4 gap-2">
               <h2 class="text-lg font-bold text-zinc-800">Your Mood Journey <span class="text-zinc-400 font-normal text-sm ml-2">All Time</span></h2>
               <span id="streak-counter-badge" class="px-3 py-1 bg-[#e6f0eb] text-[#006837] text-xs font-semibold rounded-full flex items-center w-max gap-1">🔥 <span id="streak-counter">0</span> Days Streak</span>
            </div>
            <div class="flex-grow flex items-center justify-center relative w-full h-[250px] sm:h-auto overflow-hidden">
               <canvas id="moodChart" class="w-full h-full object-contain"></canvas>
            </div>
          </div>

          <!-- Private Journal -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-4 sm:p-6 shadow-sm">
            <div class="flex justify-between items-center mb-3">
              <h2 class="text-sm font-bold flex items-center gap-2">
                <span class="text-lg">📓</span> Private Journal
              </h2>
              <span class="text-[10px] text-zinc-400 font-bold uppercase tracking-tight">Encrypted</span>
            </div>
            
            <form id="journal-form" class="mb-4">
              <textarea id="journal-entry" rows="3" 
                class="w-full px-4 py-3 border border-zinc-100 rounded-2xl focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition resize-none bg-zinc-50 mb-3 text-sm placeholder:text-zinc-400"
                placeholder="Write your thoughts here..."></textarea>
              <button type="submit" class="w-full py-3 text-xs font-bold text-[#006837] bg-[#e6f0eb] rounded-xl hover:bg-[#d0e2d8] transition">
                Write New Entry
              </button>
            </form>

            <div id="journal-history" class="space-y-3 max-h-60 overflow-y-auto pr-2">
              <div class="text-center text-sm text-gray-400 py-4">Loading entries...</div>
            </div>
          </div>

          <!-- Community Wall Section -->
          <div class="bg-[#f0fdf4] border border-[#dcfce7] rounded-3xl p-4 sm:p-6 shadow-sm">
            <h2 class="text-sm font-bold flex items-center gap-2 mb-4 text-[#166534]">
              <span class="text-lg">🌍</span> Community Wall
            </h2>
            <div id="community-wall" class="space-y-4 max-h-60 overflow-y-auto pr-2">
              <div class="text-center text-sm text-[#15803d] py-4">Loading expressions...</div>
            </div>
          </div>

        </div>

        <!-- Right Column -->
        <div class="md:col-span-4 flex flex-col gap-6">
          
          <!-- Live Motivational Sidebar Card -->
          <div class="bg-gradient-to-br from-[#006837] to-[#047857] rounded-3xl p-6 shadow-lg text-white flex flex-col relative overflow-hidden">
             <div class="absolute -top-4 -right-4 text-7xl opacity-10">❞</div>
             <p class="text-[10px] font-bold uppercase tracking-widest text-green-200 mb-3">Daily Motivation</p>
             <p id="dash-motivational-quote" class="text-lg font-medium leading-snug drop-shadow-sm mb-2">
               ${getDailyQuote()}
             </p>
          </div>
          
          <!-- Need to Talk / Resources -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-6 shadow-sm text-zinc-800 flex flex-col justify-between">
            <div class="mb-4">
              <h2 class="text-lg font-bold mb-1">Need to talk?</h2>
              <p class="text-zinc-500 text-xs">Book a 1-on-1 session or access self-help materials.</p>
            </div>
            <div class="space-y-3">
              <button id="book-session-btn" class="w-full py-3 bg-[#006837] text-white font-bold rounded-xl hover:bg-[#00522c] shadow-md transition text-sm">
                Book Session
              </button>
              <button onclick="document.getElementById('nav-resources').click()" class="w-full py-3 border border-zinc-200 text-zinc-600 font-bold rounded-xl hover:bg-zinc-50 transition text-sm">
                View Resources
              </button>
            </div>
          </div>

          <!-- Appointments -->
          <div class="bg-white border border-zinc-100 rounded-3xl p-6 shadow-sm flex flex-col justify-center">
             <div class="text-xs font-bold mb-3 flex items-center justify-between">
                <span>Upcoming Session</span>
                <span class="text-[10px] text-zinc-400 uppercase">Appointments</span>
             </div>
             <div id="student-appointment" class="text-sm font-medium text-zinc-600 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
               No upcoming sessions.
             </div>
          </div>

          <!-- Achievements -->
          <div class="bg-white border border-zinc-100 rounded-3xl px-6 py-4 shadow-sm flex flex-col justify-center">
             <div class="text-xs font-bold mb-3 flex items-center justify-between">
                <span>Achievements</span>
                <span class="text-[10px] text-zinc-400 uppercase">Badges</span>
             </div>
             <div id="badges-container" class="flex flex-wrap gap-2">
               <!-- Rendered via JS -->
             </div>
          </div>

          <!-- Help & Emergency -->
          <div class="bg-[#fff5f5] border border-red-100 rounded-3xl p-6 shadow-sm flex items-center gap-4">
             <div class="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center text-xl flex-shrink-0">🆘</div>
             <div class="flex-grow">
                <p class="text-xs font-black text-red-600 uppercase tracking-tighter mb-[2px]">SADAG Crisis Line</p>
                <p class="text-sm font-bold text-red-800">0800 456 789</p>
             </div>
             <button onclick="window.open('tel:0800456789')" class="bg-red-600 text-white px-3 py-2 rounded-xl text-[10px] font-black uppercase hover:bg-red-700 transition">
                Help
             </button>
          </div>

        </div>
      </div>

    </div>

    <!-- Booking Modal -->
    <div id="booking-modal" class="fixed inset-0 bg-zinc-900 bg-opacity-80 hidden flex items-center justify-center p-4 z-50">
      <div class="bg-white p-8 rounded-3xl shadow-2xl w-full max-w-md relative">
        <button id="close-booking-modal" class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-800 text-xl font-bold bg-zinc-100 rounded-full">&times;</button>
        <h3 class="text-xl font-bold text-zinc-900 mb-6">Book a Counselling Session</h3>
        <form id="booking-form" class="space-y-4">
          <div>
            <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Select Counsellor</label>
            <select id="counsellor-select" required class="w-full px-5 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition appearance-none cursor-pointer">
              <option value="" disabled selected>Choose a counsellor</option>
            </select>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Date</label>
              <input type="date" id="booking-date" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition" min="${new Date().toISOString().split('T')[0]}">
            </div>
            <div>
              <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Time</label>
              <select id="booking-time" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition appearance-none cursor-pointer">
                <option value="09:00">09:00 AM</option>
                <option value="10:00">10:00 AM</option>
                <option value="11:00">11:00 AM</option>
                <option value="13:00">01:00 PM</option>
                <option value="14:00">02:00 PM</option>
                <option value="15:00">03:00 PM</option>
              </select>
            </div>
          </div>
          <button type="submit" class="w-full bg-[#006837] hover:bg-[#00522c] text-white font-bold py-4 px-4 rounded-2xl transition shadow-xl mt-6">
            Continue to Payment
          </button>
        </form>
      </div>
    </div>
  `;

  // Start polling for motivational quote
  const quoteInterval = setInterval(() => {
    const el = document.getElementById('dash-motivational-quote');
    if (el) {
      el.textContent = getDailyQuote();
    } else {
      clearInterval(quoteInterval);
    }
  }, 60000);

  // Fetch user data for name & streak
  const userDoc = getUserDoc(user.uid);
  if (userDoc) {
    const greetingEl = document.getElementById('dash-greeting');
    if(greetingEl) greetingEl.innerText = `Welcome back, ${userDoc.name.split(' ')[0]}!`;
    
    const streakEl = document.getElementById('streak-counter');
    if(streakEl) streakEl.innerText = userDoc.streak_count || 0;
    
    // Badges logic based on streaks
    const badgesContainer = document.getElementById('badges-container');
    const badges = [];
    const streak = userDoc.streak_count || 0;
    if (streak >= 3) badges.push({ name: '3-Day Starter', icon: '🌱' });
    if (streak >= 7) badges.push({ name: '1-Week Warrior', icon: '🌿' });
    if (streak >= 30) badges.push({ name: 'Monthly Master', icon: '🌳' });
    
    if (badges.length === 0) {
      badgesContainer.innerHTML = '<span class="text-xs text-gray-500">Check in 3 days in a row to earn your first badge!</span>';
    } else {
      badgesContainer.innerHTML = badges.map(b => `
        <div class="bg-gray-50 border border-gray-200 rounded-lg py-1 px-2 flex items-center gap-1.5" title="${b.name}">
          <span class="text-lg">${b.icon}</span>
          <span class="text-[10px] font-bold text-gray-700">${b.name}</span>
        </div>
      `).join('');
    }
  }

  // Render Chart for ALL check-ins
  const allLogs = db.mood_logs
    .filter(l => l.uid === user.uid)
    .sort((a, b) => a.timestamp - b.timestamp); // ascending for chart
  
  const labels = [];
  const dataPoints = [];
  const emojis = [];
  const notes = [];
  
  allLogs.forEach((data) => {
    labels.push(new Date(data.timestamp).toLocaleString('en-ZA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
    dataPoints.push(data.score);
    emojis.push(data.emoji);
    notes.push(data.note || 'No note');
  });

  const ctx = document.getElementById('moodChart').getContext('2d');
  new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Mood Score',
        data: dataPoints,
        segment: {
          borderColor: ctx => {
            const val = ctx.p1.parsed.y;
            return val < 4 ? '#ef4444' : val < 7 ? '#f97316' : '#22c55e';
          }
        },
        borderWidth: 3,
        tension: 0.3,
        pointBackgroundColor: (context) => {
          const val = context.raw;
          return val < 4 ? '#ef4444' : val < 7 ? '#f97316' : '#22c55e';
        },
        pointRadius: 5,
        pointHoverRadius: 7
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { beginAtZero: true, max: 10, grid: { color: '#f4f4f5' } },
        x: { grid: { display: false } }
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: function(context) {
              const idx = context.dataIndex;
              return `${emojis[idx]} Score: ${context.parsed.y}`;
            },
            afterLabel: function(context) {
              const idx = context.dataIndex;
              return `Note: ${notes[idx]}`;
            }
          }
        }
      }
    }
  });

  // Journal Logic (Encrypted)
  const secretKey = getDerivationKey(user.uid);
  
  const journalForm = document.getElementById('journal-form');
  journalForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const entry = document.getElementById('journal-entry').value;
    if (!entry.trim()) return;

    const btn = journalForm.querySelector('button');
    btn.innerText = 'Saving...';
    
    // Encrypt client-side
    const iv = CryptoJS.lib.WordArray.random(128/8).toString();
    const encrypted = CryptoJS.AES.encrypt(entry, secretKey).toString();

    try {
      db.journals.push({
        id: Date.now().toString(),
        uid: user.uid,
        encrypted_content: encrypted,
        iv: iv,
        timestamp: Date.now()
      });
      saveDb('journals');
      document.getElementById('journal-entry').value = '';
      renderJournals();
    } catch (error) {
      console.error(error);
      alert('Failed to save journal entry.');
    }
    btn.innerText = 'Write New Entry';
  });

  // Share anonymously logic
  window.shareAnonymously = function(content) {
    if (hasViolentLanguage(content)) {
      alert("Your post contains restricted language and cannot be published.");
      return;
    }
    db.public_posts.push({
      id: Date.now().toString(),
      content: content,
      timestamp: Date.now(),
      flagged: false,
      likes: 0
    });
    saveDb('public_posts');
    alert("Published anonymously! ✨");
    renderCommunityWall();
  };

  // Real-time Journal Feed
  function renderJournals() {
    const histContainer = document.getElementById('journal-history');
    const userJournals = db.journals
      .filter(j => j.uid === user.uid)
      .sort((a, b) => b.timestamp - a.timestamp);
      
    if (userJournals.length === 0) {
      histContainer.innerHTML = '<div class="text-sm text-gray-500 italic py-2">No entries yet. Start writing above.</div>';
      return;
    }

    let html = '';
    userJournals.forEach(data => {
      let decrypted = '[Decryption Failed]';
      try {
        const bytes  = CryptoJS.AES.decrypt(data.encrypted_content, secretKey);
        decrypted = bytes.toString(CryptoJS.enc.Utf8);
      } catch(e) {}
      
      const date = new Date(data.timestamp).toLocaleString('en-ZA', { dateStyle: 'medium', timeStyle: 'short'});
      const safeContent = decrypted.replace(/'/g, "\\'").replace(/"/g, "&quot;");
      
      html += `
        <div class="bg-zinc-50 p-4 rounded-xl border border-zinc-100 flex flex-col gap-2">
          <div class="text-[10px] uppercase font-bold text-zinc-400 flex items-center justify-between">
            <span>${date}</span>
            <span title="End-to-End Encrypted">🔒 Encrypted</span>
          </div>
          <p class="text-sm text-zinc-700 whitespace-pre-wrap">${decrypted}</p>
          <div class="flex justify-end mt-1">
             <button onclick="shareAnonymously('${safeContent}')" class="text-[10px] font-bold text-[#006837] hover:underline flex items-center gap-1">
                <span>🌍</span> Share Anonymously
             </button>
          </div>
        </div>
      `;
    });
    histContainer.innerHTML = html;
  }
  
  renderJournals();

  // Community Wall renderer
  function renderCommunityWall() {
    const wallContainer = document.getElementById('community-wall');
    const posts = db.public_posts.sort((a,b) => b.timestamp - a.timestamp).slice(0, 5); // show recent 5
    if (posts.length === 0) {
       wallContainer.innerHTML = '<div class="text-sm text-[#15803d]/70 italic py-2">No anonymous posts yet. Be the first to share.</div>';
       return;
    }
    
    wallContainer.innerHTML = posts.map(post => {
       const date = new Date(post.timestamp).toLocaleString('en-ZA', { dateStyle: 'medium' });
       return `
         <div class="bg-white p-3 rounded-xl border border-[#dcfce7] shadow-sm">
            <p class="text-sm text-zinc-700 whitespace-pre-wrap mb-2">"${post.content}"</p>
            <p class="text-[10px] font-bold text-zinc-400 uppercase">Anonymous &bull; ${date}</p>
         </div>
       `;
    }).join('');
  }

  renderCommunityWall();

  // Load Counsellors
  const counsellorSelect = document.getElementById('counsellor-select');
  const counsellors = db.users.filter(u => u.role === 'counsellor');
  counsellors.forEach(c => {
    const option = document.createElement('option');
    option.value = c.uid;
    option.textContent = c.name;
    counsellorSelect.appendChild(option);
  });

  // Render Upcoming Appointments
  function renderAppointments() {
    const aptContainer = document.getElementById('student-appointment');
    const userAppointments = db.appointments
      .filter(a => a.studentId === user.uid && new Date(a.date) >= new Date(new Date().setHours(0,0,0,0)))
      .sort((a, b) => new Date(a.date + 'T' + a.time) - new Date(b.date + 'T' + b.time));
    
    if (userAppointments.length > 0) {
      const nextApt = userAppointments[0];
      const c = db.users.find(u => u.uid === nextApt.counsellorId);
      const cName = c ? c.name : 'Unknown';
      aptContainer.innerHTML = `
        <div class="flex justify-between items-center">
          <div>
            <p class="text-zinc-800 font-bold">${cName}</p>
            <p class="text-xs text-zinc-500">${new Date(nextApt.date).toLocaleDateString()} at ${nextApt.time}</p>
          </div>
          <span class="text-2xl">⏳</span>
        </div>
      `;
    } else {
      aptContainer.innerHTML = 'No upcoming sessions.';
    }
  }

  renderAppointments();

  // Book session
  const bookingModal = document.getElementById('booking-modal');
  document.getElementById('book-session-btn').addEventListener('click', () => {
    bookingModal.classList.remove('hidden');
  });
  
  document.getElementById('close-booking-modal').addEventListener('click', () => {
    bookingModal.classList.add('hidden');
  });

  document.getElementById('booking-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const counsellorId = counsellorSelect.value;
    const date = document.getElementById('booking-date').value;
    const time = document.getElementById('booking-time').value;
    
    const counsellorName = counsellorSelect.options[counsellorSelect.selectedIndex].text;

    // Open Payment Modal
    bookingModal.classList.add('hidden');
    openPaymentModal(counsellorName, date, time, () => {
       // Success Callback
       db.appointments.push({
         id: Date.now().toString(),
         studentId: user.uid,
         counsellorId,
         date,
         time,
         status: 'scheduled'
       });
       saveDb('appointments');
       renderAppointments();
    });
  });
}
