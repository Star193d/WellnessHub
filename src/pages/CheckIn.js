import { authState, db, saveDb, getUserDoc } from '../db.js';

export async function renderCheckIn(container, navigate) {
  // Fetch user data
  const user = authState.currentUser;
  let userName = 'Student';
  if (user) {
    const userDoc = getUserDoc(user.uid);
    if (userDoc) {
      userName = userDoc.name.split(' ')[0] || 'Student';
    }
  }

  const dailyNotes = {
    0: "Tomorrow is a new beginning. Tonight, just breathe. 🌙",
    1: "Every new week is a fresh start. You've got this. 💚",
    2: "Small steps every day lead to big changes. Keep going.",
    3: "You are halfway through the week. Breathe. You're doing well.",
    4: "Almost there. Your strength is greater than your struggle.",
    5: "You made it through the week. Be proud of yourself today.",
    6: "Rest is productive too. Take care of yourself this weekend.",
  };

  function getDailyNote() {
    return dailyNotes[new Date().getDay()];
  }

  container.innerHTML = `
    <div class="bg-[#006837] sm:p-8 p-6 rounded-[2rem] shadow-lg w-full max-w-lg relative text-white mx-auto mt-6 sm:mt-10 overflow-hidden">
      <div class="absolute top-[-10%] right-[-10%] w-32 h-32 bg-white opacity-10 rounded-full blur-2xl"></div>
      
      <div class="text-center mb-6 relative z-10">
        <h2 class="text-2xl sm:text-3xl font-black mb-2 tracking-tight leading-tight">Hey ${userName}, how are you feeling today? 🌿</h2>
        <p class="text-green-100/90 text-xs sm:text-sm font-medium">This is your safe space — no judgment here.</p>
        <div id="motivational-note" class="mt-4 bg-white/10 px-4 py-3 rounded-2xl text-xs sm:text-sm font-bold text-white shadow-inner">
          ${getDailyNote()}
        </div>
      </div>
      
      <form id="checkin-form" class="space-y-6 sm:space-y-8 relative z-10 w-full">
        <!-- Emojis -->
        <div class="flex flex-wrap justify-center sm:justify-between items-center bg-white/10 p-4 sm:p-5 rounded-[1.5rem] sm:rounded-[2rem] gap-2 sm:gap-0" id="emoji-container">
          <button type="button" data-score="1" class="text-3xl sm:text-4xl hover:scale-110 transition transform emoji-btn opacity-50">😢</button>
          <button type="button" data-score="3" class="text-3xl sm:text-4xl hover:scale-110 transition transform emoji-btn opacity-50">😔</button>
          <button type="button" data-score="5" class="text-3xl sm:text-4xl hover:scale-110 transition transform emoji-btn opacity-50">😐</button>
          <button type="button" data-score="8" class="text-3xl sm:text-4xl hover:scale-110 transition transform emoji-btn opacity-50">🙂</button>
          <button type="button" data-score="10" class="text-3xl sm:text-4xl hover:scale-110 transition transform emoji-btn opacity-50">😄</button>
        </div>

        <!-- Slider -->
        <div class="space-y-3">
          <div class="flex justify-between text-[10px] font-bold uppercase tracking-widest text-green-100">
            <span>Calm</span>
            <span id="score-label" class="bg-white/20 px-2 py-0.5 rounded-full backdrop-blur-sm">Score: 5 / 10</span>
            <span>Intense</span>
          </div>
          <input type="range" id="mood-slider" min="1" max="10" value="5" class="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer accent-white hover:bg-white/30 transition shadow-inner">
        </div>

        <!-- Text area -->
        <div>
          <textarea id="checkin-note" rows="3" 
            class="w-full px-5 py-4 border border-white/20 rounded-2xl focus:ring-2 focus:ring-white focus:border-transparent outline-none transition resize-none bg-white/10 text-white placeholder:text-white/60 text-sm font-medium backdrop-blur-sm"
            placeholder="Tell us about your day — this is your safe space (optional)"></textarea>
        </div>

        <button type="submit" 
          class="w-full bg-white hover:bg-zinc-50 text-[#006837] font-black py-4 px-4 rounded-2xl transition duration-200 shadow-xl flex items-center justify-center gap-2">
          Complete Check-in
        </button>
      </form>
    </div>

    <!-- Crisis Modal -->
    <div id="crisis-modal" class="fixed inset-0 bg-zinc-900 bg-opacity-80 hidden flex items-center justify-center p-4 z-50">
      <div class="bg-[#fff5f5] border border-red-100 p-8 rounded-3xl shadow-2xl max-w-sm w-full text-center relative">
        <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-3xl">🆘</div>
        <h3 class="text-xl font-bold text-zinc-900 mb-2 tracking-tight">We're here for you</h3>
        <p class="text-zinc-600 mb-6 text-sm">It sounds like you're having a really tough time. SADAG is available 24/7 to support you.</p>
        <div class="bg-white p-4 rounded-2xl mb-6 shadow-sm border border-red-50 text-center">
          <p class="text-[10px] font-black text-red-600 uppercase tracking-tighter mb-[2px]">SADAG Crisis Line</p>
          <a href="tel:0800456789" class="text-3xl font-black text-red-800 hover:text-red-900 transition">0800 456 789</a>
        </div>
        <div class="flex space-x-3">
          <button id="close-modal" class="flex-1 px-4 py-3 bg-white border border-zinc-200 text-zinc-600 text-xs font-bold uppercase rounded-xl hover:bg-zinc-50 transition shadow-sm">Continue</button>
          <a href="tel:0800456789" class="flex-1 px-4 py-3 bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-tighter rounded-xl transition text-center shadow-sm block">Help Now</a>
        </div>
      </div>
    </div>
  `;

  // Start polling for motivational note
  const noteInterval = setInterval(() => {
    const el = document.getElementById('motivational-note');
    if (el) {
      el.textContent = getDailyNote();
    } else {
      clearInterval(noteInterval);
    }
  }, 60000);

  // UI Logic
  const slider = document.getElementById('mood-slider');
  const scoreLabel = document.getElementById('score-label');
  const emojiBtns = document.querySelectorAll('.emoji-btn');
  let currentScore = 5;
  let currentEmoji = '😐';

  function updateScore(score) {
    currentScore = parseInt(score);
    slider.value = currentScore;
    if(scoreLabel) scoreLabel.innerText = `Score: ${currentScore} / 10`;

    let bestMatchBtn = null;
    let minDiff = Infinity;

    emojiBtns.forEach(btn => {
      const btnScore = parseInt(btn.dataset.score);
      const diff = Math.abs(currentScore - btnScore);
      if (diff < minDiff) {
        minDiff = diff;
        bestMatchBtn = btn;
      }
    });

    emojiBtns.forEach(btn => {
      if (btn === bestMatchBtn) {
         btn.classList.remove('opacity-50', 'scale-100');
         btn.classList.add('opacity-100', 'scale-125');
         currentEmoji = btn.innerText;
      } else {
         btn.classList.add('opacity-50', 'scale-100');
         btn.classList.remove('opacity-100', 'scale-125');
      }
    });
  }

  slider.addEventListener('input', (e) => updateScore(e.target.value));
  
  emojiBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      // Sync slider when emoji is clicked
      updateScore(e.target.dataset.score);
    });
  });

  // Initialize
  updateScore(5);

  // Submission
  const form = document.getElementById('checkin-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const note = document.getElementById('checkin-note').value;
    const btn = form.querySelector('button');
    btn.innerHTML = 'Saving...';
    btn.disabled = true;

    try {
      db.mood_logs.push({
        uid: user.uid,
        score: currentScore,
        emoji: currentEmoji,
        note: note,
        timestamp: Date.now()
      });
      saveDb('mood_logs');

      // Update streak
      const userDoc = getUserDoc(user.uid);
      if(userDoc) {
        userDoc.streak_count = (userDoc.streak_count || 0) + 1;
        saveDb('users');
      }

      // Risk Engine
      const recentLogsSnap = db.mood_logs
        .filter(l => l.uid === user.uid)
        .sort((a, b) => b.timestamp - a.timestamp)
        .slice(0, 3);
      
      let averageScore = currentScore;
      if (recentLogsSnap.length === 3) {
        let sum = 0;
        recentLogsSnap.forEach(d => {
          sum += d.score;
        });
        averageScore = sum / 3;
      } else {
        averageScore = 10; // Not enough data
      }

      // Check for crisis modal
      if (currentScore <= 2 || averageScore < 3) {
        document.getElementById('crisis-modal').classList.remove('hidden');
        
        // Also create a crisis alert
        db.crisis_alerts.push({
          uid: user.uid,
          severity: 'high',
          status: 'open',
          flagged_at: Date.now()
        });
        saveDb('crisis_alerts');

        document.getElementById('close-modal').addEventListener('click', () => {
          navigate('/student-dashboard');
        });
      } else {
        navigate('/student-dashboard');
      }
    } catch (error) {
      console.error(error);
      alert('Error saving check-in.');
      btn.innerHTML = 'Complete Check-in';
      btn.disabled = false;
    }
  });
}

