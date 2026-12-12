(() => {
  const $ = (s) => document.querySelector(s);
  const modal = $("#modal-backdrop"), content = $("#modal-content");
  const STORE = "riazi-yar-sevom-progress-v1";
  let supabase = null, user = null;
  let state = loadState();

  function loadState() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {points:0, lessons:0, badges:[], done:[]} }
    catch { return {points:0, lessons:0, badges:[], done:[]} }
  }
  function saveState() {
    localStorage.setItem(STORE, JSON.stringify(state));
    renderStats();
    if (supabase && user) syncProgress();
  }
  const fa = n => new Intl.NumberFormat("fa-IR").format(n);
  function renderStats() {
    $("#points-total").textContent = fa(state.points);
    $("#badges-total").textContent = fa(state.badges.length);
    $("#lessons-total").textContent = fa(state.lessons);
    const pct = Math.min(100, Math.round(state.done.length / 8 * 100));
    $("#progress-percent").textContent = fa(pct) + "٪";
    $("#progress-ring").style.background = `conic-gradient(#6b5ce7 ${pct*3.6}deg,#fff 0deg)`;
    $("#progress-caption").textContent = pct ? `${fa(state.done.length)} بخش از ۸ بخش رو پشت سر گذاشتی. عالیه!` : "هنوز اول راهی؛ اولین تمرینت رو انجام بده!";
  }
  function openModal(html) { content.innerHTML = html; modal.hidden = false; $("#modal-close").focus(); }
  function closeModal() { modal.hidden = true; content.innerHTML = ""; }
  $("#modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", e => { if (e.target === modal) closeModal(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });

  const questions = {
    fractions: [
      {q:"یک پیتزا به ۴ قسمت مساوی تقسیم شده. اگر ۱ قسمت را بخوریم، چه کسری خورده‌ایم؟",a:["۱/۴","۲/۴","۳/۴","۴/۴"],c:0,ex:"یک قسمت از چهار قسمت مساوی یعنی یک‌چهارم."},
      {q:"در کسر ۳/۴، عدد پایین (مخرج) چه چیزی را نشان می‌دهد؟",a:["قسمت‌های رنگی","تعداد کل قسمت‌های مساوی","تعداد شکل‌ها","امتیاز"],c:1,ex:"مخرج تعداد همه‌ی قسمت‌های مساوی را نشان می‌دهد."},
      {q:"کدام کسر بزرگ‌تر است؟",a:["۱/۴","۳/۴","هر دو برابرند","نمی‌دانیم"],c:1,ex:"وقتی مخرج‌ها برابرند، صورت بزرگ‌تر کسر بزرگ‌تری می‌سازد."}
    ],
    multiply: [
      {q:"۳ دسته‌ی ۴ تایی، روی هم چندتا می‌شود؟",a:["۷","۱۰","۱۲","۱۴"],c:2,ex:"۴ + ۴ + ۴ = ۱۲، پس ۳ × ۴ = ۱۲."},
      {q:"۵ × ۲ چند می‌شود؟",a:["۷","۱۰","۱۲","۱۵"],c:1,ex:"پنج دسته‌ی دوتایی یعنی ۲ + ۲ + ۲ + ۲ + ۲ = ۱۰."},
      {q:"اگر ۴ جعبه و در هر جعبه ۳ مداد باشد، چند مداد داریم؟",a:["۷","۹","۱۲","۱۴"],c:2,ex:"۴ × ۳ = ۱۲ مداد."}
    ],
    pizza: [
      {q:"برای ساختن کسر ۲/۴ چند قسمت از چهار قسمت را رنگ می‌کنی؟",a:["۱ قسمت","۲ قسمت","۳ قسمت","۴ قسمت"],c:1,ex:"صورت کسر می‌گوید چند قسمت را انتخاب کنیم."}
    ],
    tables: [
      {q:"۷ × ۳ = ؟",a:["۱۸","۲۰","۲۱","۲۴"],c:2,ex:"سه دسته‌ی هفت‌تایی برابر ۲۱ است."},
      {q:"۶ × ۴ = ؟",a:["۲۰","۲۲","۲۴","۲۶"],c:2,ex:"۶ + ۶ + ۶ + ۶ = ۲۴."}
    ],
    shop: [
      {q:"هر مداد ۳ سکه است. قیمت ۴ مداد چند سکه می‌شود؟",a:["۷","۹","۱۲","۱۵"],c:2,ex:"۴ × ۳ = ۱۲ سکه."}
    ]
  };
  const titles = {fractions:"درس تعاملی کسرها",multiply:"درس تعاملی ضرب",pizza:"بازی پیتزای کسری",tables:"نشانه‌گیری جدول ضرب",shop:"فروشگاه ریاضی"};
  function startQuiz(kind) {
    const list = questions[kind] || questions.fractions;
    let index = 0, correct = 0;
    function draw(feedback="") {
      const q = list[index];
      if (!q) {
        const earned = correct * 10 + 5;
        state.points += earned; state.lessons += 1;
        if (!state.done.includes(kind)) state.done.push(kind);
        if (correct === list.length && !state.badges.includes(kind)) state.badges.push(kind);
        saveState();
        openModal(`<div class="eyebrow">آفرین قهرمان! 🎉</div><h2>تمرین تموم شد</h2><p>از ${fa(list.length)} سؤال، ${fa(correct)} پاسخ درست داشتی.</p><div class="question-box"><strong>+${fa(earned)} امتیاز</strong><p>به تلاش قشنگت افتخار کن!</p></div><button class="btn btn-primary" id="finish-btn">برگشت به خانه</button>`);
        $("#finish-btn").onclick = closeModal;
        return;
      }
      openModal(`<div class="eyebrow">${titles[kind]} · سؤال ${fa(index+1)} از ${fa(list.length)}</div><h2>${q.q}</h2><div class="question-box"><span>🤔</span><p>با دقت فکر کن و جواب درست رو انتخاب کن.</p></div><div class="answers">${q.a.map((a,i)=>`<button class="answer-btn" data-answer="${i}">${a}</button>`).join("")}</div><div class="feedback ${feedback ? (feedback.startsWith("درست")?"good":"bad"):""}" id="feedback">${feedback}</div><button class="btn btn-primary" id="next-btn" ${feedback?"":"hidden"}>${index === list.length-1 ? "دیدن نتیجه" : "سؤال بعدی"} ←</button>`);
      content.querySelectorAll("[data-answer]").forEach(btn => btn.addEventListener("click", () => {
        if (content.querySelector("[data-answer][disabled]")) return;
        const chosen = Number(btn.dataset.answer), isCorrect = chosen === q.c;
        if (isCorrect) correct++;
        content.querySelectorAll("[data-answer]").forEach(b => { b.disabled = true; if(Number(b.dataset.answer)===q.c)b.style.borderColor="#32b98b"; });
        $("#feedback").textContent = (isCorrect ? "درست گفتی! ⭐ " : "اشکالی نداره! ") + q.ex;
        $("#feedback").className = "feedback " + (isCorrect ? "good" : "bad");
        $("#next-btn").hidden = false;
      }));
      $("#next-btn").onclick = () => { index++; draw(); };
    }
    draw();
  }

  document.querySelectorAll("[data-open]").forEach(btn => btn.addEventListener("click", () => startQuiz(btn.dataset.open)));
  $("#continue-learning").addEventListener("click", () => startQuiz("fractions"));
  $("#profile-button").addEventListener("click", showProfile);
  function showProfile() {
    openModal(`<div class="eyebrow">پروفایل یادگیرنده</div><h2>سلام قهرمان ریاضی! 😊</h2><p>پیشرفتت در این مرورگر ذخیره می‌شه. برای همگام‌سازی بین دستگاه‌ها، اتصال Supabase رو در فایل تنظیمات فعال کن.</p><label>نام نمایشی</label><input class="field" id="display-name" placeholder="مثلاً آریا"><button class="btn btn-primary" id="save-name">ذخیره نام</button><p class="muted-note">اطلاعات حساس مثل نشانی، شماره تلفن یا نام کامل کودک لازم نیست.</p>`);
    $("#save-name").onclick = () => { localStorage.setItem("riazi-yar-display-name", $("#display-name").value.trim()); closeModal(); };
    $("#display-name").value = localStorage.getItem("riazi-yar-display-name") || "";
  }

  async function initSupabase() {
    const cfg = window.RIAZI_CONFIG || {};
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || !window.supabase) return;
    try {
      supabase = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
      const {data} = await supabase.auth.getSession();
      user = data.session?.user || null;
      $("#connection-status").innerHTML = `<i style="background:#32b98b"></i>${user ? "متصل به حساب" : "Supabase آماده است"}`;
      if (user) await loadRemoteProgress();
      supabase.auth.onAuthStateChange((_event, session) => { user = session?.user || null; });
    } catch (e) { console.warn("Supabase init:", e); }
  }
  async function loadRemoteProgress() {
    const {data,error} = await supabase.from("student_progress").select("points,lessons,badges,completed_topics").eq("user_id",user.id).maybeSingle();
    if (error) { console.warn(error.message); return; }
    if (data) {
      state = {points:data.points||0,lessons:data.lessons||0,badges:data.badges||[],done:data.completed_topics||[]};
      localStorage.setItem(STORE,JSON.stringify(state)); renderStats();
    }
  }
  let syncTimer;
  async function syncProgress() {
    clearTimeout(syncTimer);
    syncTimer = setTimeout(async () => {
      const payload = {user_id:user.id,points:state.points,lessons:state.lessons,badges:state.badges,completed_topics:state.done,updated_at:new Date().toISOString()};
      const {error} = await supabase.from("student_progress").upsert(payload,{onConflict:"user_id"});
      if(error) console.warn("ذخیره پیشرفت انجام نشد:",error.message);
    },500);
  }
  renderStats(); initSupabase();
})();