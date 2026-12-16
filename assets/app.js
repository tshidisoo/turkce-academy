// Shared helpers: student identity, progress log, Formspree reporting, Turkish speech.
const Q = new URLSearchParams(location.search);
const App = {
  lesson: Q.get('l') ? parseInt(Q.get('l'), 10) : null,
  student() {
    if (Q.get('student')) localStorage.setItem('student', Q.get('student'));
    return localStorage.getItem('student') || window.DEFAULT_STUDENT;
  },
  course() { return Q.get('course') || window.COURSE; },
  async lessons() {
    if (!this._lessons) this._lessons = await fetch('lessons.json').then(r => r.json());
    return this._lessons;
  },
  async lessonData(n = this.lesson) { return (await this.lessons()).find(x => x.n === n); },
  log() { return JSON.parse(localStorage.getItem('progress') || '[]'); },
  // Records locally and emails the teacher through Formspree.
  async report(activity, fields = {}) {
    const entry = { student: this.student(), course: this.course(), lesson: this.lesson, activity,
      ...fields, time: new Date().toISOString() };
    const log = this.log(); log.push(entry); localStorage.setItem('progress', JSON.stringify(log));
    const subject = `[Progress] ${entry.student} · L${entry.lesson ?? '-'} · ${activity}` +
      (fields.score !== undefined ? ` · ${fields.score}/${fields.total}` : '');
    const bank = Q.get('bank'), formId = bank ? (window.FORMSPREE_BANK_IDS || {})[bank] : window.FORMSPREE_ID;
    if (!formId || formId === 'YOUR_FORM_ID') {
      return { ok: false, msg: 'Saved on this device (teacher email not set up yet).' };
    }
    try {
      const r = await fetch(`https://formspree.io/f/${formId}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: subject, ...entry })
      });
      return r.ok ? { ok: true, msg: 'Sent to your teacher ✔' } : { ok: false, msg: 'Saved, but sending failed. Try again later.' };
    } catch (e) { return { ok: false, msg: 'Saved, but you seem to be offline.' }; }
  },
  // Turkish audio: recorded clips (Emel voice, assets/audio/) first; the device's own voice only as a fallback.
  voice: null,
  clips: null,
  initVoice() {
    const pick = () => { this.voice = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)) || null; };
    pick(); speechSynthesis.onvoiceschanged = pick;
  },
  loadClips() {
    if (!this._clipsP) this._clipsP = fetch('assets/audio/index.json').then(r => r.ok ? r.json() : {}).catch(() => ({})).then(m => (this.clips = m));
    return this._clipsP;
  },
  norm(t) { return String(t).replace(/\s*\(.*?\)\s*/g, ' ').replace(/\.\.\.|…/g, '').replace(/\s+/g, ' ').trim(); },
  _audio: null,
  async say(text, rate = 0.8) {
    const m = await this.loadClips(), t = this.norm(text);
    if (this._audio) { this._audio.pause(); this._audio.onended = null; }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    // Whole phrase recorded? Otherwise try word by word (numbers like "üç yüz kırk beş lira").
    let files = m[t] ? [m[t]] : t.split(' ').map(w => m[w]);
    if (files.length && files.every(Boolean)) {
      const speed = rate < 0.75 ? 0.8 : 1;
      const play = i => { if (i >= files.length) return; const a = new Audio('assets/audio/' + files[i]); a.playbackRate = speed; a.onended = () => play(i + 1); a.onerror = () => this._tts(t, rate); this._audio = a; a.play().catch(() => {}); };
      return play(0);
    }
    this._tts(t, rate);
  },
  _tts(t, rate) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'tr-TR'; u.rate = rate; if (this.voice) u.voice = this.voice;
    speechSynthesis.speak(u);
  },
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  header(title) {
    // Quizzes from banks/ (Ali, Khayelihle) are not Turkish lessons: neutral header, no voice tip.
    const other = !!Q.get('bank');
    document.title = title + (other ? '' : ' · Türkçe');
    const h = document.createElement('header');
    const brand = other
      ? `<span class="brand"><span class="mark alt">🎓</span>${window.COURSE && window.COURSE !== 'Türkçe for Everyday Life' ? window.COURSE : 'Lesson quiz'}</span>`
      : '<a class="brand" href="index.html" title="All lessons"><span class="mark">Tü</span>Türkçe Academy</a>';
    h.innerHTML = `${brand}${this.lesson ? `<span class="crumb">Lesson ${this.lesson}</span>` : ''}<span class="who"><i>👤</i>${this.student()}</span>`;
    document.body.prepend(h);
    if (other || !('speechSynthesis' in window)) return;
    this.initVoice(); this.loadClips();
    setTimeout(async () => { const m = await this.loadClips(); if (!this.voice && !Object.keys(m).length) {
      const n = document.createElement('p'); n.className = 'warn';
      n.textContent = 'Tip: no Turkish voice found on this device. Sound may use an English accent. On a phone it usually works; on Windows add Turkish in Settings › Time & language › Speech.';
      document.querySelector('main')?.prepend(n);
    } }, 1500);
  },
  // Tap-to-choose chips that drive a hidden <select> (keeps the old form values).
  chips(chipsId, selectId) {
    const box = document.getElementById(chipsId), sel = document.getElementById(selectId);
    box.setAttribute('role', 'group');
    const mark = () => [...box.children].forEach(x => x.setAttribute('aria-pressed', x.classList.contains('on')));
    [...box.children].forEach((b, k) => b.onclick = () => { [...box.children].forEach(x => x.classList.remove('on')); b.classList.add('on'); sel.selectedIndex = k; mark(); });
    mark();
    const on = [...box.children].findIndex(b => b.classList.contains('on')); if (on >= 0) sel.selectedIndex = on;
  },
  // Pictures for words, so learners link the Turkish word to the thing, not to English.
  PICS: {araba:'🚗',arabalar:'🚗🚙',balık:'🐟',cami:'🕌',çay:'🍵',dolmuş:'🚐',ev:'🏠',evler:'🏘️',fırın:'🥖',göz:'👁️',gözler:'👀',dağ:'⛰️',hastane:'🏥',ılık:'🌡️',iş:'💼',jeton:'🪙',kahve:'☕',limon:'🍋',market:'🛒',nane:'🌿',otobüs:'🚌',otobüsler:'🚌🚌',öğle:'🕛',para:'💵',resim:'🖼️',su:'💧',şeker:'🍬',taksi:'🚕',uçak:'✈️',üzüm:'🍇',vapur:'⛴️',yol:'🛣️',zaman:'⏰',
    merhaba:'👋',teşekkürler:'🙏','güle güle':'👋','hoşça kal':'🚶',evet:'👍',hayır:'👎',tamam:'👌',ekmek:'🍞',eczane:'💊',öğretmen:'🧑‍🏫',soğuk:'🥶',köprü:'🌉',çiçek:'🌷',ağaç:'🌳',peynir:'🧀',
    kitap:'📕',kitaplar:'📚',elma:'🍎',elmalar:'🍎🍏',öğrenci:'🧑‍🎓',öğrenciler:'🧑‍🎓🧑‍🎓',kapı:'🚪',kapılar:'🚪🚪',okul:'🏫',okullar:'🏫🏫',gün:'☀️',günler:'📅',çocuk:'🧒',çocuklar:'👧🧒',şehir:'🏙️',şehirler:'🏙️🌆',kız:'👧',kızlar:'👧👧',köy:'🏡',köyler:'🏡🏡',masa:'🪑',masalar:'🪑🪑',simit:'🥯',simitler:'🥯🥯'},
  pic(w) { return this.PICS[String(w).toLocaleLowerCase('tr').trim()] || ''; },
  status(el, res) { el.textContent = res.msg; el.className = 'status ' + (res.ok ? 'ok' : 'info'); }
};
