import { db } from '../db.js';

export async function renderResources(container, user) {
  container.innerHTML = `
    <div class="flex-grow flex flex-col h-full gap-6 px-4 sm:px-0 pt-4 pb-10 sm:pb-0 max-w-7xl mx-auto w-full">
      <div class="bg-[#006837] p-8 sm:p-12 rounded-[2rem] shadow-sm border border-[#00522c] text-center relative overflow-hidden">
        <div class="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_center,_white_1px,_transparent_1.5px)] bg-[size:12px_12px]"></div>
        <h2 class="text-3xl sm:text-4xl font-black text-white mb-3 relative z-10 tracking-tight drop-shadow-sm">Self-Help Library</h2>
        <p class="text-green-100 max-w-2xl mx-auto relative z-10 text-sm sm:text-base font-medium">Take a moment for yourself. Explore breathing exercises, grounding techniques, academic support, and emergency contacts.</p>
      </div>

      <div class="flex flex-wrap items-center gap-2" id="category-filters">
        <button class="filter-btn active bg-[#006837] text-white px-4 py-2 rounded-xl text-xs font-bold transition shadow-sm" data-category="All">All</button>
        <button class="filter-btn bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 px-4 py-2 rounded-xl text-xs font-bold transition" data-category="Anxiety Relief">Anxiety Relief</button>
        <button class="filter-btn bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 px-4 py-2 rounded-xl text-xs font-bold transition" data-category="Mindfulness">Mindfulness</button>
        <button class="filter-btn bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 px-4 py-2 rounded-xl text-xs font-bold transition" data-category="Student Services">Student Services</button>
        <button class="filter-btn bg-white border border-zinc-200 text-zinc-600 hover:bg-zinc-50 px-4 py-2 rounded-xl text-xs font-bold transition" data-category="Emergency">Emergency</button>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 flex-grow auto-rows-max" id="resources-grid">
        <div class="col-span-full py-12 text-center text-zinc-400 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">Loading resources...</div>
      </div>
    </div>
  `;

  const defaultResources = [
    {
      title: "4-7-8 Breathing Technique",
      category: "Anxiety Relief",
      content: "Inhale quietly through the nose for 4 seconds. Hold the breath for 7 seconds. Exhale forcefully through the mouth for 8 seconds. Repeat 4 times to reduce anxiety and aid sleep.",
      contact_url: null
    },
    {
      title: "5-4-3-2-1 Grounding Method",
      category: "Mindfulness",
      content: "Acknowledge 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and 1 you can taste to bring yourself back to the present.",
      contact_url: null
    },
    {
      title: "Box Breathing",
      category: "Anxiety Relief",
      content: "Breathe in for 4 seconds, hold for 4 seconds, breathe out for 4 seconds, and hold empty for 4 seconds. Repeat to lower heart rate and reduce stress.",
      contact_url: null
    },
    {
      title: "Body Scan Meditation",
      category: "Mindfulness",
      content: "Mentally scan your body from head to toe, noticing any tension. Consciously relax each muscle group as you breathe deeply.",
      contact_url: null
    },
    {
      title: "SADAG Crisis Helpline",
      category: "Emergency",
      content: "The South African Depression and Anxiety Group offers a 24/7 helpline for those in need of immediate emotional support.",
      contact_url: "tel:0800456789"
    },
    {
      title: "Richfield Academic Support",
      category: "Student Services",
      content: "Feeling overwhelmed by coursework? Reach out to student support services for academic guidance and extensions if needed.",
      contact_url: "mailto:support@richfield.ac.za"
    },
    {
      title: "Financial Aid Office",
      category: "Student Services",
      content: "Financial stress impacts mental health. Contact the financial aid office to discuss payment plans or bursary opportunities.",
      contact_url: "mailto:finaid@richfield.ac.za"
    },
    {
      title: "National Suicide Crisis Line",
      category: "Emergency",
      content: "Available 24/7, providing free and confidential support for people in distress and prevention and crisis resources.",
      contact_url: "tel:135" // Simulated local emergency line
    }
  ];

  try {
    const rSnap = db.resources;
    const resources = rSnap.length === 0 ? defaultResources : rSnap;

    function renderCards(filterCategory) {
      const filtered = filterCategory === 'All' 
        ? resources 
        : resources.filter(r => r.category === filterCategory);
      
      if (filtered.length === 0) {
        document.getElementById('resources-grid').innerHTML = '<div class="col-span-full py-12 text-center text-zinc-500 bg-zinc-50 rounded-xl border border-dashed border-zinc-200">No resources found for this category.</div>';
        return;
      }

      let html = '';
      filtered.forEach(res => {
        html += `
          <div class="bg-white p-6 sm:p-8 rounded-[2rem] shadow-sm border border-zinc-100 flex flex-col items-start gap-4 hover:shadow-md hover:border-[#006837] transition-all group h-full relative overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-transparent to-zinc-50/50 pointer-events-none"></div>
            <div class="relative z-10 w-full flex-grow flex flex-col">
              <span class="text-[10px] w-max px-2 py-1 bg-[#f4f9f6] font-black text-[#006837] rounded-md uppercase tracking-widest mb-3 block border border-[#dcfce7]">${res.category}</span>
              <h3 class="text-xl font-black text-zinc-800 tracking-tight leading-tight mb-2 group-hover:text-[#006837] transition">${res.title}</h3>
              <p class="text-zinc-500 text-sm leading-relaxed flex-grow">${res.content}</p>
            </div>
            ${res.contact_url ? `<a href="${res.contact_url}" class="mt-4 relative z-10 inline-block px-5 py-3 bg-[#006837] text-white rounded-xl text-xs font-bold hover:bg-[#00522c] transition shadow-sm w-full text-center">Access Resource</a>` : '<div class="mt-4 w-full h-10"></div>'}
          </div>
        `;
      });

      document.getElementById('resources-grid').innerHTML = html;
    }

    renderCards('All');

    // Attach filter logic
    const filterBtns = document.querySelectorAll('.filter-btn');
    filterBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
         // Reset styles
         filterBtns.forEach(b => {
           b.classList.remove('bg-[#006837]', 'text-white', 'shadow-sm', 'active');
           b.classList.add('bg-white', 'border', 'border-zinc-200', 'text-zinc-600', 'hover:bg-zinc-50');
         });
         // Active styles
         btn.classList.add('bg-[#006837]', 'text-white', 'shadow-sm', 'active');
         btn.classList.remove('bg-white', 'border', 'border-zinc-200', 'text-zinc-600', 'hover:bg-zinc-50');
         
         renderCards(btn.dataset.category);
      });
    });

  } catch (err) {
    console.error(err);
  }
}
