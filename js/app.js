(() => {
  const $ = (s) => document.querySelector(s);
  const modal = $("#modal-backdrop"),
    content = $("#modal-content"),
    profileButton = $("#profile-button"),
    profileControl = $("#profile-control"),
    profileMenu = $("#profile-menu"),
    learnPage = $("#learn-page"),
    courseContent = $("#course-content");
  const STORE = "riazi-yar-sevom-progress-v1";
  let supabaseClient = null,
    user = null,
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
    if (!$("#points-total")) return;
    $("#points-total").textContent = fa(state.points);
    $("#badges-total").textContent = fa(state.badges.length);
    $("#lessons-total").textContent = fa(state.lessons);
    const pct = Math.min(100, Math.round((state.done.length / 8) * 100));
    $("#progress-percent").textContent = fa(pct) + "٪";
    $("#progress-ring").style.background =
      `conic-gradient(#6b5ce7 ${pct * 3.6}deg,#fff 0deg)`;
    $("#progress-caption").textContent = pct
      ? `${fa(state.done.length)} بخش از ۸ بخش رو پشت سر گذاشتی. عالیه!`
      : "هنوز اول راهی؛ اولین تمرینت رو انجام بده!";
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
  const units = {
    fractions: {
      number: 1,
      title: "دنیای کسرها",
      icon: "🍕",
      description:
        "با قسمت‌های مساوی آشنا می‌شوی، کسرها را می‌خوانی و یاد می‌گیری آن‌ها را با هم مقایسه کنی.",
      activities: [
        { id: "fractions", name: "درس تعاملی کسرها", icon: "د" },
        { id: "pizza", name: "پیتزای کسری", icon: "🍕" },
      ],
      skills: [
        "تقسیم به قسمت‌های مساوی",
        "شناخت صورت و مخرج کسر",
        "مقایسه‌ی کسرها با مخرج برابر",
      ],
      lesson: "درس ۱ · کسرها",
    },
    multiply: {
      number: 2,
      title: "سیاره‌ی ضرب",
      icon: "🚀",
      description:
        "با گروه‌های مساوی و جمع تکراری، مفهوم ضرب را می‌آموزی و آن را در مسئله‌های ساده به کار می‌بری.",
      activities: [
        { id: "multiply", name: "درس تعاملی ضرب", icon: "د" },
        { id: "tables", name: "نشانه‌گیری جدول ضرب", icon: "🎯" },
        { id: "shop", name: "فروشگاه ریاضی", icon: "🛍️" },
      ],
      skills: [
        "گروه‌های مساوی و ضرب",
        "ضرب به شکل جمع تکراری",
        "حل مسئله‌های ساده‌ی ضرب",
      ],
      lesson: "درس ۱ · ضرب",
    },
  };
  const unitRoutes = {
    fractions: "/learn/fractions",
    multiply: "/learn/multiplication",
  };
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
      explanation:
        "همه‌ی پرسش‌های فعالیت با پاسخ درست تکمیل شده‌اند.",
    },
    {
      id: "familiar",
      label: "آشنا",
      explanation:
        "دست‌کم ۷۰٪ پرسش‌های فعالیت با پاسخ درست تکمیل شده‌اند.",
    },
    {
      id: "attempted",
      label: "تلاش کرده",
      explanation:
        "فعالیت انجام شده، اما نتیجه به حد آشنایی نرسیده است.",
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
      explanation: "نشان‌دهنده‌ی نوع ارزیابی آزمونک است؛ نتیجه جداگانه ثبت می‌شود.",
    },
    {
      id: "unit-test",
      label: "آزمون پایانی",
      icon: "/assets/status/star.svg",
      explanation: "نشان‌دهنده‌ی نوع ارزیابی پایانی است؛ نتیجه جداگانه ثبت می‌شود.",
    },
  ];
  const statusLabels = Object.fromEntries(
    achievementStatuses.map(({ id, label }) => [id, label]),
  );

  function currentUnitId() {
    const path = location.pathname.replace(/\/+$/, "") || "/";
    const unitEntry = Object.entries(unitRoutes).find(
      ([, route]) => route === path,
    );
    if (unitEntry) return unitEntry[0];

    const unitId = new URLSearchParams(location.search).get("unit");
    if (unitId && unitRoutes[unitId]) {
      history.replaceState(null, "", unitRoutes[unitId]);
      return unitId;
    }

    return null;
  }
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
  function getUnitStatus(unitId) {
    return getAggregateStatus(units[unitId].activities.map(({ id }) => id));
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
    return `<section class="status-legend-section" aria-labelledby="status-legend-title">
      <h2 id="status-legend-title">راهنمای وضعیت یادگیری</h2>
      <div class="status-legend">${items
        .map(
          ({ label, explanation, indicator }) => `<div class="status-legend-item" role="group" aria-label="${escapeHtml(`${label}: ${explanation}`)}" title="${escapeHtml(explanation)}">
            ${indicator}<span>${label}</span>
          </div>`,
        )
        .join("")}</div>
    </section>`;
  }
  function renderCourseContent(unitId = currentUnitId()) {
    if (!unitId) {
      const activityIds = Object.values(units).flatMap((unit) =>
        unit.activities.map(({ id }) => id),
      );
      const overallStatus = getAggregateStatus(activityIds);
      courseContent.innerHTML = `<header class="learn-page-heading">
        <span class="eyebrow">یادگیری ریاضی</span>
        <h1>واحدهای یادگیری</h1>
        <p>یک واحد را انتخاب کن تا با مسیر یادگیری آن آشنا شوی.</p>
      </header>
      ${renderStatusLegend()}
      <section class="overall-status" aria-labelledby="overall-status-title">
        <div>
          <h2 id="overall-status-title">وضعیت کلی ریاضی</h2>
          <p>بر پایه‌ی فعالیت‌های ثبت‌شده در همه‌ی واحدهای موجود</p>
        </div>
        <div class="overall-status-value">
          ${renderStatusIndicator(overallStatus)}
          <strong>${statusLabels[overallStatus]}</strong>
        </div>
      </section>
      <div class="unit-card-list">${Object.entries(units)
        .map(
          ([id, unit]) => `<a class="unit-card-link" data-unit="${id}" href="${unitRoutes[id]}">
            <span class="unit-card-number">${fa(unit.number)}</span>
            <span class="unit-card-icon" aria-hidden="true">${unit.icon}</span>
            <span class="unit-card-copy">
              <strong>واحد ${fa(unit.number)}: ${unit.title}</strong>
              <small>${unit.description}</small>
              <span class="unit-card-status">${renderStatusIndicator(getUnitStatus(id))}<small>وضعیت: ${statusLabels[getUnitStatus(id)]}</small></span>
            </span>
            <span class="unit-card-arrow" aria-hidden="true">←</span>
          </a>`,
        )
        .join("")}</div>`;
      return;
    }

    const unit = units[unitId];
    const activityStatuses = unit.activities
      .map((activity) => {
        const status = getActivityStatus(activity.id);
        const statusLabel = statusLabels[status];
        const tooltip = `فعالیت: ${activity.name}\nوضعیت: ${statusLabel}`;
        return `<button type="button" class="status-box tooltip-trigger" data-tooltip="${escapeHtml(tooltip)}" aria-label="${escapeHtml(`${activity.name}، وضعیت ${statusLabel}`)}" aria-expanded="false">
          ${renderStatusIndicator(status)}
          <span class="status-box-copy"><strong>${activity.name}</strong><small>${statusLabel}</small></span>
        </button>`;
      })
      .join("");
    const skillStatuses = unit.skills
      .map(
        (skill) => `<button type="button" class="status-box tooltip-trigger" data-tooltip="${escapeHtml(`مهارت: ${skill}\nوضعیت: ${statusLabels["not-started"]}\nنتیجه‌ی جداگانه‌ای برای این مهارت ذخیره نمی‌شود.`)}" aria-label="${escapeHtml(`${skill}، وضعیت ${statusLabels["not-started"]}`)}" aria-expanded="false">
          ${renderStatusIndicator("not-started")}
          <span class="status-box-copy"><strong>${skill}</strong><small>${statusLabels["not-started"]}</small></span>
        </button>`,
      )
      .join("");
    const assessments = assessmentTypes
      .map(
        (assessment) => `<button type="button" class="status-box tooltip-trigger" data-tooltip="${escapeHtml(`${assessment.label}\nوضعیت: ${statusLabels["not-started"]}\nنتیجه‌ی این ارزیابی ثبت نشده است.`)}" aria-label="${assessment.label}، وضعیت ${statusLabels["not-started"]}" aria-expanded="false">
          ${renderStatusIndicator(assessment.id)}
          <span class="status-box-copy"><strong>${assessment.label}</strong><small>${statusLabels["not-started"]} · نتیجه ثبت نشده</small></span>
        </button>`,
      )
      .join("");
    const unitStatus = getUnitStatus(unitId);

    courseContent.innerHTML = `<header class="unit-page-heading">
      <span class="eyebrow">واحد ${fa(unit.number)}</span>
      <h1>${unit.title}</h1>
      <div class="unit-status-value">
        ${renderStatusIndicator(unitStatus)}
        <span>وضعیت واحد: <strong>${statusLabels[unitStatus]}</strong></span>
      </div>
    </header>
    ${renderStatusLegend()}
    <section class="course-section" aria-labelledby="skill-status-title">
      <h2 id="skill-status-title">وضعیت مهارت‌ها و فعالیت‌ها</h2>
      <div class="status-grid">${skillStatuses}${activityStatuses}${assessments}</div>
      <p class="muted-note">وضعیت فعالیت‌ها از پیشرفت ذخیره‌شده خوانده می‌شود. برای مهارت‌ها و آزمونک یا آزمون پایانی، نتیجه‌ی جداگانه‌ای در داده‌های فعلی وجود ندارد.</p>
    </section>
    <section class="course-section about-unit" aria-labelledby="about-unit-title">
      <h2 id="about-unit-title">درباره‌ی این واحد</h2>
      <p>${unit.description}</p>
    </section>
    <section class="course-section" aria-labelledby="lesson-structure-title">
      <h2 id="lesson-structure-title">درس‌های این واحد</h2>
      <div class="lesson-list">
        <article class="lesson-card">
          <h3>${unit.lesson}</h3>
          <div class="lesson-columns">
            <section class="lesson-column" aria-label="آموزش">
              <h4>آموزش</h4>
              <p>محتوای آموزشی این درس در گام بعد آماده می‌شود.</p>
            </section>
            <section class="lesson-column" aria-label="تمرین">
              <h4>تمرین</h4>
              <p>تمرین‌های مرتبط پس از آماده‌شدن محتوای درس در این بخش قرار می‌گیرند.</p>
            </section>
          </div>
        </article>
      </div>
    </section>`;
  }
  function renderRoute() {
    if (!learnPage) return;
    const unitId = currentUnitId();
    $("#home-nav-link").removeAttribute("aria-current");
    $("#learn-nav-link").setAttribute("aria-current", "page");

    for (const id of Object.keys(units)) {
      const link = $(`#unit-nav-${id}`);
      if (id === unitId) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    renderCourseContent(unitId);
  }

  if (learnPage) {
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
  $("#continue-learning")?.addEventListener("click", () =>
    startQuiz("fractions"),
  );
  profileButton.addEventListener("click", () => {
    if (profileMenu.hidden) openProfileMenu();
    else closeProfileMenu();
  });
  document.addEventListener("click", (e) => {
    if (!profileControl.contains(e.target)) closeProfileMenu();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !profileMenu.hidden) closeProfileMenu();
  });

  function closeProfileMenu() {
    profileMenu.hidden = true;
    profileButton.setAttribute("aria-expanded", "false");
  }
  function openProfileMenu() {
    renderProfileMenu();
    profileMenu.hidden = false;
    profileButton.setAttribute("aria-expanded", "true");
  }
  function renderProfileMenu() {
    if (!authReady) {
      profileMenu.innerHTML =
        '<p class="profile-menu-message">در حال بررسی حساب کاربری…</p>';
      return;
    }
    if (user) {
      const name =
        localStorage.getItem("riazi-yar-display-name") ||
        user.user_metadata?.display_name ||
        "دانش‌آموز";
      profileMenu.innerHTML = `<div class="profile-menu-name">${escapeHtml(name)}</div>
        <div class="profile-menu-email">${escapeHtml(user.email || "")}</div>
        <div class="profile-menu-actions">
          <button type="button" id="edit-profile-action">ویرایش پروفایل</button>
          <button type="button" class="profile-logout" id="logout-action">خروج از حساب</button>
        </div>`;
      $("#edit-profile-action").onclick = () => {
        closeProfileMenu();
        showProfile();
      };
      $("#logout-action").onclick = logout;
      return;
    }
    const unavailable = !supabaseClient;
    profileMenu.innerHTML = `${unavailable ? '<p class="profile-menu-message">اتصال به سامانه‌ی حساب کاربری در دسترس نیست.</p>' : ""}
      <div class="profile-menu-actions">
        <button type="button" id="edit-profile-action">ویرایش پروفایل یادگیرنده</button>
        <button type="button" id="login-action" ${unavailable ? "disabled" : ""}>ورود</button>
        <button type="button" id="signup-action" ${unavailable ? "disabled" : ""}>ثبت‌نام</button>
      </div>`;
    $("#edit-profile-action").onclick = () => {
      closeProfileMenu();
      showProfile();
    };
    $("#login-action").onclick = () => {
      closeProfileMenu();
      showAuth("signin");
    };
    $("#signup-action").onclick = () => {
      closeProfileMenu();
      showAuth("signup");
    };
  }

  function showProfile() {
    const name =
      localStorage.getItem("riazi-yar-display-name") ||
      user?.user_metadata?.display_name ||
      "";
    openModal(
      `<div class="eyebrow">پروفایل یادگیرنده</div><h2>سلام قهرمان ریاضی! 😊</h2><p>نام نمایشی تو می‌تونه یک نام مستعار باشه؛ نیازی به واردکردن نام کامل کودک نیست.</p><label for="display-name">نام نمایشی</label><input class="field" id="display-name" maxlength="40" placeholder="مثلاً آریا" value="${escapeHtml(name)}"><button class="btn btn-primary" id="save-name">ذخیره نام</button><p class="muted-note">اطلاعات حساس مثل نشانی، شماره تلفن یا نام کامل کودک لازم نیست.</p>`,
    );
    $("#save-name").onclick = async () => {
      const displayName = $("#display-name").value.trim();
      localStorage.setItem("riazi-yar-display-name", displayName);
      renderProfileMenu();
      if (user && supabaseClient) {
        const { error } = await supabaseClient
          .from("profiles")
          .update({ display_name: displayName || "دانش‌آموز" })
          .eq("id", user.id);
        if (error)
          return showMessage("ذخیره نام در حساب انجام نشد: " + error.message);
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
      state = emptyState();
      localStorage.setItem(STORE, JSON.stringify(state));
      renderStats();
      if (learnPage) renderCourseContent();
      renderProfileMenu();
      setConnection("Supabase آماده است", true);
      closeProfileMenu();
    } catch (error) {
      renderProfileMenu();
      showMessage(error.message || "خروج از حساب انجام نشد.", "error");
    }
  }
  async function afterLogin() {
    renderProfileMenu();
    setConnection("متصل به حساب", true);
    await loadRemoteProgress();
    closeModal();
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
      renderProfileMenu();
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
      authReady = true;
      setConnection(user ? "متصل به حساب" : "Supabase آماده است", true);
      renderProfileMenu();
      if (user) await loadRemoteProgress();
      supabaseClient.auth.onAuthStateChange(async (event, session) => {
        user = session?.user || null;
        renderProfileMenu();
        if (user) {
          if (event === "PASSWORD_RECOVERY") showPasswordUpdate();
          else if (event === "SIGNED_IN") {
            setConnection("متصل به حساب", true);
            await loadRemoteProgress();
          }
        } else {
          setConnection("Supabase آماده است", true);
        }
      });
    } catch (e) {
      console.error("Supabase init:", e);
      authReady = true;
      renderProfileMenu();
      setConnection("خطا در اتصال", false);
    }
  }
  function showPasswordUpdate() {
    openModal(
      `<div class="eyebrow">امنیت حساب</div><h2>انتخاب رمز عبور جدید</h2><label for="new-password">رمز عبور جدید</label><input class="field" id="new-password" type="password" minlength="8" placeholder="حداقل ۸ کاراکتر"><button class="btn btn-primary" id="update-password">ذخیره رمز جدید</button><div id="auth-message" class="auth-message"></div>`,
    );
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
  initSupabase();
})();
