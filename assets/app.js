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
    if (!window.FORMSPREE_ID || window.FORMSPREE_ID === 'YOUR_FORM_ID') {
      return { ok: false, msg: 'Saved on this device (teacher email not set up yet).' };
    }
    try {
      const r = await fetch(`https://formspree.io/f/${window.FORMSPREE_ID}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ _subject: subject, ...entry })
      });
      return r.ok ? { ok: true, msg: 'Sent to your teacher ✔' } : { ok: false, msg: 'Saved, but sending failed. Try again later.' };
    } catch (e) { return { ok: false, msg: 'Saved, but you seem to be offline.' }; }
  },
  // Turkish text-to-speech using the device's built-in voice.
  voice: null,
  initVoice() {
    const pick = () => { this.voice = speechSynthesis.getVoices().find(v => /^tr/i.test(v.lang)) || null; };
    pick(); speechSynthesis.onvoiceschanged = pick;
  },
  say(text, rate = 0.8) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'tr-TR'; u.rate = rate; if (this.voice) u.voice = this.voice;
    speechSynthesis.speak(u);
  },
  shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  header(title) {
    // Quizzes from banks/ (Ali, Khayelihle) are not Turkish lessons: neutral header, no voice tip.
    const other = !!Q.get('bank');
    document.title = title + (other ? '' : ' · Türkçe');
    const h = document.createElement('header');
    h.innerHTML = `${other ? '<span>🎓 Lesson quiz</span>' : '<a href="index.html">🇹🇷 Türkçe</a>'}<span>${this.lesson ? 'Lesson ' + this.lesson : ''}</span><span class="who">👤 ${this.student()}</span>`;
    document.body.prepend(h);
    if (other || !('speechSynthesis' in window)) return;
    this.initVoice();
    setTimeout(() => { if (!this.voice) {
      const n = document.createElement('p'); n.className = 'warn';
      n.textContent = 'Tip: no Turkish voice found on this device. Sound may use an English accent. On a phone it usually works; on Windows add Turkish in Settings › Time & language › Speech.';
      document.querySelector('main')?.prepend(n);
    } }, 1500);
  },
  status(el, res) { el.textContent = res.msg; el.className = 'status ' + (res.ok ? 'ok' : 'info'); }
};
