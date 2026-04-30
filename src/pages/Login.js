import { authAPI, authState, getUserDoc } from '../db.js';

export function renderLogin(container, navigate) {
  let isLogin = true;
  let clockInterval;

  function updateClock() {
    const clockEl = document.getElementById('live-clock');
    if (!clockEl) return;
    const now = new Date();
    const time = now.toLocaleTimeString('en-US', { hour12: false });
    const date = now.toLocaleDateString('en-US', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' });
    clockEl.innerText = `${time} | ${date}`;
  }

  function render() {
    container.innerHTML = `
      <div class="fixed inset-0 min-h-screen bg-[#f4f9f6] z-[-1] overflow-hidden">
        <div class="absolute inset-0 opacity-20 bg-[radial-gradient(circle_at_center,_#006837_2px,_transparent_2.5px)] bg-[size:24px_24px]"></div>
      </div>
      
      <div class="w-full flex justify-center items-center px-4">
        <div class="bg-white p-8 sm:p-10 rounded-[2rem] shadow-xl border border-green-50 w-full max-w-md relative overflow-hidden z-10">
          
          <div id="live-clock" class="text-center text-[10px] sm:text-xs font-bold text-zinc-400 tracking-widest uppercase mb-6">
            --:--:-- | ---, -- --- ----
          </div>
          
          <div class="text-center mb-8 relative z-10">
            <div class="w-16 h-16 bg-[#006837] rounded-3xl mx-auto flex items-center justify-center text-white font-black text-3xl mb-4 shadow-md transform hover:scale-105 transition">
              W
            </div>
            <h1 class="text-2xl font-black text-zinc-800 mb-1 tracking-tight">WellnessHub</h1>
            <p class="text-xs text-[#006837] font-bold uppercase tracking-widest">Richfield Institute</p>
          </div>
          
          <form id="auth-form" class="space-y-5 relative z-10">
            ${!isLogin ? `
              <div>
                <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
                <input type="text" id="name" required 
                  class="w-full px-5 py-3 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition bg-zinc-50 text-sm font-medium"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Role</label>
                <select id="role" class="w-full px-5 py-3 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition bg-zinc-50 text-sm font-medium cursor-pointer appearance-none">
                  <option value="student">Student</option>
                  <option value="counsellor">Counsellor</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            ` : ''}
            <div>
              <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Email Address</label>
              <input type="email" id="email" required 
                class="w-full px-5 py-3 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition bg-zinc-50 text-sm font-medium"
                placeholder="student@richfield.ac.za"
              />
            </div>
            
            <div>
              <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Password</label>
              <input type="password" id="password" required 
                class="w-full px-5 py-3 border border-zinc-200 rounded-2xl focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition bg-zinc-50 text-sm font-medium"
                placeholder="••••••••"
              />
            </div>
            
            <div id="error-message" class="text-red-500 text-xs font-bold hidden bg-red-50 p-4 rounded-xl border border-red-100"></div>
            
            <button type="submit" 
              class="w-full bg-[#006837] hover:bg-[#00522c] text-white font-black py-4 px-4 rounded-2xl transition duration-200 shadow-md flex items-center justify-center gap-2 mt-2">
              ${isLogin ? 'Sign In <span class="text-lg">→</span>' : 'Create Account <span class="text-lg">→</span>'}
            </button>
          </form>

          <div class="mt-8 text-center relative z-10 bg-zinc-50 p-4 rounded-[1.5rem] border border-zinc-100 flex flex-col sm:flex-row items-center justify-center gap-2">
             <span class="text-xs text-zinc-500 font-medium">${isLogin ? "Don't have an account?" : "Already registered?"}</span>
            <button id="toggle-mode" class="text-xs text-[#006837] font-black hover:underline uppercase tracking-wider transition">
              ${isLogin ? 'Register Now' : 'Sign In'}
            </button>
          </div>
        </div>
      </div>

      <!-- Welcome Overlay -->
      <div id="welcome-overlay" class="fixed inset-0 bg-[#006837] z-50 flex items-center justify-center opacity-0 pointer-events-none transition-opacity duration-500">
        <h2 id="welcome-text" class="text-white text-3xl sm:text-4xl font-black text-center px-6 tracking-tight"></h2>
      </div>
    `;

    updateClock();
    if (clockInterval) clearInterval(clockInterval);
    clockInterval = setInterval(updateClock, 1000);

    document.getElementById('toggle-mode').addEventListener('click', () => {
      isLogin = !isLogin;
      render();
    });

    const form = document.getElementById('auth-form');
    const errorDiv = document.getElementById('error-message');

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      errorDiv.classList.add('hidden');
      
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const btn = form.querySelector('button');
      const originalText = btn.innerHTML;
      
      try {
        btn.innerText = 'Processing...';
        btn.disabled = true;

        if (isLogin) {
          await authAPI.signIn(email, password);
        } else {
          const name = document.getElementById('name').value;
          const role = document.getElementById('role').value;
          await authAPI.register(name, role, email, password);
        }

        // Show welcome overlay
        if (clockInterval) clearInterval(clockInterval);
        
        const user = authState.currentUser;
        if(user) {
           const doc = getUserDoc(user.uid);
           const firstName = doc ? doc.name.split(' ')[0] : 'Student';
           document.getElementById('welcome-text').innerText = `Welcome back, ${firstName} 👋 We're glad you're here.`;
        }

        const overlay = document.getElementById('welcome-overlay');
        document.body.appendChild(overlay); // move it to body to survive router clear
        overlay.classList.remove('pointer-events-none', 'opacity-0');
        overlay.classList.add('opacity-100');
        
        setTimeout(() => {
          overlay.classList.remove('opacity-100');
          overlay.classList.add('opacity-0');
          setTimeout(() => {
             if (document.body.contains(overlay)) {
                document.body.removeChild(overlay);
             }
          }, 500);
        }, 2000);

        
      } catch (error) {
        errorDiv.innerText = error.message;
        errorDiv.classList.remove('hidden');
        btn.innerHTML = originalText;
        btn.disabled = false;
      }
    });
  }

  render();
}

