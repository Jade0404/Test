/* ============================================================
   ระบบประเมินสุขภาพจิตชุมชน อสส. | ศบส.41 คลองเตย
   app.js
   ============================================================ */

// ===== NAVIGATION =====
const pages = {
  dashboard: 'หน้าหลัก',
  scan:      'สแกนแบบทดสอบ T-GMHA-15',
  alerts:    'การแจ้งเตือน',
  patients:  'รายชื่อผู้รับการประเมิน',
  reports:   'รายงาน',
};

function navigateTo(pageId) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  document.querySelectorAll('.bottom-nav-item').forEach(l => l.classList.remove('active'));

  const page = document.getElementById('page-' + pageId);
  if (page) page.classList.add('active');

  const link = document.querySelector(`.nav-link[data-page="${pageId}"]`);
  if (link) link.classList.add('active');

  const bottomLink = document.querySelector(`.bottom-nav-item[data-page="${pageId}"]`);
  if (bottomLink) bottomLink.classList.add('active');

  document.getElementById('breadcrumb').textContent = pages[pageId] || pageId;

  // Scroll content to top on mobile
  const contentArea = document.querySelector('.content-area');
  if (contentArea) contentArea.scrollTop = 0;
  window.scrollTo(0, 0);

  if (pageId === 'dashboard') renderDashboard();
  if (pageId === 'alerts')   renderAlerts('all');
  if (pageId === 'patients') renderPatients();
  if (pageId === 'reports')  renderReports();
}

// Bind nav links
document.querySelectorAll('[data-page]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    navigateTo(el.getAttribute('data-page'));
  });
});

// Sidebar toggle
document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
});

// ===== DATE =====
(function setDate() {
  const now = new Date();
  const opts = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Bangkok' };
  document.getElementById('topbarDate').textContent =
    now.toLocaleDateString('th-TH', opts);
  const dateInput = document.getElementById('inp-date');
  if (dateInput) {
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    dateInput.value = `${y}-${m}-${d}`;
  }
})();

// ===== T-GMHA-15 QUESTIONS =====
const QUESTIONS = [
  { id: 1,  text: 'ท่านรู้สึกมีความสุขกับชีวิต',                    negative: false },
  { id: 2,  text: 'ท่านรู้สึกผ่อนคลายและสบายใจ',                    negative: false },
  { id: 3,  text: 'ท่านมีความหวังในอนาคต',                           negative: false },
  { id: 4,  text: 'ท่านรู้สึกมีคุณค่าในตนเอง',                      negative: false },
  { id: 5,  text: 'ท่านสามารถจัดการกับปัญหาในชีวิตได้ดี',           negative: false },
  { id: 6,  text: 'ท่านนอนหลับพักผ่อนได้เพียงพอ',                   negative: false },
  { id: 7,  text: 'ท่านมีพลังงานในการทำกิจกรรมประจำวัน',            negative: false },
  { id: 8,  text: 'ท่านรู้สึกพอใจกับความสัมพันธ์กับคนรอบข้าง',     negative: false },
  { id: 9,  text: 'ท่านรู้สึกวิตกกังวลหรือเครียด',                   negative: true  },
  { id: 10, text: 'ท่านรู้สึกซึมเศร้าหรือหมดกำลังใจ',               negative: true  },
  { id: 11, text: 'ท่านรู้สึกโกรธหรืออารมณ์เสียง่าย',               negative: true  },
  { id: 12, text: 'ท่านรู้สึกโดดเดี่ยวหรือขาดที่พึ่ง',              negative: true  },
  { id: 13, text: 'ท่านมีความคิดอยากทำร้ายตนเอง',                    negative: true  },
  { id: 14, text: 'ท่านรู้สึกสิ้นหวังต่อสถานการณ์ในชีวิต',          negative: true  },
  { id: 15, text: 'ท่านมีปัญหาในการทำงานหรือกิจกรรมประจำวัน',        negative: true  },
];

const SCALE = ['ไม่เลย', 'บางครั้ง', 'บ่อยครั้ง', 'เกือบทุกวัน'];

function getScore(levelIndex, isNegative) {
  return isNegative ? (3 - levelIndex) : levelIndex;
}

function getLevel(total) {
  if (total >= 36) return 'normal';
  if (total >= 20) return 'watch';
  return 'urgent';
}

const LEVEL_LABEL = { normal: 'สุขภาพจิตปกติ', watch: 'เฝ้าระวัง', urgent: 'ต้องดูแลเร่งด่วน' };
const LEVEL_ICON  = { normal: '✔', watch: '⚠', urgent: '⚡' };
const LEVEL_DESC  = {
  normal: 'ผลการประเมินอยู่ในเกณฑ์ปกติ บุคคลนี้มีสุขภาพจิตที่ดี สามารถดำเนินชีวิตได้ตามปกติ ควรติดตามประเมินซ้ำทุก 6 เดือน',
  watch:  'ผลการประเมินอยู่ในกลุ่มเสี่ยง ควรติดตามอย่างใกล้ชิด และส่งเสริมการพูดคุยเปิดเผยความรู้สึก ประเมินซ้ำภายใน 1 เดือน',
  urgent: 'ผลการประเมินพบว่ามีปัญหาสุขภาพจิต ควรส่งต่อพบนักจิตวิทยาหรือจิตแพทย์โดยเร็ว และติดตามเยี่ยมบ้านภายใน 1 สัปดาห์',
};

