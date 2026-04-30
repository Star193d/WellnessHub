import { db, saveDb, hashPassword } from '../db.js';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export async function renderAdminDashboard(container, user, navigate) {
  container.innerHTML = `
    <div class="flex-grow flex flex-col h-full gap-4 pt-4 px-4 sm:px-0">
      
      <div class="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h2 class="text-2xl font-bold text-zinc-800">Admin Console</h2>
          <p class="text-zinc-500 text-sm">Institution-wide wellness analytics and user management.</p>
        </div>
        <div class="flex items-center gap-3">
          <button id="add-user-btn" class="bg-zinc-100 hover:bg-zinc-200 text-zinc-800 px-5 py-3 rounded-xl font-bold transition text-sm flex items-center gap-2 shadow-sm whitespace-nowrap">
            <span class="text-lg leading-none">+</span> Add User
          </button>
          <button id="export-pdf-btn" class="bg-[#006837] hover:bg-[#00522c] text-white px-5 py-3 rounded-xl font-bold transition text-sm flex items-center gap-2 shadow-sm whitespace-nowrap">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
            Export
          </button>
        </div>
      </div>

      <!-- Content Grid -->
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 flex-grow">
        
        <!-- Stats Overview -->
        <div class="md:col-span-4 flex flex-col gap-6">
          <div class="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100 flex-grow flex flex-col justify-center">
             <div class="w-10 h-10 rounded-full bg-[#e6f0eb] flex items-center justify-center text-xl mb-4">👥</div>
             <div class="text-4xl font-black text-zinc-800 tracking-tight" id="total-users">-</div>
             <h3 class="text-xs font-bold text-zinc-400 uppercase tracking-widest mt-1">Total Users</h3>
          </div>
          
          <div class="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100 flex-grow flex flex-col justify-center">
             <div class="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-xl mb-4">📊</div>
             <div class="text-4xl font-black text-zinc-800 tracking-tight" id="total-logs">-</div>
             <h3 class="text-xs font-bold text-zinc-400 uppercase tracking-widest mt-1">Total Mood Logs</h3>
          </div>
          
          <div class="bg-[#fff5f5] p-6 rounded-3xl shadow-sm border border-red-100 flex-grow flex flex-col justify-center">
             <div class="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center text-xl mb-4 text-red-600">🆘</div>
             <div class="text-4xl font-black text-red-600 tracking-tight" id="total-alerts">-</div>
             <h3 class="text-xs font-bold text-red-400 uppercase tracking-widest mt-1">Crisis Alerts</h3>
          </div>
        </div>

        <!-- User Management -->
        <div class="md:col-span-8 flex flex-col min-h-[400px]">
          <div class="bg-white p-6 rounded-3xl shadow-sm border border-zinc-100 flex-grow flex flex-col overflow-hidden">
            <h3 class="text-lg font-bold text-zinc-800 mb-6 flex items-center gap-2">
               <span class="text-xl">📇</span> User Directory
            </h3>
            <div class="overflow-x-auto overflow-y-auto flex-grow bg-zinc-50 rounded-2xl border border-zinc-100 relative">
              <table class="w-full text-left border-collapse min-w-[700px]">
                <thead class="sticky top-0 bg-zinc-100 z-10">
                  <tr class="border-b border-zinc-200 text-[10px] font-black text-zinc-500 uppercase tracking-widest">
                    <th class="py-4 px-6">Name</th>
                    <th class="py-4 px-6">Email</th>
                    <th class="py-4 px-6">Role</th>
                    <th class="py-4 px-6">Status</th>
                    <th class="py-4 px-6 text-right">Action</th>
                  </tr>
                </thead>
                <tbody id="user-table-body" class="text-sm">
                  <tr><td colspan="5" class="text-center py-8 text-zinc-500">Loading directory...</td></tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>

    <!-- Add User Modal -->
    <div id="add-user-modal" class="fixed inset-0 bg-zinc-900 bg-opacity-80 hidden flex items-center justify-center p-4 z-50">
      <div class="bg-white p-8 rounded-[2rem] shadow-2xl w-full max-w-md relative">
        <button id="close-add-user" class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-800 text-xl font-bold bg-zinc-100 rounded-full z-10">&times;</button>
        <h3 class="text-xl font-black text-[#006837] mb-6 tracking-tight">Add New User</h3>
        <form id="add-user-form" class="space-y-4">
          <div>
            <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Full Name</label>
            <input type="text" id="add-name" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
          </div>
          <div>
            <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Email</label>
            <input type="email" id="add-email" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
          </div>
          <div>
            <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Password</label>
            <input type="password" id="add-password" required minlength="6" class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
               <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Role</label>
               <select id="add-role" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition appearance-none cursor-pointer">
                 <option value="student">Student</option>
                 <option value="counsellor">Counsellor</option>
                 <option value="admin">Admin</option>
               </select>
            </div>
            <div>
               <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Status</label>
               <select id="add-status" required class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition appearance-none cursor-pointer">
                 <option value="active">Active</option>
                 <option value="inactive">Inactive</option>
               </select>
            </div>
          </div>
          <button type="submit" class="w-full bg-[#006837] hover:bg-[#00522c] text-white font-bold py-4 px-4 rounded-2xl transition shadow-xl mt-6">
            Create User
          </button>
        </form>
      </div>
    </div>
  `;

  let editingUserId = null;

  function renderDashboardData() {
    const usersSnap = db.users;
    document.getElementById('total-users').innerText = usersSnap.length;

    const logsSnap = db.mood_logs;
    document.getElementById('total-logs').innerText = logsSnap.length;

    const alertsSnap = db.crisis_alerts;
    document.getElementById('total-alerts').innerText = alertsSnap.length;

    const tableBody = document.getElementById('user-table-body');
    let tableHtml = '';

    usersSnap.forEach(data => {
      const isEditing = editingUserId === data.uid;
      
      const roleColor = data.role === 'admin' ? 'bg-purple-100 text-purple-800 border-purple-200' : 
                        data.role === 'counsellor' ? 'bg-blue-100 text-blue-800 border-blue-200' : 'bg-[#e6f0eb] text-[#006837] border-[#d0e2d8]';
                        
      const statusColor = data.status === 'inactive' ? 'bg-zinc-200 text-zinc-600 border-zinc-300' : 'bg-green-100 text-green-800 border-green-200';

      if (isEditing) {
        tableHtml += `
          <tr class="border-b border-zinc-100 bg-zinc-100">
            <td class="py-4 px-6 font-bold text-zinc-800">${data.name}</td>
            <td class="py-4 px-6 text-zinc-500">${data.email}</td>
            <td class="py-4 px-6">
              <select id="edit-role-${data.uid}" class="px-2 py-1 text-xs rounded border border-zinc-300 bg-white shadow-sm font-bold text-zinc-700 outline-none">
                <option value="student" ${data.role === 'student' ? 'selected' : ''}>student</option>
                <option value="counsellor" ${data.role === 'counsellor' ? 'selected' : ''}>counsellor</option>
                <option value="admin" ${data.role === 'admin' ? 'selected' : ''}>admin</option>
              </select>
            </td>
            <td class="py-4 px-6">
              <select id="edit-status-${data.uid}" class="px-2 py-1 text-xs rounded border border-zinc-300 bg-white shadow-sm font-bold text-zinc-700 outline-none">
                <option value="active" ${data.status !== 'inactive' ? 'selected' : ''}>active</option>
                <option value="inactive" ${data.status === 'inactive' ? 'selected' : ''}>inactive</option>
              </select>
            </td>
            <td class="py-4 px-6 text-right flex justify-end gap-2">
              <button data-save-id="${data.uid}" class="text-white bg-[#006837] px-3 py-1 rounded text-xs font-bold hover:bg-[#00522c] transition">Save</button>
              <button data-cancel-id="${data.uid}" class="text-zinc-600 bg-zinc-200 px-3 py-1 rounded text-xs font-bold hover:bg-zinc-300 transition">Cancel</button>
            </td>
          </tr>
        `;
      } else {
        tableHtml += `
          <tr class="border-b border-zinc-100 hover:bg-zinc-100 transition">
            <td class="py-4 px-6 font-bold text-zinc-800 whitespace-nowrap">${data.name}</td>
            <td class="py-4 px-6 text-zinc-500 whitespace-nowrap">${data.email}</td>
            <td class="py-4 px-6 whitespace-nowrap">
              <span class="px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest border ${roleColor}">${data.role}</span>
            </td>
            <td class="py-4 px-6 whitespace-nowrap">
              <span class="px-2 py-1 rounded text-[10px] font-black uppercase tracking-widest border ${statusColor}">${data.status || 'active'}</span>
            </td>
            <td class="py-4 px-6 text-right flex justify-end gap-3 whitespace-nowrap items-center">
              <button data-reset-id="${data.uid}" class="text-amber-500 hover:text-amber-700 transition text-[10px] font-black uppercase tracking-widest">Reset Pass</button>
              <button data-edit-id="${data.uid}" class="text-[#006837] hover:text-[#00522c] transition text-[10px] font-black uppercase tracking-widest bg-[#e6f0eb] px-3 py-1.5 rounded-md">Edit</button>
            </td>
          </tr>
        `;
      }
    });

    tableBody.innerHTML = tableHtml;

    // Attach Event Listeners
    tableBody.querySelectorAll('[data-edit-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        editingUserId = e.target.getAttribute('data-edit-id');
        renderDashboardData();
      });
    });

    tableBody.querySelectorAll('[data-cancel-id]').forEach(btn => {
      btn.addEventListener('click', () => {
        editingUserId = null;
        renderDashboardData();
      });
    });

    tableBody.querySelectorAll('[data-save-id]').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const uid = e.target.getAttribute('data-save-id');
        const role = document.getElementById(`edit-role-${uid}`).value;
        const status = document.getElementById(`edit-status-${uid}`).value;
        
        const userToUpdate = db.users.find(u => u.uid === uid);
        if (userToUpdate) {
          userToUpdate.role = role;
          userToUpdate.status = status;
          saveDb('users');
        }
        editingUserId = null;
        renderDashboardData();
      });
    });

    tableBody.querySelectorAll('[data-reset-id]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const uid = e.target.getAttribute('data-reset-id');
        const newPass = prompt("Enter new password for this user (min 6 chars):");
        if (newPass && newPass.length >= 6) {
          try {
            const userToUpdate = db.users.find(u => u.uid === uid);
            if (userToUpdate) {
              const hashed = await hashPassword(newPass);
              userToUpdate.password = hashed;
              saveDb('users');
              alert(`Password for ${userToUpdate.name} reset successfully.`);
            }
          } catch(err) {
            console.error(err);
            alert("Error hashing password.");
          }
        } else if(newPass !== null) {
          alert('Password must be at least 6 characters.');
        }
      });
    });
  }

  // Initial render
  setTimeout(() => renderDashboardData(), 0);

  // Add User Modal Logic
  const addUserModal = document.getElementById('add-user-modal');
  document.getElementById('add-user-btn').addEventListener('click', () => addUserModal.classList.remove('hidden'));
  document.getElementById('close-add-user').addEventListener('click', () => addUserModal.classList.add('hidden'));

  document.getElementById('add-user-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = document.getElementById('add-name').value.trim();
    const email = document.getElementById('add-email').value.trim();
    const pass = document.getElementById('add-password').value;
    const role = document.getElementById('add-role').value;
    const status = document.getElementById('add-status').value;

    if (db.users.find(u => u.email === email)) {
      alert('Email already registered.');
      return;
    }

    const hashed = await hashPassword(pass);
    const newUser = { uid: Date.now().toString(), name, email, role, status, password: hashed, streak_count: 0, badges: [] };
    
    db.users.push(newUser);
    saveDb('users');
    
    addUserModal.classList.add('hidden');
    document.getElementById('add-user-form').reset();
    renderDashboardData();
    alert('User created successfully!');
  });

  // PDF Export Logic
  document.getElementById('export-pdf-btn').addEventListener('click', () => {
    const doc = new jsPDF();
    
    doc.setFontSize(22);
    doc.setTextColor(0, 104, 55);
    doc.text('WellnessHub Analytics Report', 14, 20);
    
    doc.setFontSize(11);
    doc.setTextColor(100);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-ZA')}`, 14, 28);
    
    doc.setFontSize(14);
    doc.setTextColor(0);
    doc.text('System Overview', 14, 40);
    
    doc.autoTable({
      startY: 45,
      head: [['Metric', 'Count']],
      body: [
        ['Total Registered Users', db.users.length.toString()],
        ['Total Mood Check-ins', db.mood_logs.length.toString()],
        ['Total Crisis Alerts Triggered', db.crisis_alerts.length.toString()]
      ],
      theme: 'striped',
      headStyles: { fillColor: [0, 104, 55] }
    });

    const finalY = doc.lastAutoTable.finalY || 45;
    
    doc.text('User Directory', 14, finalY + 15);
    
    const userRows = db.users.map(u => [u.name, u.email, u.role, u.status || 'active']);
    doc.autoTable({
      startY: finalY + 20,
      head: [['Name', 'Email', 'Role', 'Status']],
      body: userRows,
      theme: 'grid',
      headStyles: { fillColor: [100, 100, 100] }
    });

    doc.save('WellnessHub_Report.pdf');
  });
}
