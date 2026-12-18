(() => {
  const $ = (s) => document.querySelector(s);
  function ensureSharedNavigation() {
    const appShell = $(".app-shell");
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const home = path === "/" || path === "/index.html";
    const learning = path === "/learn" || path.startsWith("/learn/");
    document.documentElement.classList.add("global-navigation-enabled");
    document.body.classList.add("global-navigation-enabled");

    if (!document.querySelector("[data-global-navbar]")) {
      const navbar = document.createElement("header");
      navbar.className = "topbar home-topbar shared-navbar";
      navbar.dataset.globalNavbar = "";
      navbar.innerHTML = `
        <div class="home-navigation-group">
          <a class="brand home-brand" href="/" aria-label="صفحه اصلی">
            <img class="brand-logo" src="/assets/images/mars-logo.png" alt="" />
            <span class="brand-copy"><strong>آکادمی مارس</strong></span>
          </a>
          <nav class="main-navigation home-navigation" aria-label="پیمایش اصلی">
            <a href="/" id="home-nav-link"${home ? ' aria-current="page"' : ""}>خانه</a>
            <a href="/learn" id="learn-nav-link"${learning ? ' aria-current="page"' : ""}>درس‌ها</a>
            <a href="/#practice">آزمون‌ها</a>
            <a href="/learn#overall-progress">دستاوردها</a>
            <a href="/#about">درباره ما</a>
          </nav>
        </div>
        <div class="top-actions home-actions">
          <button class="icon-button" id="search-button" type="button" aria-label="جست‌وجو" title="جست‌وجو">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"></circle><path d="m16 16 5 5"></path></svg>
          </button>
          <button class="icon-button notification-button" id="notification-button" type="button" aria-label="اعلان‌ها" title="اعلان‌ها">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"></path><path d="M10 21h4"></path></svg>
          </button>
          <button class="icon-button theme-toggle" type="button" aria-pressed="false">
            <svg class="theme-icon-light" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"></circle><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42"></path></svg>
            <svg class="theme-icon-dark" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z"></path></svg>
          </button>
          <span class="connection home-connection" id="connection-status" title="وضعیت اتصال حساب" aria-live="polite"><i></i> در حال بررسی اتصال</span>
          <button class="register-button" id="register-button" type="button">ثبت‌نام</button>
          <div class="profile-control" id="profile-control">
            <button class="profile-button" id="profile-button" type="button" title="پروفایل یادگیرنده" aria-label="پروفایل یادگیرنده">
              <span class="profile-avatar" aria-hidden="true"><img src="/assets/icons/navigation/profile.png" alt="" /></span>
              <span class="profile-name" id="profile-name">دانش‌آموز</span>
            </button>
          </div>
        </div>`;
      if (!home)
        navbar
          .querySelectorAll(".home-actions > .icon-button:not(.theme-toggle)")
          .forEach((button) => button.remove());
      if (appShell) appShell.prepend(navbar);
      else document.body.prepend(navbar);
    }

    if (!document.querySelector(".mobile-bottom-nav")) {
      const bottomNav = document.createElement("nav");
      bottomNav.className = "mobile-bottom-nav";
      bottomNav.setAttribute("aria-label", "پیمایش موبایل");
      bottomNav.innerHTML = `
        <a class="mobile-bottom-nav-item" href="/" data-mobile-nav="home">
          <img src="/assets/icons/navigation/home.png" alt="" aria-hidden="true" /><span>خانه</span>
        </a>
        <a class="mobile-bottom-nav-item" href="/learn" data-mobile-nav="learning">
          <img src="/assets/icons/navigation/learning.png" alt="" aria-hidden="true" /><span>درس‌ها</span>
        </a>
        <a class="mobile-bottom-nav-item" href="/#practice" data-mobile-nav="practice">
          <img src="/assets/icons/navigation/practice.png" alt="" aria-hidden="true" /><span>مرور</span>
        </a>
        <a class="mobile-bottom-nav-item" href="/learn#overall-progress" data-mobile-nav="achievements">
          <img src="/assets/icons/navigation/achievements.png" alt="" aria-hidden="true" /><span>دستاوردها</span>
        </a>
        <button class="mobile-bottom-nav-item mobile-bottom-nav-profile" type="button" data-mobile-profile aria-label="پروفایل">
          <img src="/assets/icons/navigation/profile.png" alt="" aria-hidden="true" /><span>پروفایل</span>
        </button>`;
      document.body.append(bottomNav);
    }
  }
  ensureSharedNavigation();
  window.MarsAcademyTheme.setupToggle();
  const modal = $("#modal-backdrop"),
    content = $("#modal-content"),
    registerButton = $("#register-button"),
    profileButton = $("#profile-button"),
    profileControl = $("#profile-control"),
    learnPage = $("#learn-page"),
    unitNavigation = $("#unit-navigation"),
    courseContent = $("#course-content");
  const STORE = "riazi-yar-sevom-progress-v1";
  let supabaseClient = null,
    user = null,
    profileName = "",
    authReady = false,
    syncTimer = null;
  let state = loadState();

  function emptyState() {
    return { points: 0, lessons: 0, badges: [], done: [] };
  }
  function loadState() {
    try {
      return {
        ...emptyState(),
        ...(JSON.parse(localStorage.getItem(STORE)) || {}),
      };
    } catch {
      return emptyState();
    }
  }
  const fa = (n) => new Intl.NumberFormat("fa-IR").format(n);
  function renderStats() {
    const points = $("#points-total");
    const badges = $("#badges-total");
    const lessons = $("#lessons-total");
    const topics = $("#topics-total");
    if (points) points.textContent = fa(state.points);
    if (badges) badges.textContent = fa(state.badges.length);
    if (lessons) lessons.textContent = fa(state.lessons);
    if (topics) topics.textContent = fa(state.done.length);
    const ring = $("#progress-ring");
    const percent = $("#progress-percent");
    if (ring && percent) {
      const activityCount = Object.keys(questions).length;
      const pct = Math.min(
        100,
        Math.round((state.done.length / activityCount) * 100),
      );
      percent.textContent = fa(pct) + "٪";
      ring.style.setProperty("--progress-angle", `${pct * 3.6}deg`);
      ring.setAttribute("aria-label", `${fa(pct)}٪ پیشرفت فعالیت‌ها`);
      const caption = $("#progress-caption");
      if (caption)
        caption.textContent = pct
          ? `${fa(state.done.length)} فعالیت از ${fa(activityCount)} فعالیت انجام شده. آفرین!`
          : "اولین تمرینت رو انجام بده تا پیشرفتت رو ببینی.";
    }
    document.querySelectorAll("[data-progress-for]").forEach((item) => {
      const completed = state.done.includes(item.dataset.progressFor);
      const fill = item.querySelector("i");
      if (fill) fill.style.width = completed ? "100%" : "0%";
      const value = item.querySelector(".destination-progress-value");
      if (value) value.textContent = fa(completed ? 100 : 0) + "٪";
      item.setAttribute("aria-valuenow", completed ? "100" : "0");
    });
    renderContinueLearning();
  }
  function renderContinueLearning() {
    const container = $("#continue-learning-state");
    if (!container) return;

    const exercisesById = new Map(
      units.flatMap((unit) =>
        getUnitExercises(unit).map((activity) => [
          activity.id,
          { ...activity, unit },
        ]),
      ),
    );
    const completedExercises = new Set(
      (Array.isArray(state.done) ? state.done : []).filter((id) =>
        exercisesById.has(id),
      ),
    );
    const latestActivityId = (Array.isArray(state.done) ? state.done : [])
      .slice()
      .reverse()
      .find((id) => exercisesById.has(id));

    let markup;
    if (latestActivityId) {
      const { unit, title } = exercisesById.get(latestActivityId);
      const exercises = getUnitExercises(unit);
      const completedCount = exercises.filter(({ id }) =>
        completedExercises.has(id),
      ).length;
      const progress = Math.round((completedCount / exercises.length) * 100);

      markup = `<span class="continue-learning-label">آخرین درس با فعالیت ثبت‌شده</span>
        <h3>واحد ${fa(unit.number)}: ${escapeHtml(unit.title)}</h3>
        <p class="continue-learning-activity"><strong>آخرین فعالیت ثبت‌شده:</strong> ${escapeHtml(title)}</p>
        <div class="continue-learning-progress">
          <div class="continue-learning-progress-heading">
            <span>پیشرفت تمرین‌های این درس</span><strong>${fa(progress)}٪</strong>
          </div>
          <div class="continue-learning-progress-track" role="progressbar"
            aria-label="پیشرفت تمرین‌های واحد ${fa(unit.number)}: ${escapeHtml(unit.title)}"
            aria-valuemin="0" aria-valuemax="100" aria-valuenow="${progress}">
            <span style="width: ${progress}%"></span>
          </div>
        </div>
        <a class="continue-learning-action" href="/learn#unit-${unit.number}">
          <span>ادامه از همین‌جا</span><span aria-hidden="true">←</span>
        </a>`;
    } else if (Array.isArray(state.done) && state.done.length) {
      const suggestedUnit = units[0];
      markup = `<span class="continue-learning-label">یک پیشنهاد برای قدم بعدی</span>
        <h3>حالا وقت شروع یک درس تازه است!</h3>
        <p>فعالیت‌هایت ذخیره شده‌اند؛ برای یادگیری درس‌ها از ${escapeHtml(suggestedUnit.title)} شروع کن.</p>
        <a class="continue-learning-action" href="/learn#unit-${suggestedUnit.number}">
          <span>شروع ${escapeHtml(suggestedUnit.title)}</span><span aria-hidden="true">←</span>
        </a>`;
    } else {
      const suggestedUnit = units[0];
      markup = `<h3>هنوز سفری را شروع نکرده‌ای!</h3>
        <p>مقصدهای یادگیری را ببین و اولین درس ریاضی‌ات را با شادی شروع کن.</p>
        <a class="continue-learning-action" href="/learn#unit-${suggestedUnit.number}">
          <span>شروع ماجراجویی</span><span aria-hidden="true">←</span>
        </a>`;
    }

    if (container.innerHTML === markup) return;
    container.classList.add("is-updating");
    container.innerHTML = markup;
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        container.classList.remove("is-updating");
      }),
    );
  }
  function setConnection(text, ok = false) {
    $("#connection-status").innerHTML =
      `<i style="background:${ok ? "#32b98b" : "#ffb34e"}"></i>${text}`;
  }
  function openModal(html) {
    content.innerHTML = html;
    modal.hidden = false;
    $("#modal-close").focus();
  }
  function closeModal() {
    modal.hidden = true;
    content.innerHTML = "";
  }
  $("#modal-close").addEventListener("click", closeModal);
  modal.addEventListener("click", (e) => {
    if (e.target === modal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  const questions = {
    fractions: [
      {
        q: "یک پیتزا به ۴ قسمت مساوی تقسیم شده. اگر ۱ قسمت را بخوریم، چه کسری خورده‌ایم؟",
        a: ["۱/۴", "۲/۴", "۳/۴", "۴/۴"],
        c: 0,
        ex: "یک قسمت از چهار قسمت مساوی یعنی یک‌چهارم.",
      },
      {
        q: "در کسر ۳/۴، عدد پایین (مخرج) چه چیزی را نشان می‌دهد؟",
        a: [
          "قسمت‌های رنگی",
          "تعداد کل قسمت‌های مساوی",
          "تعداد شکل‌ها",
          "امتیاز",
        ],
        c: 1,
        ex: "مخرج تعداد همه‌ی قسمت‌های مساوی را نشان می‌دهد.",
      },
      {
        q: "کدام کسر بزرگ‌تر است؟",
        a: ["۱/۴", "۳/۴", "هر دو برابرند", "نمی‌دانیم"],
        c: 1,
        ex: "وقتی مخرج‌ها برابرند، صورت بزرگ‌تر کسر بزرگ‌تری می‌سازد.",
      },
    ],
    multiply: [
      {
        q: "۳ دسته‌ی ۴ تایی، روی هم چندتا می‌شود؟",
        a: ["۷", "۱۰", "۱۲", "۱۴"],
        c: 2,
        ex: "۴ + ۴ + ۴ = ۱۲، پس ۳ × ۴ = ۱۲.",
      },
      {
        q: "۵ × ۲ چند می‌شود؟",
        a: ["۷", "۱۰", "۱۲", "۱۵"],
        c: 1,
        ex: "پنج دسته‌ی دوتایی یعنی ۲ + ۲ + ۲ + ۲ + ۲ = ۱۰.",
      },
      {
        q: "اگر ۴ جعبه و در هر جعبه ۳ مداد باشد، چند مداد داریم؟",
        a: ["۷", "۹", "۱۲", "۱۴"],
        c: 2,
        ex: "۴ × ۳ = ۱۲ مداد.",
      },
    ],
    pizza: [
      {
        q: "برای ساختن کسر ۲/۴ چند قسمت از چهار قسمت را رنگ می‌کنی؟",
        a: ["۱ قسمت", "۲ قسمت", "۳ قسمت", "۴ قسمت"],
        c: 1,
        ex: "صورت کسر می‌گوید چند قسمت را انتخاب کنیم.",
      },
    ],
    tables: [
      {
        q: "۷ × ۳ = ؟",
        a: ["۱۸", "۲۰", "۲۱", "۲۴"],
        c: 2,
        ex: "سه دسته‌ی هفت‌تایی برابر ۲۱ است.",
      },
      {
        q: "۶ × ۴ = ؟",
        a: ["۲۰", "۲۲", "۲۴", "۲۶"],
        c: 2,
        ex: "۶ + ۶ + ۶ + ۶ = ۲۴.",
      },
    ],
    shop: [
      {
        q: "هر مداد ۳ سکه است. قیمت ۴ مداد چند سکه می‌شود؟",
        a: ["۷", "۹", "۱۲", "۱۵"],
        c: 2,
        ex: "۴ × ۳ = ۱۲ سکه.",
      },
    ],
  };
  const titles = {
    fractions: "درس تعاملی کسرها",
    multiply: "درس تعاملی ضرب",
    pizza: "بازی پیتزای کسری",
    tables: "نشانه‌گیری جدول ضرب",
    shop: "فروشگاه ریاضی",
  };
  const video = (title) => ["video", title];
  const exercise = (title) => ["exercise", title];
  const article = (title) => ["article", title];
  const units = [
    {
      number: 1,
      title: "آشنایی با ضرب",
      quizAfter: [4, 9, 12],
      groups: [
        {
          title: "ضرب به کمک گروه‌های برابر",
          activities: [
            video("گروه‌های برابر"),
            exercise("گروه‌های برابر"),
            video("آشنایی با ضرب"),
            exercise("درک ضرب با گروه‌های برابر"),
            video("ضرب به شکل جمع تکراری"),
            exercise("پیوند جمع تکراری با ضرب"),
          ],
        },
        {
          title: "ضرب روی محور اعداد",
          activities: [
            video("ضرب روی محور اعداد"),
            exercise("نمایش ضرب روی محور اعداد"),
          ],
        },
        {
          title: "ضرب با دسته‌های اشیا",
          activities: [
            video("ضرب به شکل گروه‌های برابر"),
            exercise("درک ضرب با دسته‌های اشیا"),
            exercise("ضرب با دسته‌های اشیا"),
            video("روش‌های دیگر ضرب"),
          ],
        },
        {
          title: "ضرب با چیدمان ردیفی",
          activities: [
            video("ضرب با چیدمان ردیفی"),
            exercise("درک ضرب با چیدمان ردیفی"),
            exercise("ضرب با چیدمان ردیفی"),
          ],
        },
        {
          title: "کاربرد ضرب در مسئله‌ها",
          activities: [
            video("ضرب در زندگی روزمره"),
            exercise("کاربرد ضرب در مسئله‌ها"),
          ],
        },
        {
          title: "خاصیت جابه‌جایی ضرب",
          activities: [
            video("خاصیت جابه‌جایی ضرب"),
            exercise("نمایش خاصیت جابه‌جایی ضرب"),
            exercise("درک خاصیت جابه‌جایی ضرب"),
            exercise("خاصیت جابه‌جایی ضرب"),
            article("پرسش‌های رایج درباره‌ی آشنایی با ضرب"),
          ],
        },
      ],
    },
    {
      number: 2,
      title: "ضرب یک‌رقمی",
      quizAfter: [4, 10, 12, 15],
      groups: [
        {
          title: "ضرب در صفر یا یک",
          activities: [exercise("ضرب در صفر یا یک")],
        },
        {
          title: "ضرب در ۲ یا ۴",
          activities: [
            exercise("ضرب در ۲"),
            exercise("ضرب در ۴"),
            exercise("ضرب در ۲ و ۴"),
          ],
        },
        {
          title: "ضرب در ۵ یا ۱۰",
          activities: [
            exercise("ضرب در ۵"),
            exercise("ضرب در ۱۰"),
            exercise("ضرب در ۵ و ۱۰"),
          ],
        },
        {
          title: "ضرب در ۳ یا ۶",
          activities: [
            exercise("ضرب در ۳"),
            exercise("ضرب در ۶"),
            exercise("ضرب در ۳ و ۶"),
          ],
        },
        {
          title: "خاصیت توزیع‌پذیری",
          activities: [
            video("خاصیت توزیع‌پذیری در ضرب"),
            video("ویژگی‌ها و الگوهای ضرب"),
            exercise("نمایش خاصیت توزیع‌پذیری"),
            exercise("خاصیت توزیع‌پذیری"),
          ],
        },
        {
          title: "ضرب در ۷، ۸ یا ۹",
          activities: [
            exercise("ضرب در ۷"),
            exercise("ضرب در ۸"),
            exercise("ضرب در ۹"),
          ],
        },
        {
          title: "ضرب یک‌رقمی",
          activities: [
            exercise("ضرب پایه"),
            article("پرسش‌های رایج درباره‌ی ضرب یک‌رقمی"),
          ],
        },
      ],
    },
    {
      number: 3,
      title: "جمع، تفریق و تخمین",
      quizAfter: [3, 9, 14, 16],
      groups: [
        {
          title: "گرد کردن به نزدیک‌ترین ۱۰ یا ۱۰۰",
          activities: [
            video("گرد کردن به نزدیک‌ترین ۱۰ روی محور اعداد"),
            video("گرد کردن به نزدیک‌ترین ۱۰۰ روی محور اعداد"),
            exercise("گرد کردن به نزدیک‌ترین ۱۰ یا ۱۰۰ روی محور اعداد"),
            video("گرد کردن به نزدیک‌ترین ۱۰ و ۱۰۰"),
            exercise("گرد کردن به نزدیک‌ترین ۱۰ یا ۱۰۰"),
            exercise("چالش گرد کردن به نزدیک‌ترین ۱۰ یا ۱۰۰"),
          ],
        },
        {
          title: "تخمین جمع عددهای چندرقمی",
          activities: [
            video("تخمین جمع عددهای چندرقمی"),
            exercise("تخمین جمع عددهای چندرقمی"),
          ],
        },
        {
          title: "روش‌های جمع عددهای دو و سه‌رقمی",
          activities: [
            video("باز کردن عددهای سه‌رقمی برای جمع"),
            exercise("باز کردن عددهای سه‌رقمی برای جمع"),
            video("جمع با دسته‌های ۱۰تایی و ۱۰۰تایی"),
            exercise("جمع با دسته‌های ۱۰تایی و ۱۰۰تایی"),
            video("جمع و تفریق روی محور اعداد"),
            exercise("جمع روی محور اعداد"),
            exercise("انتخاب روش برای جمع تا ۱۰۰۰"),
          ],
        },
        {
          title: "جمع با انتقال تا ۱۰۰۰",
          activities: [
            video("جمع عددهای سه‌رقمی با ارزش مکانی: بخش اول"),
            video("جمع عددهای سه‌رقمی با ارزش مکانی: بخش دوم"),
            video("جمع عددهای سه‌رقمی"),
            exercise("جمع تا ۱۰۰۰"),
          ],
        },
        {
          title: "تخمین تفریق عددهای چندرقمی",
          activities: [
            video("تخمین تفریق عددهای چندرقمی"),
            exercise("تخمین تفریق عددهای چندرقمی"),
          ],
        },
        {
          title: "روش‌های تفریق عددهای دو و سه‌رقمی",
          activities: [
            video("تفریق با باز کردن عددها"),
            exercise("باز کردن عددهای سه‌رقمی برای تفریق"),
            video("جمع و تفریق روی محور اعداد"),
            exercise("تفریق روی محور اعداد"),
            video("روش‌های تفریق عددهای سه‌رقمی"),
            exercise("انتخاب روش برای تفریق تا ۱۰۰۰"),
          ],
        },
        {
          title: "تفریق با انتقال تا ۱۰۰۰",
          activities: [
            video("نمونه‌ی تفریق عدد سه‌رقمی با انتقال"),
            video("تفریق عدد سه‌رقمی با انتقال"),
            video("نمونه‌ی تفریق عدد سه‌رقمی با دو بار انتقال"),
            video("نمونه‌ی تفریق عدد سه‌رقمی با انتقال از صفر"),
            exercise("تفریق تا ۱۰۰۰"),
          ],
        },
        {
          title: "پیدا کردن عدد گمشده در جمع و تفریق",
          activities: [
            video("پیدا کردن عدد گمشده در جمع سه‌رقمی تا ۱۰۰۰"),
            video("پیدا کردن عدد گمشده در تفریق سه‌رقمی تا ۱۰۰۰"),
            exercise("پیدا کردن عدد گمشده در جمع و تفریق تا ۱۰۰۰"),
          ],
        },
        {
          title: "مسئله‌های جمع و تفریق",
          activities: [
            video("مسئله‌های جمع سه‌رقمی"),
            video("مسئله‌های تفریق سه‌رقمی"),
            exercise("مسئله‌های جمع و تفریق تا ۱۰۰۰"),
            article("پرسش‌های رایج درباره‌ی جمع، تفریق و تخمین"),
          ],
        },
      ],
    },
    {
      number: 4,
      title: "آشنایی با تقسیم",
      quizAfter: [4, 8, 11, 15, 18],
      groups: [
        {
          title: "آشنایی با تقسیم",
          activities: [
            video("تقسیم به گروه‌های برابر"),
            exercise("تقسیم با دسته‌های اشیا"),
            video("نمایش تقسیم با چیدمان ردیفی"),
            exercise("تقسیم با چیدمان ردیفی"),
            exercise("تقسیم با شکل‌ها"),
          ],
        },
        {
          title: "تقسیم در مسئله‌ها",
          activities: [
            video("تقسیم در مسئله‌ها"),
            exercise("تقسیم در مسئله‌ها"),
          ],
        },
        {
          title: "پیوند ضرب و تقسیم",
          activities: [
            video("پیوند تقسیم با ضرب"),
            exercise("پیوند تقسیم با ضرب"),
            exercise("رابطه‌ی عبارت‌های ضرب و تقسیم"),
            exercise("خانواده‌های عددی"),
            video("مسئله‌ی ضرب: جای پارک"),
            video("مسئله‌ی تقسیم: ساختمان مدرسه"),
            exercise("مسئله‌های تقسیم با کمک ضرب"),
          ],
        },
        {
          title: "تقسیم بر ۱، ۲ یا ۴",
          activities: [
            exercise("تقسیم بر ۱"),
            exercise("تقسیم بر ۲"),
            exercise("تقسیم بر ۴"),
          ],
        },
        {
          title: "تقسیم بر ۵ یا ۱۰",
          activities: [exercise("تقسیم بر ۵"), exercise("تقسیم بر ۱۰")],
        },
        {
          title: "تقسیم بر ۳ یا ۶",
          activities: [exercise("تقسیم بر ۳"), exercise("تقسیم بر ۶")],
        },
        {
          title: "تقسیم بر ۷، ۸ یا ۹",
          activities: [
            exercise("تقسیم بر ۷"),
            exercise("تقسیم بر ۸"),
            exercise("تقسیم بر ۹"),
          ],
        },
        {
          title: "تقسیم یک‌رقمی",
          activities: [
            exercise("تقسیم پایه"),
            article("پرسش‌های رایج درباره‌ی آشنایی با تقسیم"),
          ],
        },
      ],
    },
    {
      number: 5,
      title: "آشنایی با کسرها",
      quizAfter: [3, 5, 10, 12],
      groups: [
        {
          title: "آشنایی با کسرها",
          activities: [
            video("آشنایی با کسرها"),
            video("بریدن شکل‌ها به قسمت‌های برابر"),
            exercise("بریدن شکل‌ها به قسمت‌های برابر"),
            video("مسئله‌ی کسرهای واحد"),
            exercise("شناخت کسرهای واحد"),
          ],
        },
        {
          title: "کسرها در مسئله‌ها",
          activities: [
            video("کسرها در مسئله‌ها"),
            exercise("کسرها در مسئله‌ها"),
          ],
        },
        {
          title: "معنای کسرها",
          activities: [
            video("شناخت صورت و مخرج"),
            video("شناخت کسرها"),
            exercise("شناخت کسرها"),
            video("شناخت کسرهای بزرگ‌تر از یک"),
            exercise("شناخت کسرهای بزرگ‌تر از یک"),
          ],
        },
        {
          title: "کسرها روی محور اعداد",
          activities: [
            video("پیوند محور اعداد با نوارهای کسری"),
            exercise("پیوند محور اعداد با نوارهای کسری"),
            video("کسرها روی محور اعداد"),
            video("ابزار نمایش کسرها روی محور اعداد"),
            exercise("کسرهای واحد روی محور اعداد"),
            exercise("کسرها روی محور اعداد"),
            video("پیدا کردن عدد یک روی محور اعداد"),
            exercise("پیدا کردن عدد یک روی محور اعداد"),
            video("کسرهای بزرگ‌تر از یک روی محور اعداد"),
            exercise("کسرهای بزرگ‌تر از یک روی محور اعداد"),
          ],
        },
        {
          title: "کسرها و عددهای کامل",
          activities: [
            video("نمایش عدد یک به شکل کسر"),
            video("پیوند کسرها با عدد یک"),
            exercise("پیوند کسرها با عدد یک"),
            video("عددهای کامل به شکل کسر"),
            video("نوشتن عددهای کامل به شکل کسر"),
            exercise("نوشتن عددهای کامل به شکل کسر"),
            article("پرسش‌های رایج درباره‌ی آشنایی با کسرها"),
          ],
        },
      ],
    },
    {
      number: 6,
      title: "کسرهای معادل و مقایسه کسرها",
      quizAfter: [6, 9],
      groups: [
        {
          title: "مقایسه‌ی کسرها",
          activities: [
            video("مقایسه‌ی کسرها با نشانه‌های بزرگ‌تر و کوچک‌تر"),
            video("مقایسه‌ی دیداری کسرها"),
            exercise("مقایسه‌ی کسرها با شکل"),
            exercise("مقایسه‌ی کسرها روی محور اعداد"),
            video("مقایسه‌ی کسرهایی با مخرج برابر"),
            exercise("مقایسه‌ی کسرهایی با مخرج برابر"),
            video("مقایسه‌ی کسرهای واحد"),
            video("مقایسه‌ی کسرهایی با صورت برابر"),
            exercise("مقایسه‌ی کسرهایی با صورت برابر"),
            exercise("مقایسه‌ی کسرهایی با صورت یا مخرج برابر"),
          ],
        },
        {
          title: "مقایسه‌ی کسرهای یک کل نابرابر",
          activities: [
            video("مقایسه‌ی کسرهای یک کل نابرابر: بخش اول"),
            video("مقایسه‌ی کسرهای یک کل نابرابر"),
            exercise("کسرهای یک کل نابرابر"),
          ],
        },
        {
          title: "کسرهای معادل",
          activities: [
            video("کسرهای معادل با شکل"),
            video("نمایش کسرهای معادل"),
            exercise("نمایش کسرهای معادل"),
            video("کسرهای معادل به شکل دیداری"),
            video("ساخت کسرهای معادل"),
            exercise("کسرهای معادل روی محور اعداد"),
            exercise("کسرهای معادل"),
            article("پرسش‌های رایج درباره‌ی کسرهای معادل و مقایسه‌ی کسرها"),
          ],
        },
      ],
    },
    {
      number: 7,
      title: "ادامه ضرب و تقسیم",
      quizAfter: [3, 6, 8],
      groups: [
        {
          title: "حروف و نشانه‌ها در عبارت‌های ضرب و تقسیم",
          activities: [
            video("عددهای نامعلوم در ضرب و تقسیم"),
            exercise("پیدا کردن عامل گمشده در ضرب یک‌رقمی"),
            exercise("پیدا کردن مقسوم یا مقسوم‌علیه گمشده"),
          ],
        },
        {
          title: "مسئله‌های ضرب و تقسیم",
          activities: [
            video("مسئله‌ی ضرب: مهمانی نوشابه"),
            video("مسئله‌ی تقسیم: بلوبری‌ها"),
            exercise("مسئله‌های ضرب و تقسیم تا ۱۰۰"),
          ],
        },
        {
          title: "خاصیت شرکت‌پذیری ضرب",
          activities: [
            video("خاصیت شرکت‌پذیری ضرب"),
            video("ویژگی‌های ضرب"),
            exercise("درک خاصیت شرکت‌پذیری ضرب"),
            exercise("خاصیت شرکت‌پذیری ضرب"),
            video("ساده‌کردن ضرب با خاصیت شرکت‌پذیری"),
            exercise("ضرب عدد دورقمی در عدد یک‌رقمی با خاصیت شرکت‌پذیری"),
          ],
        },
        {
          title: "ضرب در ده‌تایی‌ها",
          activities: [
            video("ضرب در مضرب‌های ۱۰"),
            exercise("ضرب در ده‌تایی‌ها"),
            video("مسئله‌ی ضرب در ده‌تایی‌ها"),
            exercise("مسئله‌های ضرب در ده‌تایی‌ها"),
            article("پرسش‌های رایج درباره‌ی ادامه‌ی ضرب و تقسیم"),
          ],
        },
      ],
    },
    {
      number: 8,
      title: "الگوهای حسابی و حل مسئله",
      quizAfter: [4, 8],
      groups: [
        {
          title: "عبارت‌های دورحله‌ای",
          activities: [
            video("ترتیب انجام عمل‌ها در عبارت‌های دورحله‌ای"),
            exercise("حل عبارت‌های دورحله‌ای"),
          ],
        },
        {
          title: "مسئله‌های تخمین دورحله‌ای",
          activities: [
            video("مسئله‌های تخمین دورحله‌ای"),
            exercise("مسئله‌های تخمین دورحله‌ای"),
          ],
        },
        {
          title: "مسئله‌های یک‌حله‌ای و دورحله‌ای",
          activities: [
            video("نوشتن عبارت برای مسئله‌های دورحله‌ای"),
            exercise("نمایش مسئله‌های دورحله‌ای با عبارت"),
            video("مسئله‌ی دورحله‌ای: شکلات"),
            video("مسئله‌ی دورحله‌ای: دویدن"),
            video("مسئله‌ی دورحله‌ای: سینما"),
            exercise("مسئله‌های دورحله‌ای"),
          ],
        },
        {
          title: "الگوهای حسابی",
          activities: [
            video("پیدا کردن الگو در عددها"),
            video("شناخت الگوهای عددی"),
            exercise("الگوهای ریاضی"),
            video("آشنایی با عددهای زوج و فرد"),
            video("الگوهای ضرب با عددهای زوج و فرد"),
            exercise("الگوهای عددهای زوج و فرد"),
            video("الگوها در جدول صدتایی"),
            exercise("الگوها در جدول صدتایی"),
            video("الگوها در جدول ضرب"),
            exercise("الگوها در جدول ضرب"),
            article("پرسش‌های رایج درباره‌ی الگوهای حسابی و حل مسئله"),
          ],
        },
      ],
    },
    {
      number: 9,
      title: "چهارضلعی‌ها",
      quizAfter: [],
      groups: [
        {
          title: "چهارضلعی‌ها",
          activities: [
            video("آشنایی با چهارضلعی‌ها"),
            article("شناخت چهارضلعی‌ها"),
            article("زاویه‌های راست در شکل‌ها"),
            exercise("شناخت چهارضلعی‌ها"),
            exercise("بررسی چهارضلعی‌ها"),
            exercise("دسته‌بندی چهارضلعی‌ها"),
            article("پرسش‌های رایج درباره‌ی چهارضلعی‌ها"),
          ],
        },
      ],
    },
    {
      number: 10,
      title: "مساحت",
      quizAfter: [4, 6, 9, 13],
      groups: [
        {
          title: "آشنایی با مساحت",
          activities: [exercise("درک مساحت")],
        },
        {
          title: "شمردن مربع‌های واحد برای پیدا کردن مساحت",
          activities: [
            video("آشنایی با مساحت و مربع‌های واحد"),
            video("اندازه‌گیری مستطیل‌ها با مربع‌های واحد گوناگون"),
            exercise("پیدا کردن مساحت با شمردن مربع‌های واحد"),
            exercise("مقایسه‌ی مساحت با مربع‌های واحد"),
            video("ساخت مستطیل با مساحت مشخص: بخش اول"),
            video("ساخت مستطیل با مساحت مشخص: بخش دوم"),
            exercise("ساخت مستطیل با مساحت مشخص"),
          ],
        },
        {
          title: "آشنایی با فرمول مساحت",
          activities: [
            video("شمردن مربع‌های واحد برای رسیدن به فرمول مساحت"),
            video("رسیدن از مربع‌های واحد به فرمول مساحت"),
            video("مساحت مستطیل‌های نیمه‌پوشیده"),
            exercise("مساحت مستطیل‌های نیمه‌پوشیده"),
            exercise("رسیدن از مربع‌های واحد به فرمول مساحت"),
          ],
        },
        {
          title: "ضرب برای پیدا کردن مساحت",
          activities: [
            video("شمردن مربع‌های واحد برای رسیدن به فرمول مساحت"),
            exercise("مساحت مستطیل‌ها"),
            video("پیدا کردن طول ضلع با داشتن مساحت"),
            exercise("پیدا کردن طول ضلع با داشتن مساحت"),
            video("مقایسه‌ی مساحت زمین‌ها"),
            exercise("مقایسه‌ی مساحت‌ها با ضرب"),
            article("مرور مساحت مستطیل‌ها"),
          ],
        },
        {
          title: "مساحت و خاصیت توزیع‌پذیری",
          activities: [
            video("مساحت و خاصیت توزیع‌پذیری"),
            exercise("نمایش مساحت با خاصیت توزیع‌پذیری"),
            exercise("حل مسئله‌ی مساحت با خاصیت توزیع‌پذیری"),
          ],
        },
        {
          title: "تقسیم شکل‌ها برای پیدا کردن مساحت",
          activities: [
            video("تقسیم شکل‌ها برای پیدا کردن مساحت با شبکه"),
            exercise("درک تقسیم شکل‌ها برای پیدا کردن مساحت"),
            video("تقسیم شکل‌ها برای پیدا کردن مساحت با جمع"),
            video("تقسیم شکل‌ها برای پیدا کردن مساحت با تفریق"),
            exercise("تقسیم شکل‌ها برای پیدا کردن مساحت"),
            article("پرسش‌های رایج درباره‌ی مساحت"),
          ],
        },
      ],
    },
    {
      number: 11,
      title: "محیط",
      quizAfter: [5, 8],
      groups: [
        {
          title: "محیط",
          activities: [
            video("آشنایی با محیط"),
            video("محیط یک شکل"),
            article("پیدا کردن محیط با شمردن مربع‌های واحد"),
            exercise("پیدا کردن محیط با شمردن واحدها"),
            exercise("پیدا کردن محیط با داشتن طول ضلع‌ها"),
            article("مرور محیط"),
          ],
        },
        {
          title: "محیط چندضلعی‌ها با ضلع نامعلوم",
          activities: [
            video("پیدا کردن محیط با داشتن طول یک ضلع نامعلوم"),
            exercise("پیدا کردن محیط با داشتن طول یک ضلع نامعلوم"),
            video("پیدا کردن طول ضلع نامعلوم با داشتن محیط"),
            exercise("پیدا کردن طول ضلع نامعلوم با داشتن محیط"),
          ],
        },
        {
          title: "مسئله‌های محیط",
          activities: [
            video("مسئله‌ی محیط: میزها"),
            video("مسئله‌ی محیط: پیست اسکیت"),
            exercise("مسئله‌های محیط"),
          ],
        },
        {
          title: "مقایسه‌ی مساحت و محیط",
          activities: [
            exercise("مسئله‌های مساحت و محیط"),
            video("مقایسه‌ی مساحت‌ها و محیط‌های مستطیل‌ها"),
            exercise("مقایسه‌ی مساحت و محیط"),
            exercise("مسئله‌های مساحت و محیط"),
            article("پرسش‌های رایج درباره‌ی محیط"),
          ],
        },
      ],
    },
    {
      number: 12,
      title: "زمان",
      quizAfter: [3, 5],
      groups: [
        {
          title: "زمان روی محور اعداد",
          activities: [
            video("خواندن زمان با محور اعداد"),
            exercise("خواندن زمان روی محور اعداد"),
            exercise("مسئله‌های زمان با محور اعداد"),
          ],
        },
        {
          title: "خواندن ساعت",
          activities: [
            video("خواندن ساعت تا نزدیک‌ترین دقیقه با ساعت نشانه‌دار"),
            video("خواندن ساعت تا نزدیک‌ترین دقیقه با ساعت بی‌نشانه"),
            exercise("خواندن ساعت تا نزدیک‌ترین دقیقه"),
            article("مرور خواندن ساعت"),
          ],
        },
        {
          title: "گذشت زمان",
          activities: [
            video("نمونه‌ی اختلاف زمان"),
            exercise("اختلاف زمان تا ۶۰ دقیقه"),
            video("مسئله‌ی زمان: زمان سفر"),
            video("مسئله‌ی زمان: جورچین"),
            exercise("مسئله‌های خواندن ساعت در یک ساعت"),
            article("پرسش‌های رایج درباره‌ی زمان"),
          ],
        },
      ],
    },
    {
      number: 13,
      title: "اندازه‌گیری",
      quizAfter: [2, 4],
      groups: [
        {
          title: "جرم",
          activities: [
            video("آشنایی با جرم: گرم و کیلوگرم"),
            exercise("تخمین جرم با گرم و کیلوگرم"),
            video("مسئله‌های جرم"),
            exercise("مسئله‌های جرم"),
          ],
        },
        {
          title: "گنجایش",
          activities: [
            video("آشنایی با گنجایش: لیتر"),
            exercise("تخمین گنجایش با میلی‌لیتر و لیتر"),
            video("مسئله‌های گنجایش"),
            exercise("مسئله‌های گنجایش"),
            article("پرسش‌های رایج درباره‌ی اندازه‌گیری"),
          ],
        },
      ],
    },
    {
      number: 14,
      title: "نمایش و تفسیر داده‌ها",
      quizAfter: [3, 6, 9],
      groups: [
        {
          title: "نمودار تصویری",
          activities: [
            video("ساخت نمودار تصویری و ستونی"),
            article("ساخت نمودار تصویری"),
            exercise("ساخت نمودار تصویری با بیش از یک تصویر"),
            video("حل مسئله با نمودار تصویری"),
            article("خواندن نمودار تصویری"),
            exercise("خواندن نمودار تصویری"),
            video("تفسیر نمودار تصویری: رنگ"),
            video("تفسیر نمودار تصویری: دفتر"),
            article("خواندن چندمرحله‌ای نمودار تصویری"),
            exercise("خواندن نمودار تصویری در چند گام"),
          ],
        },
        {
          title: "نمودار ستونی",
          activities: [
            video("ساخت نمودار تصویری و ستونی"),
            article("ساخت نمودار ستونی"),
            exercise("ساخت نمودار ستونی"),
            video("خواندن نمودار ستونی: فیلم‌ها"),
            article("خواندن نمودار ستونی"),
            exercise("خواندن نمودار ستونی"),
            video("تفسیر نمودار ستونی: رنگ‌ها"),
            article("خواندن چندمرحله‌ای نمودار ستونی"),
            exercise("خواندن نمودار ستونی در دو گام"),
          ],
        },
        {
          title: "نمودار خطی با کسرها",
          activities: [
            video("اندازه‌گیری طول تا نزدیک‌ترین یک‌چهارم واحد"),
            exercise("اندازه‌گیری طول تا نزدیک‌ترین یک‌چهارم واحد"),
            video("نمایش داده‌ها روی نمودار خطی"),
            exercise("نمایش داده‌ها روی نمودار خطی"),
            video("تفسیر نمودار خطی با کسرها"),
            exercise("خواندن داده‌های کسری در نمودار خطی"),
            article("مرور نمودارهای خطی"),
            article("پرسش‌های رایج درباره‌ی نمایش و تفسیر داده‌ها"),
          ],
        },
      ],
    },
  ];
  const achievementStatuses = [
    {
      id: "mastered",
      label: "مسلط",
      explanation:
        "در آزمون پایانی، مهارت‌های این بخش با نتیجه‌ی ماهر ارزیابی شده‌اند.",
    },
    {
      id: "proficient",
      label: "ماهر",
      explanation: "همه‌ی پرسش‌های فعالیت با پاسخ درست تکمیل شده‌اند.",
    },
    {
      id: "familiar",
      label: "آشنا",
      explanation: "دست‌کم ۷۰٪ پرسش‌های فعالیت با پاسخ درست تکمیل شده‌اند.",
    },
    {
      id: "attempted",
      label: "تلاش کرده",
      explanation: "فعالیت انجام شده، اما نتیجه به حد آشنایی نرسیده است.",
    },
    {
      id: "not-started",
      label: "شروع نشده",
      explanation: "هنوز فعالیتی برای این وضعیت ثبت نشده است.",
    },
  ];
  const assessmentTypes = [
    {
      id: "quiz",
      label: "آزمونک",
      icon: "/assets/status/lightning.svg",
      tooltipDescription: "آنچه یاد گرفته‌ای را به یاد بیاور و تمرین کن.",
      explanation: "برای سنجیدن آموخته‌های این بخش.",
    },
    {
      id: "unit-test",
      label: "آزمون پایانی",
      icon: "/assets/status/star.svg",
      tooltipDescription: "آموخته‌های این واحد را مرور کن.",
      explanation: "برای سنجیدن آموخته‌های این واحد.",
    },
  ];
  const statusLabels = Object.fromEntries(
    achievementStatuses.map(({ id, label }) => [id, label]),
  );

  function getActivityStatus(activityId) {
    if (!state.done.includes(activityId)) return "not-started";
    return state.badges.includes(activityId) ? "proficient" : "attempted";
  }
  function getAggregateStatus(activityIds) {
    const hasStarted = activityIds.some((id) => state.done.includes(id));
    if (!hasStarted) return "not-started";
    const allProficient = activityIds.every(
      (id) => state.done.includes(id) && state.badges.includes(id),
    );
    return allProficient ? "proficient" : "attempted";
  }
  function getUnitExercises(unit) {
    let exerciseNumber = 0;
    return unit.groups.flatMap(({ activities }) =>
      activities
        .filter(([type]) => type === "exercise")
        .map(([, title]) => ({
          id: `unit-${unit.number}-exercise-${++exerciseNumber}`,
          title,
        })),
    );
  }
  function renderStatusIndicator(status) {
    if (status === "quiz" || status === "unit-test") {
      const assessment = assessmentTypes.find(({ id }) => id === status);
      return `<span class="status-indicator status-assessment status-${status}" aria-hidden="true"><img src="${assessment.icon}" alt="" /></span>`;
    }
    const icon =
      status === "mastered"
        ? '<img src="/assets/status/crown.svg" alt="" />'
        : "";
    return `<span class="status-indicator status-${status}" aria-hidden="true">${icon}</span>`;
  }
  function renderStatusLegend() {
    const items = [
      ...achievementStatuses.map((status) => ({
        ...status,
        indicator: renderStatusIndicator(status.id),
      })),
      ...assessmentTypes.map((assessment) => ({
        ...assessment,
        indicator: renderStatusIndicator(assessment.id),
      })),
    ];
    return `<section class="status-legend-section" aria-label="راهنمای وضعیت یادگیری">
      <div class="status-legend">${items
        .map(
          ({
            label,
            explanation,
            indicator,
          }) => `<div class="status-legend-item" role="group" aria-label="${escapeHtml(`${label}: ${explanation}`)}" title="${escapeHtml(explanation)}">
            ${indicator}<span>${label}</span>
          </div>`,
        )
        .join("")}</div>
    </section>`;
  }
  const activityTypeLabels = {
    video: "فیلم",
    exercise: "تمرین",
    article: "مقاله",
  };
  const activityTypeSymbols = { video: "▶", exercise: "✎", article: "▤" };

  function renderStatusBox(status, tooltip) {
    const safeTooltip = escapeHtml(tooltip);
    return `<button type="button" class="status-box tooltip-trigger" data-tooltip="${safeTooltip}" aria-label="${safeTooltip}" aria-expanded="false">
      ${renderStatusIndicator(status)}
    </button>`;
  }
  function renderAssessmentCard(unit, type, number) {
    const assessment = assessmentTypes.find(({ id }) => id === type);
    const label = type === "quiz" ? `آزمونک ${fa(number)}` : "آزمون پایانی";
    const title = `واحد ${fa(unit.number)}: ${label}`;
    const tooltip = `${title}\n${assessment.tooltipDescription}`;
    return `<div class="unit-assessment" role="group" aria-label="${escapeHtml(title)}">
      <span class="activity-type-badge assessment-type">
        <span aria-hidden="true">${type === "quiz" ? "⚡" : "★"}</span>
        <span>${assessment.label}</span>
      </span>
      <span class="activity-title">${escapeHtml(label)}</span>
      ${renderStatusBox(type, tooltip)}
    </div>`;
  }
  function renderUnitStatusRow(unit) {
    const exercises = getUnitExercises(unit);
    let quizNumber = 0;
    const boxes = [];
    exercises.forEach(({ title, id }, index) => {
      const exerciseNumber = index + 1;
      const status = getActivityStatus(id);
      boxes.push(
        renderStatusBox(
          status,
          `تمرین: ${title}\nوضعیت: ${statusLabels[status]}`,
        ),
      );
      if (unit.quizAfter.includes(exerciseNumber)) {
        quizNumber += 1;
        boxes.push(
          renderStatusBox(
            "quiz",
            `واحد ${fa(unit.number)}: آزمونک ${fa(quizNumber)}\n${assessmentTypes[0].tooltipDescription}`,
          ),
        );
      }
    });
    boxes.push(
      renderStatusBox(
        "unit-test",
        `واحد ${fa(unit.number)}: آزمون پایانی\n${assessmentTypes[1].tooltipDescription}`,
      ),
    );
    return `<div class="unit-status-row" role="group" aria-label="وضعیت واحد ${fa(unit.number)}">
      <strong>واحد ${fa(unit.number)}</strong>
      <div class="unit-status-track">${boxes.join("")}</div>
    </div>`;
  }
  function renderUnitCard(unit) {
    let exerciseNumber = 0;
    let quizNumber = 0;
    let completedExerciseCount = 0;
    const content = [];

    unit.groups.forEach((group) => {
      const activities = group.activities
        .map(([type, title]) => {
          let statusBox = "";
          if (type === "exercise") {
            exerciseNumber += 1;
            const id = `unit-${unit.number}-exercise-${exerciseNumber}`;
            const status = getActivityStatus(id);
            statusBox = renderStatusBox(
              status,
              `تمرین: ${title}\nوضعیت: ${statusLabels[status]}`,
            );
            completedExerciseCount += 1;
          }
          const symbol = activityTypeSymbols[type];
          return `<li class="activity-row">
            <span class="activity-type-badge">
              <span class="activity-type-symbol" aria-hidden="true">${symbol}</span>
              <span>${activityTypeLabels[type]}</span>
            </span>
            <span class="activity-title">${escapeHtml(title)}</span>
            ${statusBox}
          </li>`;
        })
        .join("");
      content.push(`<article class="lesson-card">
        <h3>${escapeHtml(group.title)}</h3>
        <ul class="activity-list">${activities}</ul>
      </article>`);

      while (unit.quizAfter[quizNumber] === completedExerciseCount) {
        quizNumber += 1;
        content.push(renderAssessmentCard(unit, "quiz", quizNumber));
      }
    });

    content.push(renderAssessmentCard(unit, "unit-test"));
    return `<article class="unit-card" id="unit-${unit.number}" aria-labelledby="unit-${unit.number}-title">
      <header class="unit-card-heading">
        <span class="unit-card-number">${fa(unit.number)}</span>
        <h2 id="unit-${unit.number}-title">واحد ${fa(unit.number)}: ${escapeHtml(unit.title)}</h2>
      </header>
      <div class="unit-content-grid">${content.join("")}</div>
    </article>`;
  }
  function renderCourseContent() {
    courseContent.innerHTML = `<header class="learn-page-heading">
      <span class="eyebrow">مسیر یادگیری</span>
      <h1>ریاضی سوم</h1>
      <p class="skills-count">${fa(142)} مهارت</p>
    </header>
    ${renderStatusLegend()}
    <section class="unit-status-section" id="overall-progress" aria-label="وضعیت تمرین‌ها و آزمونک‌ها">
      <div class="unit-status-list">
        <div class="unit-status-column">${units.slice(0, 7).map(renderUnitStatusRow).join("")}</div>
        <div class="unit-status-column">${units.slice(7, 14).map(renderUnitStatusRow).join("")}</div>
      </div>
    </section>
    <section class="unit-card-list" aria-label="درس‌ها و فعالیت‌های چهارده واحد">
      ${units.map(renderUnitCard).join("")}
    </section>`;
  }
  function updateUnitNavigation() {
    if (!unitNavigation) return;
    unitNavigation.querySelectorAll(".unit-sidebar-link").forEach((link) => {
      if (link.getAttribute("href") === location.hash) {
        link.setAttribute("aria-current", "location");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  }
  function renderUnitNavigation() {
    if (!unitNavigation) return;
    unitNavigation.innerHTML = units
      .map(
        (
          unit,
        ) => `<a class="unit-sidebar-link" id="unit-nav-${unit.number}" href="#unit-${unit.number}">
          <span class="unit-sidebar-number">${fa(unit.number)}</span>
          <span>${escapeHtml(unit.title)}</span>
        </a>`,
      )
      .join("");
    updateUnitNavigation();
  }
  function renderRoute() {
    if (!learnPage) return;
    $("#home-nav-link").removeAttribute("aria-current");
    $("#learn-nav-link").setAttribute("aria-current", "page");
    renderUnitNavigation();
    renderCourseContent();
    const targetId = location.hash.slice(1);
    const target = targetId ? document.getElementById(targetId) : null;
    if (target) target.scrollIntoView();
  }

  function setupContinueLearningReveal() {
    const section = $("#continue-learning-section");
    if (!section) return;
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      section.classList.add("is-visible");
      return;
    }

    section.classList.add("reveal-pending");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        section.classList.remove("reveal-pending");
        section.classList.add("is-visible");
        observer.unobserve(section);
      },
      { threshold: 0.12 },
    );
    observer.observe(section);
  }

  if (learnPage) {
    window.addEventListener("hashchange", updateUnitNavigation);
    learnPage.addEventListener("click", (event) => {
      const trigger = event.target.closest(".tooltip-trigger");
      if (!trigger) return;
      const open = !trigger.classList.contains("tooltip-open");
      learnPage
        .querySelectorAll(".tooltip-trigger.tooltip-open")
        .forEach((item) => {
          item.classList.remove("tooltip-open");
          item.setAttribute("aria-expanded", "false");
        });
      if (open) {
        trigger.classList.add("tooltip-open");
        trigger.setAttribute("aria-expanded", "true");
      }
    });
    document.addEventListener("click", (event) => {
      if (event.target.closest(".tooltip-trigger")) return;
      learnPage
        .querySelectorAll(".tooltip-trigger.tooltip-open")
        .forEach((item) => {
          item.classList.remove("tooltip-open");
          item.setAttribute("aria-expanded", "false");
        });
    });
    document.addEventListener("keydown", (event) => {
      if (event.key !== "Escape") return;
      learnPage
        .querySelectorAll(".tooltip-trigger.tooltip-open")
        .forEach((item) => {
          item.classList.remove("tooltip-open");
          item.setAttribute("aria-expanded", "false");
        });
    });
  }

  function startQuiz(kind) {
    const list = questions[kind] || questions.fractions;
    let index = 0,
      correct = 0;
    function draw(feedback = "") {
      const q = list[index];
      if (!q) {
        const earned = correct * 10 + 5;
        state.points += earned;
        state.lessons += 1;
        if (!state.done.includes(kind)) state.done.push(kind);
        if (correct === list.length && !state.badges.includes(kind))
          state.badges.push(kind);
        saveState();
        openModal(
          `<div class="eyebrow">آفرین قهرمان! 🎉</div><h2>تمرین تموم شد</h2><p>از ${fa(list.length)} سؤال، ${fa(correct)} پاسخ درست داشتی.</p><div class="question-box"><strong>+${fa(earned)} امتیاز</strong><p>به تلاش قشنگت افتخار کن!</p></div><button class="btn btn-primary" id="finish-btn">برگشت به خانه</button>`,
        );
        $("#finish-btn").onclick = closeModal;
        return;
      }
      openModal(
        `<div class="eyebrow">${titles[kind]} · سؤال ${fa(index + 1)} از ${fa(list.length)}</div><h2>${q.q}</h2><div class="question-box"><span>🤔</span><p>با دقت فکر کن و جواب درست رو انتخاب کن.</p></div><div class="answers">${q.a.map((a, i) => `<button class="answer-btn" data-answer="${i}">${a}</button>`).join("")}</div><div class="feedback ${feedback ? (feedback.startsWith("درست") ? "good" : "bad") : ""}" id="feedback">${feedback}</div><button class="btn btn-primary" id="next-btn" ${feedback ? "" : "hidden"}>${index === list.length - 1 ? "دیدن نتیجه" : "سؤال بعدی"} ←</button>`,
      );
      content.querySelectorAll("[data-answer]").forEach((btn) =>
        btn.addEventListener("click", () => {
          if (content.querySelector("[data-answer][disabled]")) return;
          const chosen = Number(btn.dataset.answer),
            isCorrect = chosen === q.c;
          if (isCorrect) correct++;
          content.querySelectorAll("[data-answer]").forEach((b) => {
            b.disabled = true;
            if (Number(b.dataset.answer) === q.c)
              b.style.borderColor = "#32b98b";
          });
          $("#feedback").textContent =
            (isCorrect ? "درست گفتی! ⭐ " : "اشکالی نداره! ") + q.ex;
          $("#feedback").className = "feedback " + (isCorrect ? "good" : "bad");
          $("#next-btn").hidden = false;
        }),
      );
      $("#next-btn").onclick = () => {
        index++;
        draw();
      };
    }
    draw();
  }

  document
    .querySelectorAll("[data-open]")
    .forEach((btn) =>
      btn.addEventListener("click", () => startQuiz(btn.dataset.open)),
    );
  const searchButton = $("#search-button");
  if (searchButton) {
    searchButton.addEventListener("click", () => {
      function renderSearchResults(query = "") {
        const needle = query.trim().toLocaleLowerCase();
        const matches = units
          .filter((unit) => {
            if (!needle) return true;
            return (
              unit.title.toLocaleLowerCase().includes(needle) ||
              unit.groups.some(
                (group) =>
                  group.title.toLocaleLowerCase().includes(needle) ||
                  group.activities.some(([, title]) =>
                    title.toLocaleLowerCase().includes(needle),
                  ),
              )
            );
          })
          .slice(0, 7);
        const results = $("#search-results");
        if (!results) return;
        results.innerHTML = matches.length
          ? matches
              .map(
                (unit) =>
                  `<a class="search-result" href="/learn#unit-${unit.number}"><span>🪐</span><strong>${escapeHtml(unit.title)}</strong></a>`,
              )
              .join("")
          : '<p class="search-empty">نتیجه‌ای پیدا نشد. یک عبارت دیگر رو امتحان کن.</p>';
      }
      openModal(
        '<div class="eyebrow">کاوش در مارس آکادمی</div><h2 id="modal-title">چی یاد بگیریم؟</h2><input class="field search-field" id="unit-search" type="search" placeholder="نام درس یا موضوع را بنویس..." autocomplete="off"><div class="search-results" id="search-results"></div>',
      );
      const input = $("#unit-search");
      renderSearchResults();
      input.addEventListener("input", () => renderSearchResults(input.value));
      input.focus();
    });
  }
  $("#notification-button")?.addEventListener("click", () => {
    openModal(
      '<div class="eyebrow">پیام‌های مارس آکادمی</div><h2 id="modal-title">اعلان‌ها</h2><p>فعلاً اعلان تازه‌ای نداری. وقتی خبری باشه، همین‌جا می‌بینیش.</p>',
    );
  });
  profileButton.addEventListener("click", () => {
    if (user) showProfile();
    else showAuth("signup");
  });
  const mobileNavItems = document.querySelectorAll("[data-mobile-nav]");
  function setMobileNavigationItem(currentItem) {
    mobileNavItems.forEach((item) => {
      if (item.dataset.mobileNav === currentItem)
        item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    });
  }
  function updateMobileNavigation() {
    const path = window.location.pathname.replace(/\/+$/, "") || "/";
    const currentItem =
      window.location.hash === "#practice"
        ? "practice"
        : window.location.hash === "#overall-progress"
          ? "achievements"
          : path === "/learn" || path.startsWith("/learn/")
            ? "learning"
            : path === "/" || path === "/index.html"
              ? "home"
              : null;
    setMobileNavigationItem(currentItem);
  }
  mobileNavItems.forEach((item) =>
    item.addEventListener("click", () =>
      setMobileNavigationItem(item.dataset.mobileNav),
    ),
  );
  updateMobileNavigation();
  window.addEventListener("hashchange", updateMobileNavigation);
  document
    .querySelectorAll("[data-mobile-profile]")
    .forEach((button) =>
      button.addEventListener("click", () =>
        user ? showProfile() : showAuth("signup"),
      ),
    );
  registerButton?.addEventListener("click", () => showAuth("signup"));
  function renderNavbarAccount() {
    if (registerButton) {
      registerButton.hidden = Boolean(user);
      registerButton.disabled = !authReady || !supabaseClient;
    }
    if (profileControl) profileControl.hidden = false;
    const headerName = $("#profile-name");
    const name = profileName || "در حال بررسی…";
    if (headerName) headerName.textContent = user ? name : "پروفایل";
  }

  function showProfile() {
    const name =
      profileName ||
      user?.user_metadata?.display_name ||
      localStorage.getItem("riazi-yar-display-name") ||
      "";
    openModal(
      `<div class="eyebrow">پروفایل یادگیرنده</div><h2>سلام قهرمان ریاضی! 😊</h2>${user?.email ? `<p class="profile-account-email">${escapeHtml(user.email)}</p>` : ""}<p>نام نمایشی تو می‌تونه یک نام مستعار باشه؛ نیازی به واردکردن نام کامل کودک نیست.</p><label for="display-name">نام نمایشی</label><input class="field" id="display-name" maxlength="40" placeholder="مثلاً آریا" value="${escapeHtml(name)}"><button class="btn btn-primary" id="save-name">ذخیره نام</button>${user ? '<button class="btn profile-logout-button" id="profile-logout" type="button">خروج از حساب</button>' : ""}<p class="muted-note">اطلاعات حساس مثل نشانی، شماره تلفن یا نام کامل کودک لازم نیست.</p>`,
    );
    $("#profile-logout")?.addEventListener("click", logout);
    $("#save-name").onclick = async () => {
      const displayName = $("#display-name").value.trim();
      localStorage.setItem("riazi-yar-display-name", displayName);
      if (user && supabaseClient) {
        const { error } = await supabaseClient
          .from("profiles")
          .update({ display_name: displayName || "دانش‌آموز" })
          .eq("id", user.id);
        if (error)
          return showMessage("ذخیره نام در حساب انجام نشد: " + error.message);
        profileName = displayName || "دانش‌آموز";
        renderNavbarAccount();
      }
      closeModal();
    };
  }
  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  }
  function showMessage(message, type = "info") {
    const box = $("#auth-message");
    if (box) {
      box.textContent = message;
      box.className = "auth-message " + type;
    } else
      (openModal(
        `<h2>پیام</h2><p>${escapeHtml(message)}</p><button class="btn btn-primary" id="message-ok">متوجه شدم</button>`,
      ),
        ($("#message-ok").onclick = closeModal));
  }
  function addPasswordVisibilityToggle(input) {
    if (!input || input.parentElement.classList.contains("password-field")) return;
    const wrapper = document.createElement("div");
    wrapper.className = "password-field";
    input.before(wrapper);
    wrapper.append(input);

    const toggle = document.createElement("button");
    toggle.className = "password-visibility-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "نمایش گذرواژه");
    toggle.setAttribute("aria-pressed", "false");
    toggle.title = "نمایش گذرواژه";
    const eyeIcon =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 12s3.4-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.4 6.5-9.5 6.5S2.5 12 2.5 12Z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
    const eyeOffIcon =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.7A10.7 10.7 0 0 1 12 5.5c6.1 0 9.5 6.5 9.5 6.5a15 15 0 0 1-3.2 3.8M6.2 6.2A17 17 0 0 0 2.5 12s3.4 6.5 9.5 6.5a10 10 0 0 0 3.7-.7"></path></svg>';
    toggle.innerHTML = eyeIcon;
    toggle.addEventListener("click", () => {
      const visible = input.type === "password";
      input.type = visible ? "text" : "password";
      toggle.innerHTML = visible ? eyeOffIcon : eyeIcon;
      toggle.setAttribute("aria-label", visible ? "پنهان‌کردن گذرواژه" : "نمایش گذرواژه");
      toggle.setAttribute("aria-pressed", String(visible));
      toggle.title = visible ? "پنهان‌کردن گذرواژه" : "نمایش گذرواژه";
      input.focus();
    });
    wrapper.append(toggle);
  }
  function showAuth(mode = "signin", message = "") {
    const signup = mode === "signup",
      reset = mode === "reset";
    openModal(`<div class="eyebrow">حساب کاربری ریاضی‌یار سوم</div>
      <h2>${signup ? "ساخت حساب دانش‌آموز" : reset ? "بازیابی رمز عبور" : "ورود به حساب"}</h2>
      <p>${signup ? "ایمیل سرپرست و یک نام نمایشی برای دانش‌آموز وارد کنید." : reset ? "لینک بازیابی به ایمیل سرپرست ارسال می‌شود." : "برای ادامه‌ی یادگیری و دیدن پیشرفت ذخیره‌شده وارد شو."}</p>
      <div id="auth-message" class="auth-message">${escapeHtml(message)}</div>
      ${signup ? '<label for="auth-name">نام نمایشی دانش‌آموز</label><input class="field" id="auth-name" maxlength="40" autocomplete="nickname" placeholder="مثلاً آریا">' : ""}
      <label for="auth-email">ایمیل سرپرست</label><input class="field" id="auth-email" type="email" autocomplete="email" placeholder="parent@example.com" required>
      ${reset ? "" : '<label for="auth-password">رمز عبور</label><input class="field" id="auth-password" type="password" minlength="8" autocomplete="' + (signup ? "new-password" : "current-password") + '" placeholder="حداقل ۸ کاراکتر" required>'}
      <button class="btn btn-primary auth-submit" id="auth-submit">${signup ? "ساخت حساب" : reset ? "ارسال لینک بازیابی" : "ورود"}</button>
      <div class="auth-links">${signup ? '<button type="button" id="go-signin">قبلاً حساب دارم؛ ورود</button>' : reset ? '<button type="button" id="go-signin">بازگشت به ورود</button>' : '<button type="button" id="go-signup">ساخت حساب جدید</button><button type="button" id="go-reset">رمز عبورم را فراموش کرده‌ام</button>'}</div>
      <p class="muted-note">در ثبت‌نام عمومی، نقش حساب همیشه دانش‌آموز است. نقش معلم یا مدیر از این فرم قابل انتخاب نیست.</p>`);
    addPasswordVisibilityToggle($("#auth-password"));
    if (signup) $("#go-signin").onclick = () => showAuth("signin");
    if (reset) $("#go-signin").onclick = () => showAuth("signin");
    if (!signup && !reset) {
      $("#go-signup").onclick = () => showAuth("signup");
      $("#go-reset").onclick = () => showAuth("reset");
    }
    $("#auth-submit").onclick = async () => {
      const email = $("#auth-email").value.trim();
      const password = $("#auth-password")?.value || "";
      const displayName = $("#auth-name")?.value.trim() || "دانش‌آموز";
      if (!email) return showMessage("لطفاً ایمیل سرپرست را وارد کن.");
      const button = $("#auth-submit");
      button.disabled = true;
      button.textContent = "لطفاً صبر کن…";
      try {
        if (signup) {
          if (displayName.length < 2)
            throw new Error("نام نمایشی باید حداقل ۲ حرف داشته باشد.");
          if (password.length < 8)
            throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
          const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
              data: { display_name: displayName, role: "student" },
              emailRedirectTo: window.location.origin,
            },
          });
          if (error) throw error;
          localStorage.setItem("riazi-yar-display-name", displayName);
          if (data.session) {
            user = data.user;
            await afterLogin();
          } else
            showAuth(
              "signin",
              "حساب ساخته شد. لطفاً ایمیل سرپرست را بررسی و تأیید کنید؛ سپس وارد شوید.",
            );
        } else if (reset) {
          const { error } = await supabaseClient.auth.resetPasswordForEmail(
            email,
            { redirectTo: window.location.origin },
          );
          if (error) throw error;
          showAuth(
            "signin",
            "اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی برای آن ارسال می‌شود.",
          );
        } else {
          if (!password) throw new Error("رمز عبور را وارد کن.");
          const { data, error } = await supabaseClient.auth.signInWithPassword({
            email,
            password,
          });
          if (error) throw error;
          user = data.user;
          await afterLogin();
        }
      } catch (e) {
        showMessage(friendlyAuthError(e.message), "error");
        button.disabled = false;
        button.textContent = signup
          ? "ساخت حساب"
          : reset
            ? "ارسال لینک بازیابی"
            : "ورود";
      }
    };
  }
  function friendlyAuthError(message) {
    if (/Invalid login credentials/i.test(message))
      return "ایمیل یا رمز عبور درست نیست.";
    if (/User already registered/i.test(message))
      return "این ایمیل قبلاً ثبت‌نام کرده است؛ از بخش ورود استفاده کن.";
    if (/Password should be at least/i.test(message))
      return "رمز عبور باید حداقل ۸ کاراکتر باشد.";
    return message || "عملیات انجام نشد. تنظیمات Supabase را بررسی کن.";
  }
  async function logout(event) {
    const button = event.currentTarget;
    button.disabled = true;
    button.textContent = "در حال خروج…";
    try {
      const { error } = await supabaseClient.auth.signOut();
      if (error) throw error;
      user = null;
      profileName = "";
      state = emptyState();
      localStorage.setItem(STORE, JSON.stringify(state));
      renderStats();
      if (learnPage) renderCourseContent();
      renderNavbarAccount();
      setConnection("Supabase آماده است", true);
      closeModal();
    } catch (error) {
      renderNavbarAccount();
      showMessage(error.message || "خروج از حساب انجام نشد.", "error");
    }
  }
  async function afterLogin() {
    profileName = "";
    renderNavbarAccount();
    setConnection("متصل به حساب", true);
    await Promise.all([loadProfile(), loadRemoteProgress()]);
    closeModal();
  }
  async function loadProfile() {
    if (!supabaseClient || !user) return;
    const account = user;
    const { data, error } = await supabaseClient
      .from("profiles")
      .select("display_name")
      .eq("id", account.id)
      .maybeSingle();
    if (user?.id !== account.id) return;
    if (error) {
      console.warn("خواندن پروفایل:", error.message);
      profileName = account.user_metadata?.display_name || "دانش‌آموز";
    } else {
      profileName =
        data?.display_name?.trim() ||
        account.user_metadata?.display_name ||
        "دانش‌آموز";
    }
    renderNavbarAccount();
  }
  async function loadRemoteProgress() {
    if (!supabaseClient || !user) return;
    const { data, error } = await supabaseClient
      .from("student_progress")
      .select("points,lessons,badges,completed_topics")
      .eq("user_id", user.id)
      .maybeSingle();
    if (error) {
      console.warn("خواندن پیشرفت:", error.message);
      return;
    }
    if (data) {
      state = {
        points: data.points || 0,
        lessons: data.lessons || 0,
        badges: data.badges || [],
        done: data.completed_topics || [],
      };
      localStorage.setItem(STORE, JSON.stringify(state));
      renderStats();
      if (learnPage) renderCourseContent();
    } else {
      await syncProgressNow();
    }
  }
  async function syncProgressNow() {
    if (!supabaseClient || !user) return;
    const payload = {
      user_id: user.id,
      points: state.points,
      lessons: state.lessons,
      badges: state.badges,
      completed_topics: state.done,
      updated_at: new Date().toISOString(),
    };
    const { error } = await supabaseClient
      .from("student_progress")
      .upsert(payload, { onConflict: "user_id" });
    if (error) {
      console.warn("ذخیره پیشرفت انجام نشد:", error.message);
      return false;
    }
    return true;
  }
  function saveState() {
    localStorage.setItem(STORE, JSON.stringify(state));
    renderStats();
    if (learnPage) renderCourseContent();
    if (supabaseClient && user) {
      clearTimeout(syncTimer);
      syncTimer = setTimeout(() => syncProgressNow(), 500);
    }
  }
  async function initSupabase() {
    const cfg = window.RIAZI_CONFIG || {};
    if (
      !cfg.SUPABASE_URL ||
      !cfg.SUPABASE_ANON_KEY ||
      !window.supabase?.createClient
    ) {
      setConnection("حالت آزمایشی", false);
      authReady = true;
      renderNavbarAccount();
      return;
    }
    try {
      const projectUrl = cfg.SUPABASE_URL.replace(/\/+$/, "").replace(
        /\/rest\/v1$/,
        "",
      );
      supabaseClient = window.supabase.createClient(
        projectUrl,
        cfg.SUPABASE_ANON_KEY,
      );
      const { data, error } = await supabaseClient.auth.getSession();
      if (error) throw error;
      user = data.session?.user || null;
      profileName = "";
      authReady = true;
      setConnection(user ? "متصل به حساب" : "Supabase آماده است", true);
      renderNavbarAccount();
      if (user) await Promise.all([loadProfile(), loadRemoteProgress()]);
      supabaseClient.auth.onAuthStateChange((event, session) => {
        const previousUserId = user?.id;
        user = session?.user || null;
        if (!user || user.id !== previousUserId) profileName = "";
        authReady = true;
        renderNavbarAccount();
        if (user) {
          if (event === "PASSWORD_RECOVERY") showPasswordUpdate();
          else if (event === "SIGNED_IN") {
            setConnection("متصل به حساب", true);
            const userId = user.id;
            setTimeout(() => {
              if (user?.id !== userId) return;
              Promise.all([loadProfile(), loadRemoteProgress()]).catch(
                (error) => console.error("به‌روزرسانی حساب:", error),
              );
            }, 0);
          }
        } else {
          setConnection("Supabase آماده است", true);
        }
      });
    } catch (e) {
      console.error("Supabase init:", e);
      authReady = true;
      renderNavbarAccount();
      setConnection("خطا در اتصال", false);
    }
  }
  function showPasswordUpdate() {
    openModal(
      `<div class="eyebrow">امنیت حساب</div><h2>انتخاب رمز عبور جدید</h2><label for="new-password">رمز عبور جدید</label><input class="field" id="new-password" type="password" minlength="8" placeholder="حداقل ۸ کاراکتر"><button class="btn btn-primary" id="update-password">ذخیره رمز جدید</button><div id="auth-message" class="auth-message"></div>`,
    );
    addPasswordVisibilityToggle($("#new-password"));
    $("#update-password").onclick = async () => {
      const password = $("#new-password").value;
      if (password.length < 8)
        return showMessage("رمز عبور باید حداقل ۸ کاراکتر باشد.");
      const { error } = await supabaseClient.auth.updateUser({ password });
      if (error) return showMessage(error.message, "error");
      showAuth(
        "signin",
        "رمز عبور با موفقیت تغییر کرد. حالا با رمز جدید وارد شو.",
      );
    };
  }
  renderStats();
  renderRoute();
  setupContinueLearningReveal();
  initSupabase();
})();