// Build question form
function buildQuestions() {
  const wrap = document.getElementById('questionsWrap');
  if (!wrap) return;
  wrap.innerHTML = '';
  QUESTIONS.forEach((q, i) => {
    const row = document.createElement('div');
    row.className = 'question-item';
    row.id = 'q-row-' + q.id;

    const opts = SCALE.map((label, si) => `
      <div class="q-opt">
        <input type="radio" name="q${q.id}" id="q${q.id}_${si}" value="${si}" />
        <label for="q${q.id}_${si}" title="${label}">${si}</label>
      </div>`).join('');

    row.innerHTML = `
      <div class="q-num">${q.id}</div>
      <div class="q-text${q.negative ? ' q-negative' : ''}">${q.text}${q.negative ? ' <small style="color:var(--text-light)">(ด้านลบ)</small>' : ''}</div>
      <div class="q-options">${opts}</div>`;

    // Listen for changes
    row.querySelectorAll('input[type="radio"]').forEach(radio => {
      radio.addEventListener('change', updateProgress);
    });
    wrap.appendChild(row);
  });
}

function updateProgress() {
  let answered = 0;
  QUESTIONS.forEach(q => {
    if (document.querySelector(`input[name="q${q.id}"]:checked`)) answered++;
    const row = document.getElementById('q-row-' + q.id);
    if (row) {
      row.classList.toggle('answered', !!document.querySelector(`input[name="q${q.id}"]:checked`));
    }
  });
  const pct = Math.round((answered / QUESTIONS.length) * 100);
  document.getElementById('progressBar').style.width = pct + '%';
  document.getElementById('progressText').textContent = `${answered} / ${QUESTIONS.length} ข้อ`;
}

document.getElementById('btnSubmitScan')?.addEventListener('click', () => {
  const name = document.getElementById('inp-name').value.trim();
  if (!name) { alert('กรุณากรอกชื่อ-นามสกุลผู้รับการประเมิน'); return; }

  let unanswered = [];
  QUESTIONS.forEach(q => {
    if (!document.querySelector(`input[name="q${q.id}"]:checked`)) unanswered.push(q.id);
  });
  if (unanswered.length > 0) {
    alert(`กรุณาตอบคำถามให้ครบทุกข้อ\nยังขาดข้อที่: ${unanswered.join(', ')}`);
    return;
  }

  let total = 0;
  QUESTIONS.forEach(q => {
    const val = parseInt(document.querySelector(`input[name="q${q.id}"]:checked`).value);
    total += getScore(val, q.negative);
  });

  const level = getLevel(total);
  showScanResult({ name, total, level,
    age:     document.getElementById('inp-age').value,
    gender:  document.getElementById('inp-gender').value,
    village: document.getElementById('inp-village').value,
    phone:   document.getElementById('inp-phone').value,
  });
});

document.getElementById('btnClearScan')?.addEventListener('click', () => {
  if (confirm('ต้องการล้างข้อมูลทั้งหมดหรือไม่?')) {
    document.querySelectorAll('#scan-form-wrap input[type="radio"]').forEach(r => r.checked = false);
    document.getElementById('inp-name').value = '';
    document.getElementById('inp-age').value = '';
    document.getElementById('inp-gender').value = '';
    document.getElementById('inp-village').value = '';
    document.getElementById('inp-phone').value = '';
    updateProgress();
    document.getElementById('scan-result-wrap').classList.add('hidden');
    document.getElementById('scan-form-wrap').classList.remove('hidden');
  }
});

let pendingResult = null;

function showScanResult(data) {
  pendingResult = data;
  document.getElementById('scan-form-wrap').classList.add('hidden');
  document.getElementById('scan-result-wrap').classList.remove('hidden');

  const icon  = document.getElementById('resultIcon');
  const title = document.getElementById('resultTitle');
  const name  = document.getElementById('resultName');
  const score = document.getElementById('resultScore');
  const desc  = document.getElementById('resultDesc');
  const header = document.getElementById('resultHeader');
  const gfill = document.getElementById('gaugeFill');
  const gneedle = document.getElementById('gaugeNeedle');

  icon.className  = 'result-icon ' + data.level;
  title.className = 'result-title ' + data.level;
  header.className = 'result-header ' + data.level;

  icon.textContent  = LEVEL_ICON[data.level];
  title.textContent = LEVEL_LABEL[data.level];
  name.textContent  = data.name + (data.age ? ` · อายุ ${data.age} ปี` : '');
  score.textContent = data.total;
  desc.textContent  = LEVEL_DESC[data.level];

  // Needle position: 0–60 → 0–100%
  const pct = Math.min(100, Math.round((data.total / 60) * 100));
  setTimeout(() => {
    document.getElementById('gaugeNeedle').style.left = pct + '%';
  }, 100);

  document.getElementById('scan-result-wrap').scrollIntoView({ behavior: 'smooth' });
}

