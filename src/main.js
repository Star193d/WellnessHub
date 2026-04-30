import './index.css';
import { authState, authAPI, getUserDoc } from './db.js';

// Pages
import { renderLogin } from './pages/Login.js';
import { renderCheckIn } from './pages/CheckIn.js';
import { renderStudentDashboard } from './pages/StudentDashboard.js';
import { renderCounsellorDashboard } from './pages/CounsellorDashboard.js';
import { renderAdminDashboard } from './pages/AdminDashboard.js';
import { renderResources } from './pages/Resources.js';

let currentUser = null;
let currentRole = null;

const appDiv = document.getElementById('app');

export async function navigate(path) {
  // Add exit transition to current page if it exists
  const currentPage = document.getElementById('page-content');
  if (currentPage) {
    currentPage.style.opacity = '0';
    await new Promise(resolve => setTimeout(resolve, 200)); // wait for fade out
  }

  appDiv.innerHTML = ''; // clear current page

  // Navigation guard
  if (!currentUser && path !== '/login') {
    path = '/login';
  }

  // Set Dynamic Title based on Path
  switch (path) {
    case '/login': document.title = 'Login | WellnessHub'; break;
    case '/check-in': document.title = 'Daily Check-In | WellnessHub'; break;
    case '/student-dashboard': document.title = 'Student Dashboard | WellnessHub'; break;
    case '/counsellor-dashboard': document.title = 'Counsellor Dashboard | WellnessHub'; break;
    case '/admin-dashboard': document.title = 'Admin Console | WellnessHub'; break;
    case '/resources': document.title = 'Resources | WellnessHub'; break;
    default: document.title = 'WellnessHub';
  }

  // Define layout structure for authenticated users
  if (currentUser && path !== '/login' && path !== '/check-in') {
    appDiv.innerHTML = `
      <div class="flex flex-col min-h-screen relative overflow-hidden">
        <header class="flex justify-between items-center mb-6 bg-white border border-zinc-100 rounded-2xl px-6 py-4 shadow-sm mx-6 mt-6 z-40 relative">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-[#006837] rounded-xl flex items-center justify-center text-white font-bold text-xl cursor-pointer" id="nav-brand-icon">W</div>
            <div class="cursor-pointer" id="nav-brand">
              <h1 class="text-lg font-bold text-[#006837] leading-none">WellnessHub</h1>
              <p class="text-[10px] uppercase tracking-widest text-zinc-500 font-bold hidden sm:block mt-0.5">Richfield</p>
            </div>
          </div>
          
          <!-- Desktop Nav -->
          <div class="hidden sm:flex items-center gap-6">
            ${currentRole === 'student' ? '<button id="nav-resources" class="text-xs font-bold uppercase tracking-wider text-zinc-500 hover:text-zinc-800 transition">Resources</button>' : ''}
            <div class="h-8 w-[1px] bg-zinc-200"></div>
            <div class="flex items-center gap-3">
              <div class="text-right">
                <p class="text-sm font-bold text-zinc-800">${currentUser.email.split('@')[0]}</p>
                <button id="nav-logout" class="text-[10px] text-[#006837] hover:underline font-bold uppercase">Logout (${currentRole})</button>
              </div>
              <div class="w-10 h-10 bg-[#e6f0eb] rounded-full border-2 border-[#006837] flex items-center justify-center text-[#006837] font-bold uppercase">
                ${currentUser.email.substring(0,2)}
              </div>
            </div>
          </div>

          <!-- Mobile Hamburger -->
          <button id="mobile-menu-btn" class="sm:hidden text-zinc-600 focus:outline-none flex items-center justify-center p-2 rounded-xl hover:bg-zinc-50">
             <span class="text-xl">☰</span>
          </button>
        </header>

        <!-- Mobile Drawer Overlay -->
        <div id="mobile-drawer-overlay" class="fixed inset-0 bg-zinc-900 bg-opacity-50 z-50 hidden transition-opacity opacity-0"></div>
        
        <!-- Mobile Drawer -->
        <div id="mobile-drawer" class="fixed inset-y-0 right-0 w-64 bg-white shadow-2xl transform translate-x-full transition-transform duration-300 z-50 p-6 flex flex-col gap-6">
            <div class="flex justify-between items-center">
              <h2 class="text-lg font-black text-[#006837]">Menu</h2>
              <button id="close-drawer-btn" class="text-2xl text-zinc-400 hover:text-zinc-800">&times;</button>
            </div>
            <div class="flex flex-col gap-4">
              <div class="p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                 <p class="text-sm font-bold text-zinc-800">${currentUser.email.split('@')[0]}</p>
                 <p class="text-[10px] uppercase font-bold text-zinc-500">${currentRole}</p>
              </div>
              ${currentRole === 'student' ? '<button id="nav-resources-mobile" class="text-left w-full text-sm font-bold text-zinc-700 py-2 border-b border-zinc-100">Access Resources</button>' : ''}
              <button id="nav-logout-mobile-drawer" class="text-left w-full text-sm font-bold text-red-600 py-2 mt-auto">Log Out</button>
            </div>
        </div>

        <div id="page-content" class="flex-grow max-w-7xl w-full mx-auto px-6 pb-6 h-full flex flex-col transition-opacity duration-300 opacity-0"></div>
      </div>
    `;

    document.getElementById('nav-brand')?.addEventListener('click', () => {
      if (currentRole === 'student') navigate('/student-dashboard');
      else if (currentRole === 'counsellor') navigate('/counsellor-dashboard');
      else if (currentRole === 'admin') navigate('/admin-dashboard');
    });
    
    document.getElementById('nav-brand-icon')?.addEventListener('click', () => {
      document.getElementById('nav-brand').click();
    });

    const handleLogout = async () => {
      await authAPI.signOut();
      navigate('/login');
    };

    document.getElementById('nav-logout')?.addEventListener('click', handleLogout);
    document.getElementById('nav-logout-mobile-drawer')?.addEventListener('click', handleLogout);

    const goResources = () => navigate('/resources');
    document.getElementById('nav-resources')?.addEventListener('click', goResources);
    document.getElementById('nav-resources-mobile')?.addEventListener('click', goResources);

    // Mobile Drawer Logic
    const drawer = document.getElementById('mobile-drawer');
    const overlay = document.getElementById('mobile-drawer-overlay');
    const openBtn = document.getElementById('mobile-menu-btn');
    const closeBtn = document.getElementById('close-drawer-btn');

    const toggleDrawer = () => {
      const isOpen = !drawer.classList.contains('translate-x-full');
      if (isOpen) {
        drawer.classList.add('translate-x-full');
        overlay.classList.remove('opacity-100');
        setTimeout(() => overlay.classList.add('hidden'), 300);
      } else {
        overlay.classList.remove('hidden');
        setTimeout(() => overlay.classList.add('opacity-100'), 10);
        drawer.classList.remove('translate-x-full');
      }
    };

    openBtn?.addEventListener('click', toggleDrawer);
    closeBtn?.addEventListener('click', toggleDrawer);
    overlay?.addEventListener('click', toggleDrawer);

  } else {
    // For login and check-in pages, just use the main container without nav
    appDiv.innerHTML = `<div id="page-content" class="min-h-screen flex items-center justify-center bg-[#f4f7f6] p-4 transition-opacity duration-300 opacity-0"></div>`;
  }

  const container = document.getElementById('page-content');

  // Router logic
  switch (path) {
    case '/login':
      renderLogin(container, navigate);
      break;
    case '/check-in':
      renderCheckIn(container, navigate);
      break;
    case '/student-dashboard':
      if (currentRole !== 'student') return navigateLoginOrDash();
      await renderStudentDashboard(container, currentUser, navigate);
      break;
    case '/counsellor-dashboard':
      if (currentRole !== 'counsellor') return navigateLoginOrDash();
      await renderCounsellorDashboard(container, currentUser, navigate);
      break;
    case '/admin-dashboard':
      if (currentRole !== 'admin') return navigateLoginOrDash();
      await renderAdminDashboard(container, currentUser, navigate);
      break;
    case '/resources':
      await renderResources(container, currentUser);
      break;
    default:
      navigateLoginOrDash();
  }

  // Trigger entrance transition
  setTimeout(() => {
    const freshPage = document.getElementById('page-content');
    if(freshPage) freshPage.style.opacity = '1';
  }, 50);
}

function navigateLoginOrDash() {
  if (!currentUser) {
    navigate('/login');
  } else if (currentRole === 'student') {
    navigate('/check-in'); // Always check-in first on load
  } else if (currentRole === 'counsellor') {
    navigate('/counsellor-dashboard');
  } else if (currentRole === 'admin') {
    navigate('/admin-dashboard');
  }
}

// Global Auth State
authState.onAuthStateChanged(async (user) => {
  if (user) {
    currentUser = user;
    // Fetch user role
    const userDoc = getUserDoc(user.uid);
    if (userDoc) {
      currentRole = userDoc.role;
      // If just logged in, go to appropriate screen
      if (!window.location.hash || window.location.hash === '#/login' || window.location.hash === '') {
         navigateLoginOrDash();
      }
    } else {
      // User doc not found
      console.error("User not found in DB");
    }
  } else {
    currentUser = null;
    currentRole = null;
    navigate('/login');
  }
});

// App init
appDiv.innerHTML = '<div class="min-h-screen flex items-center justify-center text-[#006837] font-bold tracking-widest uppercase text-xs">Loading WellnessHub...</div>';

