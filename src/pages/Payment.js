import { db, saveDb, authState } from '../db.js';

export function openPaymentModal(counsellorName, date, time, onSuccess) {
  // If modal already exists, remove it
  let existingModal = document.getElementById('payment-modal-container');
  if (existingModal) {
    existingModal.remove();
  }

  const container = document.createElement('div');
  container.id = 'payment-modal-container';
  container.className = 'fixed inset-0 bg-zinc-900 bg-opacity-80 z-[60] flex items-center justify-center p-4';
  
  container.innerHTML = `
    <div class="bg-white p-6 sm:p-8 rounded-[2rem] shadow-2xl w-full max-w-md relative flex flex-col max-h-[90vh] overflow-hidden">
      <button id="close-payment-modal" class="absolute top-4 right-4 w-8 h-8 flex items-center justify-center text-zinc-400 hover:text-zinc-800 text-xl font-bold bg-zinc-100 rounded-full z-10">&times;</button>
      
      <div id="payment-view" class="flex flex-col overflow-y-auto pr-2">
        <h3 class="text-xl font-black text-[#006837] mb-2 tracking-tight">Complete Payment</h3>
        <p class="text-xs text-zinc-500 mb-6 font-medium">Secure checkout for your counselling session.</p>
        
        <div class="bg-[#f4f9f6] border border-[#dcfce7] rounded-2xl p-4 mb-6 shadow-inner">
          <p class="text-[10px] font-black text-[#006837] uppercase tracking-widest mb-2 opacity-80">Session Details</p>
          <div class="flex justify-between items-end">
            <div>
              <p class="text-sm font-bold text-zinc-800">${counsellorName}</p>
              <p class="text-xs text-zinc-600">${new Date(date).toLocaleDateString()} at ${time}</p>
            </div>
            <div class="text-right">
              <p class="text-2xl font-black text-[#006837]">R250<span class="text-sm text-zinc-500 font-bold">.00</span></p>
            </div>
          </div>
        </div>

        <form id="payment-form" class="space-y-5">
          <div>
             <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-2 ml-1">Select Payment Method</label>
             <div class="grid grid-cols-3 gap-2">
               <label class="cursor-pointer">
                 <input type="radio" name="pay_method" value="card" checked class="peer sr-only">
                 <div class="text-center p-3 rounded-xl border border-zinc-200 peer-checked:border-[#006837] peer-checked:bg-[#f4f9f6] peer-checked:text-[#006837] hover:bg-zinc-50 transition">
                   <div class="text-xl mb-1">💳</div>
                   <p class="text-[10px] font-bold uppercase tracking-wider">Card</p>
                 </div>
               </label>
               <label class="cursor-pointer">
                 <input type="radio" name="pay_method" value="eft" class="peer sr-only">
                 <div class="text-center p-3 rounded-xl border border-zinc-200 peer-checked:border-[#006837] peer-checked:bg-[#f4f9f6] peer-checked:text-[#006837] hover:bg-zinc-50 transition">
                   <div class="text-xl mb-1">🏦</div>
                   <p class="text-[10px] font-bold uppercase tracking-wider">EFT</p>
                 </div>
               </label>
               <label class="cursor-pointer">
                 <input type="radio" name="pay_method" value="snapscan" class="peer sr-only">
                 <div class="text-center p-3 rounded-xl border border-zinc-200 peer-checked:border-[#006837] peer-checked:bg-[#f4f9f6] peer-checked:text-[#006837] hover:bg-zinc-50 transition">
                   <div class="text-xl mb-1">📱</div>
                   <p class="text-[10px] font-bold uppercase tracking-wider">SnapScan</p>
                 </div>
               </label>
             </div>
          </div>

          <!-- Card Form -->
          <div id="card-fields" class="space-y-4">
             <div>
               <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Card Number</label>
               <input type="text" id="card-number" placeholder="0000 0000 0000 0000" maxlength="19" class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
             </div>
             <div class="grid grid-cols-2 gap-4">
               <div>
                 <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">Expiry</label>
                 <input type="text" id="card-expiry" placeholder="MM/YY" maxlength="5" class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
               </div>
               <div>
                 <label class="block text-[10px] font-black text-zinc-500 uppercase tracking-widest mb-1.5 ml-1">CVV</label>
                 <input type="text" id="card-cvv" placeholder="123" maxlength="3" class="w-full px-4 py-3 border border-zinc-200 rounded-2xl bg-zinc-50 text-sm font-medium focus:ring-2 focus:ring-[#006837] focus:border-transparent outline-none transition">
               </div>
             </div>
          </div>

          <!-- EFT Details -->
          <div id="eft-fields" class="hidden space-y-2 bg-zinc-50 p-4 rounded-xl border border-zinc-100">
             <p class="text-xs text-zinc-600 mb-2 font-medium">Please transfer R250.00 to the following account:</p>
             <p class="text-sm font-bold text-zinc-800">Bank: <span class="font-medium text-zinc-600">Demo Bank</span></p>
             <p class="text-sm font-bold text-zinc-800">Acc No: <span class="font-medium text-zinc-600">1234567890</span></p>
             <p class="text-sm font-bold text-zinc-800">Branch: <span class="font-medium text-zinc-600">250655</span></p>
             <p class="text-[10px] text-zinc-400 mt-2 uppercase tracking-wide">Use your student number as reference.</p>
          </div>

          <!-- SnapScan -->
          <div id="snapscan-fields" class="hidden flex flex-col items-center justify-center p-6 bg-zinc-50 rounded-xl border border-zinc-100">
             <div class="w-32 h-32 bg-white border border-dashed border-zinc-300 rounded-xl flex items-center justify-center mb-4">
                <span class="text-zinc-300 text-xs text-center font-medium">QR Code<br>Placeholder</span>
             </div>
             <p class="text-xs font-bold text-zinc-600">Scan to pay R250.00</p>
          </div>

          <div id="payment-error" class="hidden bg-red-50 text-red-600 text-xs font-bold p-3 rounded-xl border border-red-100 text-center"></div>

          <button type="submit" id="pay-btn" class="w-full bg-[#006837] hover:bg-[#00522c] text-white font-black py-4 px-4 rounded-2xl transition shadow-xl mt-4 flex justify-center items-center gap-2">
            Pay R250.00
          </button>
        </form>
      </div>

      <!-- Success View -->
      <div id="success-view" class="hidden flex-col items-center justify-center text-center py-6">
         <div class="w-20 h-20 bg-[#dcfce7] rounded-full flex items-center justify-center text-4xl mb-4 text-[#006837]">
            ✓
         </div>
         <h3 class="text-xl font-black text-zinc-800 mb-2">Payment Confirmed</h3>
         <p class="text-sm text-zinc-500 font-medium mb-6">Payment of R250.00 confirmed. Your session is booked.</p>
      </div>

    </div>
  `;

  document.body.appendChild(container);

  const paymentForm = container.querySelector('#payment-form');
  const closeBtn = container.querySelector('#close-payment-modal');
  const radios = container.querySelectorAll('input[name="pay_method"]');
  const cardFields = container.querySelector('#card-fields');
  const eftFields = container.querySelector('#eft-fields');
  const snapscanFields = container.querySelector('#snapscan-fields');
  const errorDiv = container.querySelector('#payment-error');
  const payBtn = container.querySelector('#pay-btn');

  const paymentView = container.querySelector('#payment-view');
  const successView = container.querySelector('#success-view');

  closeBtn.addEventListener('click', () => {
    container.remove();
  });

  radios.forEach(r => r.addEventListener('change', (e) => {
    cardFields.classList.add('hidden');
    eftFields.classList.add('hidden');
    snapscanFields.classList.add('hidden');
    if (e.target.value === 'card') cardFields.classList.remove('hidden');
    if (e.target.value === 'eft') eftFields.classList.remove('hidden');
    if (e.target.value === 'snapscan') snapscanFields.classList.remove('hidden');
  }));

  function showError(msg) {
    errorDiv.textContent = msg;
    errorDiv.classList.remove('hidden');
  }

  paymentForm.addEventListener('submit', (e) => {
    e.preventDefault();
    errorDiv.classList.add('hidden');
    const method = document.querySelector('input[name="pay_method"]:checked').value;

    if (method === 'card') {
      const cardNum = container.querySelector('#card-number').value.replace(/\s+/g, '');
      const expiry = container.querySelector('#card-expiry').value;
      const cvv = container.querySelector('#card-cvv').value;

      if (cardNum.length !== 16 || isNaN(cardNum)) return showError("Please enter a valid 16-digit card number.");
      if (!/^\d{2}\/\d{2}$/.test(expiry)) return showError("Expiry must be in MM/YY format.");
      if (cvv.length !== 3 || isNaN(cvv)) return showError("CVV must be 3 digits.");

      if (cardNum.startsWith('0')) {
        return showError("Payment declined. Please try a different method.");
      }
    }

    // Process payment simulation
    payBtn.innerHTML = 'Processing...';
    payBtn.disabled = true;

    setTimeout(() => {
      // Record payment
      const user = authState.currentUser;
      db.payment_records.push({
        id: Date.now().toString(),
        studentId: user ? user.uid : 'unknown',
        amount: 250,
        method: method,
        status: 'completed',
        timestamp: Date.now()
      });
      saveDb('payment_records');

      // Show success
      paymentView.classList.add('hidden');
      successView.classList.remove('hidden');
      successView.classList.add('flex');

      setTimeout(() => {
        onSuccess();
        container.remove();
      }, 2000);

    }, 1000);
  });
}