document.getElementById('btnNewScan')?.addEventListener('click', () => {
  document.getElementById('scan-result-wrap').classList.add('hidden');
  document.getElementById('scan-form-wrap').classList.remove('hidden');
  document.querySelectorAll('#scan-form-wrap input[type="radio"]').forEach(r => r.checked = false);
  document.getElementById('inp-name').value = '';
  document.getElementById('inp-age').value = '';
  document.getElementById('inp-gender').value = '';
  document.getElementById('inp-village').value = '';
  document.getElementById('inp-phone').value = '';
  updateProgress();
  pendingResult = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

document.getElementById('btnSaveResult')?.addEventListener('click', () => {
  if (!pendingResult) return;
  const now = new Date();
  const dateStr = now.toLocaleDateString('th-TH');
  const newPt = {
    name:    pendingResult.name,
    age:     pendingResult.age || '-',
    gender:  pendingResult.gender || '-',
    village: pendingResult.village || 'ไม่ระบุ',
    score:   pendingResult.total,
    level:   pendingResult.level,
    date:    dateStr,
    nurse:   'อสส. สมศรี ใจดี',
    phone:   pendingResult.phone || '-',
  };
  patients.unshift(newPt);
  updateAlertCounts();
  alert(`บันทึกข้อมูลของ "${pendingResult.name}" เรียบร้อยแล้ว`);
  navigateTo('patients');
});

// ===== MOCK PATIENT DATA =====
const patients = [
  { name: 'นายสมชาย แก้วมณี',     age: 52, gender: 'ชาย',  village: 'ชุมชนริมคลองเตย',       score: 12, level: 'urgent', date: '15 มี.ค. 68', nurse: 'อสส. สมศรี ใจดี',   phone: '081-234-5678' },
  { name: 'นางสาวสุดา ทองดี',       age: 38, gender: 'หญิง', village: 'ชุมชนบ้านครัว',          score: 28, level: 'watch',  date: '14 มี.ค. 68', nurse: 'อสส. วิมล พรมราช', phone: '089-876-5432' },
  { name: 'นายประเสริฐ มีสุข',      age: 67, gender: 'ชาย',  village: 'ชุมชนท่าเรือคลองเตย',   score: 8,  level: 'urgent', date: '14 มี.ค. 68', nurse: 'อสส. สมศรี ใจดี',   phone: '082-111-2222' },
  { name: 'นางวันดี ศรีเจริญ',      age: 45, gender: 'หญิง', village: 'ชุมชนวัดสุทธิวราราม',   score: 41, level: 'normal', date: '13 มี.ค. 68', nurse: 'อสส. วิมล พรมราช', phone: '083-333-4444' },
  { name: 'นายวิทยา ดอกไม้',        age: 29, gender: 'ชาย',  village: 'ชุมชนพัฒนาการ',          score: 33, level: 'watch',  date: '13 มี.ค. 68', nurse: 'อสส. สมศรี ใจดี',   phone: '084-555-6666' },
  { name: 'นางมาลี จันทร์เพ็ญ',     age: 58, gender: 'หญิง', village: 'ชุมชนบ้านครัว',          score: 50, level: 'normal', date: '12 มี.ค. 68', nurse: 'อสส. สุมาลี ดำรง', phone: '085-777-8888' },
  { name: 'นายอนันต์ สุขสวัสดิ์',   age: 41, gender: 'ชาย',  village: 'ชุมชนริมคลองเตย',       score: 25, level: 'watch',  date: '12 มี.ค. 68', nurse: 'อสส. วิมล พรมราช', phone: '086-999-0000' },
  { name: 'นางสาวปรียา รักดี',       age: 22, gender: 'หญิง', village: 'ชุมชนพัฒนาการ',          score: 15, level: 'urgent', date: '11 มี.ค. 68', nurse: 'อสส. สุมาลี ดำรง', phone: '087-112-3344' },
  { name: 'นายณรงค์ ชัยมงคล',       age: 55, gender: 'ชาย',  village: 'ชุมชนท่าเรือคลองเตย',   score: 44, level: 'normal', date: '11 มี.ค. 68', nurse: 'อสส. สมศรี ใจดี',   phone: '088-223-4455' },
  { name: 'นางสาวนิภา เพชรแสง',     age: 34, gender: 'หญิง', village: 'ชุมชนวัดสุทธิวราราม',   score: 30, level: 'watch',  date: '10 มี.ค. 68', nurse: 'อสส. วิมล พรมราช', phone: '089-334-5566' },
  { name: 'นายสุรชัย วงศ์ศิริ',      age: 48, gender: 'ชาย',  village: 'ชุมชนบ้านครัว',          score: 52, level: 'normal', date: '10 มี.ค. 68', nurse: 'อสส. สุมาลี ดำรง', phone: '090-445-6677' },
  { name: 'นางศรีนวล เอี่ยมสะอาด',  age: 63, gender: 'หญิง', village: 'ชุมชนริมคลองเตย',       score: 26, level: 'watch',  date: '9 มี.ค. 68',  nurse: 'อสส. สมศรี ใจดี',   phone: '091-556-7788' },
  { name: 'นายพิชัย ใจกล้า',         age: 37, gender: 'ชาย',  village: 'ชุมชนพัฒนาการ',          score: 46, level: 'normal', date: '9 มี.ค. 68',  nurse: 'อสส. วิมล พรมราช', phone: '092-667-8899' },
  { name: 'นางอรอุมา สวัสดิ์ชัย',   age: 50, gender: 'หญิง', village: 'ชุมชนท่าเรือคลองเตย',   score: 39, level: 'normal', date: '8 มี.ค. 68',  nurse: 'อสส. สุมาลี ดำรง', phone: '093-778-9900' },
  { name: 'นายกิตติ โรจน์วิไล',      age: 43, gender: 'ชาย',  village: 'ชุมชนวัดสุทธิวราราม',   score: 22, level: 'watch',  date: '8 มี.ค. 68',  nurse: 'อสส. สมศรี ใจดี',   phone: '094-889-0011' },
  { name: 'นางสาวกมลชนก บุญมา',     age: 27, gender: 'หญิง', village: 'ชุมชนบ้านครัว',          score: 55, level: 'normal', date: '7 มี.ค. 68',  nurse: 'อสส. วิมล พรมราช', phone: '095-990-1122' },
  { name: 'นายสมบัติ แสงอรุณ',       age: 71, gender: 'ชาย',  village: 'ชุมชนริมคลองเตย',       score: 18, level: 'urgent', date: '7 มี.ค. 68',  nurse: 'อสส. สุมาลี ดำรง', phone: '096-001-2233' },
  { name: 'นางรัตนา พวงมาลัย',       age: 46, gender: 'หญิง', village: 'ชุมชนพัฒนาการ',          score: 48, level: 'normal', date: '6 มี.ค. 68',  nurse: 'อสส. สมศรี ใจดี',   phone: '097-112-3344' },
  { name: 'นายธนากร บุตรดี',          age: 33, gender: 'ชาย',  village: 'ชุมชนท่าเรือคลองเตย',   score: 36, level: 'normal', date: '6 มี.ค. 68',  nurse: 'อสส. วิมล พรมราช', phone: '098-223-4455' },
  { name: 'นางสาวอภิญญา ขาวสะอาด', age: 31, gender: 'หญิง', village: 'ชุมชนวัดสุทธิวราราม',   score: 29, level: 'watch',  date: '5 มี.ค. 68',  nurse: 'อสส. สุมาลี ดำรง', phone: '099-334-5566' },
];

function updateAlertCounts() {
  const urgent = patients.filter(p => p.level === 'urgent').length;
  const watch  = patients.filter(p => p.level === 'watch').length;
  const urgentEl       = document.getElementById('urgentCount');
  const watchEl        = document.getElementById('watchCount');
  const badge          = document.getElementById('alertBadge');
  const notif          = document.querySelector('.notif-badge');
  const bottomBadge    = document.getElementById('bottomAlertBadge');
  if (urgentEl)    urgentEl.textContent    = urgent;
  if (watchEl)     watchEl.textContent     = watch;
  if (badge)       badge.textContent       = urgent;
  if (notif)       notif.textContent       = urgent;
  if (bottomBadge) bottomBadge.textContent = urgent;
}

// ===== ALERTS PAGE =====
function renderAlerts(filter) {
  const list = document.getElementById('alertsList');
  if (!list) return;

  const iconsMap = {
    urgent: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    watch:  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`,
    normal: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  };

  const filtered = filter === 'all' ? patients : patients.filter(p => p.level === filter);
  updateAlertCounts();

  if (filtered.length === 0) {
    list.innerHTML = '<div style="text-align:center;padding:40px;color:var(--text-muted)">ไม่มีรายการ</div>';
    return;
  }

  list.innerHTML = filtered.map((p, i) => `
    <div class="alert-card ${p.level}">
      <div class="alert-level-icon">${iconsMap[p.level]}</div>
      <div class="alert-card-body">
        <div class="alert-card-name">${p.name}</div>
        <div class="alert-card-meta">
          อายุ ${p.age} ปี · ${p.village} · ประเมินโดย ${p.nurse} · ${p.date}
        </div>
      </div>
      <span class="alert-badge ${p.level}">${LEVEL_LABEL[p.level]}</span>
      <div class="alert-card-score">
        <div class="score-num">${p.score}</div>
        <div class="score-lbl">คะแนน</div>
      </div>
    </div>`).join('');
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    renderAlerts(btn.getAttribute('data-filter'));
  });
});

// ===== PATIENTS TABLE =====
function renderPatients(search = '', statusF = '') {
  const tbody = document.getElementById('patientsBody');
  const info  = document.getElementById('tableInfo');
  if (!tbody) return;

  let data = patients;
  if (search) {
    const q = search.toLowerCase();
    data = data.filter(p => p.name.toLowerCase().includes(q) || p.village.toLowerCase().includes(q));
  }
  if (statusF) {
    data = data.filter(p => LEVEL_LABEL[p.level] === statusF);
  }

  tbody.innerHTML = data.map((p, i) => `
    <tr>
      <td style="color:var(--text-light)">${i + 1}</td>
      <td><strong>${p.name}</strong></td>
      <td>${p.age}</td>
      <td>${p.gender}</td>
      <td>${p.village}</td>
      <td style="font-weight:700;font-size:1rem">${p.score}</td>
      <td><span class="badge ${p.level}">${LEVEL_LABEL[p.level]}</span></td>
      <td style="color:var(--text-muted)">${p.date}</td>
      <td style="color:var(--text-muted);font-size:.82rem">${p.nurse}</td>
      <td><button class="table-btn" onclick="showPatientModal(${patients.indexOf(p)})">ดูรายละเอียด</button></td>
    </tr>`).join('');

  if (info) info.textContent = `แสดง ${data.length} จาก ${patients.length} รายการ`;
}

function showPatientModal(idx) {
  const p = patients[idx];
  if (!p) return;
  document.getElementById('modalName').textContent = p.name;
  document.getElementById('modalBody').innerHTML = `
    <div class="modal-detail-row"><div class="modal-detail-label">ชื่อ-นามสกุล</div><div class="modal-detail-value">${p.name}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">อายุ</div><div class="modal-detail-value">${p.age} ปี</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">เพศ</div><div class="modal-detail-value">${p.gender}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">ชุมชน</div><div class="modal-detail-value">${p.village}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">เบอร์โทร</div><div class="modal-detail-value">${p.phone}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">คะแนน T-GMHA-15</div><div class="modal-detail-value"><strong style="font-size:1.2rem">${p.score}</strong> / 60</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">สถานะ</div><div class="modal-detail-value"><span class="badge ${p.level}">${LEVEL_LABEL[p.level]}</span></div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">วันที่ประเมิน</div><div class="modal-detail-value">${p.date}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">อสส. ผู้ดูแล</div><div class="modal-detail-value">${p.nurse}</div></div>
    <div class="modal-detail-row"><div class="modal-detail-label">คำแนะนำ</div><div class="modal-detail-value" style="line-height:1.7">${LEVEL_DESC[p.level]}</div></div>`;
  document.getElementById('patientModal').classList.remove('hidden');
}

document.getElementById('modalClose')?.addEventListener('click', () => {
  document.getElementById('patientModal').classList.add('hidden');
});
document.getElementById('patientModal')?.addEventListener('click', (e) => {
  if (e.target === e.currentTarget) document.getElementById('patientModal').classList.add('hidden');
});

document.getElementById('patientSearch')?.addEventListener('input', e => {
  renderPatients(e.target.value, document.getElementById('statusFilter').value);
});
document.getElementById('statusFilter')?.addEventListener('change', e => {
  renderPatients(document.getElementById('patientSearch').value, e.target.value);
});

// ===== DASHBOARD =====
let chartInstances = {};

function destroyChart(id) {
  if (chartInstances[id]) { chartInstances[id].destroy(); delete chartInstances[id]; }
}

function renderDashboard() {
  renderRecentAlerts();
  setTimeout(() => {
    renderMonthlyChart();
    renderStatusChart();
  }, 50);
}

function renderRecentAlerts() {
  const wrap = document.getElementById('recentAlerts');
  if (!wrap) return;
  const top = patients.filter(p => p.level !== 'normal').slice(0, 6);
  wrap.innerHTML = top.map(p => `
    <div class="alert-row">
      <div class="alert-dot ${p.level}"></div>
      <div class="alert-info">
        <div class="alert-info-name">${p.name}</div>
        <div class="alert-info-meta">${p.village} · ${p.date}</div>
      </div>
      <span class="alert-badge ${p.level}">${LEVEL_LABEL[p.level]}</span>
      <div class="alert-time">${p.score} คะแนน</div>
    </div>`).join('');
}

function renderMonthlyChart() {
  destroyChart('monthly');
  const ctx = document.getElementById('monthlyChart');
  if (!ctx) return;
  chartInstances['monthly'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['ต.ค.', 'พ.ย.', 'ธ.ค.', 'ม.ค.', 'ก.พ.', 'มี.ค.'],
      datasets: [
        { label: 'ปกติ',       data: [28, 32, 30, 35, 36, 28], backgroundColor: '#1a7a45cc', borderRadius: 4 },
        { label: 'เฝ้าระวัง',  data: [8, 7, 9, 7, 6, 5],       backgroundColor: '#d97706cc', borderRadius: 4 },
        { label: 'ด่วน',       data: [3, 2, 4, 3, 2, 3],       backgroundColor: '#dc2626cc', borderRadius: 4 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position: 'top', labels: { font: { family: 'Sarabun, sans-serif', size: 12 }, boxWidth: 12 } } },
      scales: {
        x: { stacked: true, grid: { display: false }, ticks: { font: { family: 'Sarabun, sans-serif' } } },
        y: { stacked: true, beginAtZero: true, ticks: { font: { family: 'Sarabun, sans-serif' } } },
      },
    },
  });
}

function renderStatusChart() {
  destroyChart('status');
  const ctx = document.getElementById('statusChart');
  if (!ctx) return;
  chartInstances['status'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['ปกติ', 'เฝ้าระวัง', 'ด่วน'],
      datasets: [{ data: [189, 42, 17], backgroundColor: ['#1a7a45', '#d97706', '#dc2626'], borderWidth: 0, hoverOffset: 6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '65%',
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => ` ${ctx.label}: ${ctx.parsed} คน (${Math.round(ctx.parsed/248*100)}%)` } },
      },
    },
  });
  const legend = document.getElementById('donutLegend');
  if (legend) {
    legend.innerHTML = [
      { c: '#1a7a45', l: 'ปกติ',      v: 189 },
      { c: '#d97706', l: 'เฝ้าระวัง', v: 42  },
      { c: '#dc2626', l: 'ด่วน',       v: 17  },
    ].map(x => `<div class="legend-item"><div class="legend-dot" style="background:${x.c}"></div><span>${x.l} <strong>${x.v}</strong> คน</span></div>`).join('');
  }
}

// ===== REPORTS =====
function renderReports() {
  setTimeout(() => {
    destroyChart('trend'); destroyChart('rdot'); destroyChart('village'); destroyChart('age');
    renderTrendChart(); renderReportDonut(); renderVillageChart(); renderAgeChart();
  }, 50);
}

function renderTrendChart() {
  const ctx = document.getElementById('trendChart');
  if (!ctx) return;
  chartInstances['trend'] = new Chart(ctx, {
    type: 'line',
    data: {
      labels: ['ต.ค. 67', 'พ.ย. 67', 'ธ.ค. 67', 'ม.ค. 68', 'ก.พ. 68', 'มี.ค. 68'],
      datasets: [
        { label: 'ปกติ',       data: [28,32,30,35,36,28], borderColor:'#1a7a45', backgroundColor:'#1a7a4520', tension:.4, fill:true, pointBackgroundColor:'#1a7a45' },
        { label: 'เฝ้าระวัง',  data: [8,7,9,7,6,5],       borderColor:'#d97706', backgroundColor:'#d9770615', tension:.4, fill:true, pointBackgroundColor:'#d97706' },
        { label: 'ด่วน',       data: [3,2,4,3,2,3],       borderColor:'#dc2626', backgroundColor:'#dc262615', tension:.4, fill:true, pointBackgroundColor:'#dc2626' },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { position:'top', labels: { font:{ family:'Sarabun,sans-serif', size:12 }, boxWidth:12 } } },
      scales: {
        x: { grid: { color:'#e2e8e4' }, ticks:{ font:{family:'Sarabun,sans-serif'} } },
        y: { beginAtZero:true, grid:{ color:'#e2e8e4' }, ticks:{ font:{family:'Sarabun,sans-serif'} } },
      },
    },
  });
}

function renderReportDonut() {
  const ctx = document.getElementById('reportDonut');
  if (!ctx) return;
  chartInstances['rdot'] = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['ปกติ', 'เฝ้าระวัง', 'ด่วน'],
      datasets: [{ data:[189,42,17], backgroundColor:['#1a7a45','#d97706','#dc2626'], borderWidth:0, hoverOffset:6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout:'60%',
      plugins: { legend: { position:'bottom', labels:{ font:{family:'Sarabun,sans-serif',size:12}, boxWidth:12, padding:16 } } },
    },
  });
}

function renderVillageChart() {
  const ctx = document.getElementById('villageChart');
  if (!ctx) return;
  chartInstances['village'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['บ้านครัว', 'ริมคลองเตย', 'วัดสุทธิ', 'พัฒนาการ', 'ท่าเรือ'],
      datasets: [
        { label:'ปกติ',       data:[42,35,38,41,33], backgroundColor:'#1a7a45', borderRadius:4 },
        { label:'เฝ้าระวัง',  data:[9,10,8,7,8],     backgroundColor:'#d97706', borderRadius:4 },
        { label:'ด่วน',       data:[2,4,3,4,4],       backgroundColor:'#dc2626', borderRadius:4 },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend:{ position:'top', labels:{ font:{family:'Sarabun,sans-serif',size:12}, boxWidth:12 } } },
      scales: {
        x: { stacked:true, grid:{display:false}, ticks:{font:{family:'Sarabun,sans-serif'}} },
        y: { stacked:true, beginAtZero:true, ticks:{font:{family:'Sarabun,sans-serif'}} },
      },
    },
  });
}

function renderAgeChart() {
  const ctx = document.getElementById('ageChart');
  if (!ctx) return;
  chartInstances['age'] = new Chart(ctx, {
    type: 'bar',
    data: {
      labels: ['< 20', '20–29', '30–39', '40–49', '50–59', '60+'],
      datasets: [{ label:'จำนวนคน', data:[8,32,58,65,52,33], backgroundColor:'#1a7a45bb', borderRadius:6 }],
    },
    options: {
      responsive: true, maintainAspectRatio: false, indexAxis:'y',
      plugins: { legend:{display:false} },
      scales: {
        x: { beginAtZero:true, grid:{color:'#e2e8e4'}, ticks:{font:{family:'Sarabun,sans-serif'}} },
        y: { grid:{display:false}, ticks:{font:{family:'Sarabun,sans-serif',size:12}} },
      },
    },
  });
}

// ===== INIT =====
buildQuestions();
updateAlertCounts();
navigateTo('dashboard');

// ===== CAMERA (QR / ID Card) =====
let cameraStream = null;

document.getElementById('btnOpenCamera')?.addEventListener('click', async () => {
  document.getElementById('cameraOverlay').classList.remove('hidden');
  try {
    cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    document.getElementById('cameraFeed').srcObject = cameraStream;
  } catch (e) {
    document.getElementById('cameraHint').textContent = 'ไม่สามารถเปิดกล้องได้: ' + e.message;
  }
});

function stopCamera() {
  if (cameraStream) { cameraStream.getTracks().forEach(t => t.stop()); cameraStream = null; }
}

document.getElementById('btnCloseCamera')?.addEventListener('click', () => {
  stopCamera();
  document.getElementById('cameraOverlay').classList.add('hidden');
});

document.getElementById('btnCapture')?.addEventListener('click', () => {
  stopCamera();
  document.getElementById('cameraOverlay').classList.add('hidden');
  simulateIDCardScan();
});

function simulateIDCardScan() {
  const names = ['นายอาทิตย์ แสงทอง','นางสาวพิมพ์ใจ ดวงดี','นายอดิศร บุญเรือง','นางกาญจนา สุขใส','นายเอกชัย วิไลพร'];
  const villages = ['ชุมชนบ้านครัว','ชุมชนริมคลองเตย','ชุมชนวัดสุทธิวราราม','ชุมชนพัฒนาการ','ชุมชนท่าเรือคลองเตย'];
  const picked = names[Math.floor(Math.random() * names.length)];
  const age = Math.floor(Math.random() * 50) + 18;
  document.getElementById('inp-name').value = picked;
  document.getElementById('inp-age').value = age;
  document.getElementById('inp-gender').value = picked.startsWith('นาง') && !picked.startsWith('นางสาว') ? 'หญิง' : picked.startsWith('นางสาว') ? 'หญิง' : 'ชาย';
  document.getElementById('inp-village').value = villages[Math.floor(Math.random() * villages.length)];
  document.getElementById('scanFilledBadge').classList.remove('hidden');
}

document.getElementById('btnDemoScan')?.addEventListener('click', () => {
  // Step 1: กรอกข้อมูลผู้ป่วยอัตโนมัติ
  simulateIDCardScan();
  // Step 2: เปิด OMR modal แล้ว auto-scan
  document.getElementById('omrModal').classList.remove('hidden');
  buildOMRSheet();
  setTimeout(() => runOMRScan(), 500);
});

// ===== OMR SCANNER =====
let omrStream = null;
let omrAnswers = [];  // array of 0-3 per question

// Build OMR sheet
function buildOMRSheet() {
  // ID bubbles
  const idWrap = document.getElementById('omrIdBubbles');
  if (idWrap) {
    idWrap.innerHTML = Array.from({length:6}, (_,i) =>
      `<div class="omr-id-bubble${i===0||i===2||i===4?' filled':''}" data-idx="${i}">${i===0||i===2||i===4?'●':''}</div>`
    ).join('');
  }
  // Questions
  const qWrap = document.getElementById('omrQuestions');
  if (!qWrap) return;
  const labels = ['0','1','2','3'];
  qWrap.innerHTML = QUESTIONS.map((q, i) => {
    const shortText = q.text.length > 20 ? q.text.substring(0, 20) + '…' : q.text;
    const bubbles = labels.map((l, si) =>
      `<div class="omr-bubble" data-q="${i}" data-v="${si}" onclick="omrToggleBubble(this)">${l}</div>`
    ).join('');
    return `<div class="omr-q-row">
      <div class="omr-q-num">${i+1}.</div>
      <div class="omr-q-bubbles">${bubbles}</div>
      <div class="omr-q-label">${shortText}</div>
    </div>`;
  }).join('');
}

window.omrToggleBubble = function(el) {
  const qi = parseInt(el.getAttribute('data-q'));
  // clear siblings
  el.closest('.omr-q-bubbles').querySelectorAll('.omr-bubble').forEach(b => b.classList.remove('marked'));
  el.classList.add('marked');
};

document.getElementById('btnOpenOMR')?.addEventListener('click', async () => {
  document.getElementById('omrModal').classList.remove('hidden');
  buildOMRSheet();
  // Try to start camera
  try {
    omrStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
    const video = document.getElementById('omrVideo');
    video.srcObject = omrStream;
    document.getElementById('omrPlaceholder').classList.add('hidden');
  } catch(e) {
    // camera unavailable — that's okay, demo mode still works
  }
});

document.getElementById('omrClose')?.addEventListener('click', () => {
  if (omrStream) { omrStream.getTracks().forEach(t => t.stop()); omrStream = null; }
  document.getElementById('omrModal').classList.add('hidden');
  document.getElementById('omrResultBar').classList.add('hidden');
  document.getElementById('omrScanning').classList.remove('hidden');
  document.getElementById('omrDone').classList.add('hidden');
});

document.getElementById('btnOMRCapture')?.addEventListener('click', () => {
  runOMRScan();
});

function runOMRScan() {
  const resultBar = document.getElementById('omrResultBar');
  const scanningEl = document.getElementById('omrScanning');
  const doneEl = document.getElementById('omrDone');

  resultBar.classList.remove('hidden');
  scanningEl.classList.remove('hidden');
  doneEl.classList.add('hidden');

  // Simulate OMR scanning animation: highlight bubbles one by one
  const qWrap = document.getElementById('omrQuestions');
  const rows = qWrap ? qWrap.querySelectorAll('.omr-q-row') : [];

  // Generate random answers for demo (or read from marked bubbles)
  omrAnswers = QUESTIONS.map((q, i) => {
    const marked = rows[i]?.querySelector('.omr-bubble.marked');
    if (marked) return parseInt(marked.getAttribute('data-v'));
    // simulate realistic distribution: positive questions tend higher, negative tend lower
    return q.negative ? Math.floor(Math.random()*2) : 2 + Math.floor(Math.random()*2);
  });

  let idx = 0;
  function highlightNext() {
    if (idx >= QUESTIONS.length) {
      // Done
      scanningEl.classList.add('hidden');
      doneEl.classList.remove('hidden');
      document.getElementById('omrDetectedAnswers').textContent = `${QUESTIONS.length}/${QUESTIONS.length} ข้อ`;

      // Show detected answers on sheet
      rows.forEach((row, i) => {
        row.querySelectorAll('.omr-bubble').forEach(b => b.classList.remove('scanned-highlight', 'marked'));
        const v = omrAnswers[i];
        const bubble = row.querySelector(`.omr-bubble[data-v="${v}"]`);
        if (bubble) bubble.classList.add('scanned-highlight', 'marked');
      });
      return;
    }
    const row = rows[idx];
    if (row) {
      row.querySelectorAll('.omr-bubble').forEach(b => b.classList.remove('scanned-highlight'));
      const v = omrAnswers[idx];
      const bubble = row.querySelector(`.omr-bubble[data-v="${v}"]`);
      if (bubble) bubble.classList.add('scanned-highlight');
    }
    idx++;
    setTimeout(highlightNext, 80);
  }
  setTimeout(highlightNext, 400);
}

document.getElementById('btnApplyOMR')?.addEventListener('click', () => {
  if (!omrAnswers.length) return;

  // Apply answers to the actual question form
  QUESTIONS.forEach((q, i) => {
    const radio = document.querySelector(`input[name="q${q.id}"][value="${omrAnswers[i]}"]`);
    if (radio) {
      radio.checked = true;
      const row = document.getElementById('q-row-' + q.id);
      if (row) row.classList.add('answered');
    }
  });
  updateProgress();

  // Close OMR modal
  if (omrStream) { omrStream.getTracks().forEach(t => t.stop()); omrStream = null; }
  document.getElementById('omrModal').classList.add('hidden');
  document.getElementById('omrResultBar').classList.add('hidden');
  document.getElementById('omrScanning').classList.remove('hidden');
  document.getElementById('omrDone').classList.add('hidden');

  // Show visual feedback
  document.getElementById('scanFilledBadge').textContent = '';
  document.getElementById('scanFilledBadge').innerHTML = `
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:13px;height:13px">
      <path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>
    </svg>
    อ่านผล OMR แล้ว — ${QUESTIONS.length}/${QUESTIONS.length} ข้อ`;
  document.getElementById('scanFilledBadge').classList.remove('hidden');

  // Scroll to question form
  document.getElementById('questionsWrap')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
