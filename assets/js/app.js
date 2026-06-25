(function () {
  "use strict";

  const root = document.getElementById("app");
  const activities = window.SOURCE_ACTIVITIES || [];
  const meta = window.SOURCE_METADATA || {};
  const storageKey = meta.lessonStorageKey || "madrasati-unit-two-lesson-seven-v1";

  const initialState = () => ({
    version: 1,
    view: "home",
    started: false,
    submitted: false,
    currentActivity: 0,
    student: { name: "", school: "" },
    answers: {},
    theme: "light"
  });

  let state = loadState();

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved && saved.version === 1) {
        return {
          ...initialState(),
          ...saved,
          student: { ...initialState().student, ...(saved.student || {}) },
          answers: saved.answers || {}
        };
      }
    } catch (_) {}
    return initialState();
  }

  function saveState() {
    localStorage.setItem(storageKey, JSON.stringify(state));
  }

  function resetAttempt() {
    const theme = state.theme;
    state = initialState();
    state.theme = theme;
    saveState();
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[‘’]/g, "'")
      .replace(/[.,!?;:]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function allItems() {
    return activities.flatMap((activity) => activity.items || []);
  }

  function answerCount() {
    return allItems().length;
  }

  function answeredCount() {
    return allItems().filter((item) => normalize(state.answers[item.id])).length;
  }

  function marksFormat(value) {
    return Number(value).toFixed(2);
  }

  function itemIsCorrect(item) {
    return normalize(state.answers[item.id]) === normalize(item.answer);
  }

  function activityIsComplete(activity) {
    return (activity.items || []).every((item) => normalize(state.answers[item.id]));
  }

  function calculateResults() {
    let score = 0;
    const details = activities.map((activity) => {
      const items = activity.items.map((item) => {
        const correct = itemIsCorrect(item);
        const earned = correct ? Number(item.maxMarks) : 0;
        score += earned;
        return { item, correct, earned };
      });
      return { activity, items };
    });
    score = Number(score.toFixed(2));
    return {
      score,
      percentage: Number(((score / 100) * 100).toFixed(2)),
      details
    };
  }

  function logo(className = "") {
    return `<img class="madrasati-logo ${className}" src="./assets/images/madrasati-logo.png" alt="شعار منصة مدرسي">`;
  }

  function renderTopBar() {
    return `
      <header class="topbar">
        <button class="brand" type="button" data-action="home" aria-label="العودة إلى الصفحة الرئيسية">
          ${logo("top-logo")}
          <span class="brand-text"><strong>منصة مدرسي</strong><small dir="ltr">Interactive English Practice</small></span>
        </button>
        <div class="top-actions">
          ${state.started && !state.submitted ? '<button class="plain-button" type="button" data-action="review">مراجعة الإجابات</button>' : ""}
          <button class="theme-button" type="button" data-action="theme" aria-label="تبديل المظهر">
            <span aria-hidden="true">${state.theme === "dark" ? "☀" : "◐"}</span>
            <span>${state.theme === "dark" ? "فاتح" : "داكن"}</span>
          </button>
        </div>
      </header>
    `;
  }

  function renderHome() {
    const hasSaved = state.started && !state.submitted;
    root.innerHTML = `
      ${renderTopBar()}
      <main class="home-page">
        <section class="intro-card">
          <div class="intro-copy">
            <span class="eyebrow" dir="ltr">${escapeHtml(meta.unit || "UNIT TWO")} · ${escapeHtml(meta.lesson || "LESSON 7")}</span>
            <h1>منصة مدرسي</h1>
            <p>أكمل أنشطة الدرس بالترتيب نفسه، ثم راجع نتيجتك وإجاباتك.</p>
            <div class="stats" dir="ltr">
              <div><small>Activities</small><b>${meta.totalActivities || activities.length}</b></div>
              <div><small>Answers</small><b>${answerCount()}</b></div>
              <div><small>Total</small><b>${marksFormat(meta.totalMarks || 100)}</b></div>
            </div>
          </div>
          <div class="intro-logo">${logo("hero-logo")}</div>
        </section>

        <section class="student-card">
          <div class="section-heading">
            <div>
              <span class="eyebrow">بدء التدريب</span>
              <h2>بيانات الطالب اختيارية</h2>
              <p>يمكنك البدء مباشرة بدون كتابة الاسم أو المدرسة.</p>
            </div>
            <span class="optional-pill">اختياري</span>
          </div>
          <div class="student-fields">
            <label>
              <span>اسم الطالب <em>(اختياري)</em></span>
              <input data-student="name" type="text" autocomplete="name" value="${escapeHtml(state.student.name)}">
            </label>
            <label>
              <span>اسم المدرسة <em>(اختياري)</em></span>
              <input data-student="school" type="text" value="${escapeHtml(state.student.school)}">
            </label>
          </div>
          <div class="home-actions">
            ${hasSaved ? `
              <button class="secondary-button" type="button" data-action="new-attempt">بدء محاولة جديدة</button>
              <button class="primary-button" type="button" data-action="continue">استئناف التدريب</button>
            ` : `<button class="primary-button" type="button" data-action="start">ابدأ التدريب</button>`}
          </div>
        </section>
      </main>
    `;
  }

  function renderActivityNavigation() {
    return `
      <aside class="exam-sidebar">
        <section class="progress-card">
          <span>التقدم</span>
          <strong dir="ltr">${answeredCount()} / ${answerCount()}</strong>
          <div class="progress-track"><span style="width:${answerCount() ? (answeredCount() / answerCount()) * 100 : 0}%"></span></div>
          <small>تمت الإجابة عن ${answeredCount()} من أصل ${answerCount()}.</small>
        </section>
        <section class="navigator-card">
          <div class="navigator-title"><span>الأنشطة</span><b dir="ltr">${state.currentActivity + 1}/${activities.length}</b></div>
          <div class="activity-buttons">
            ${activities.map((activity, index) => `
              <button class="activity-button ${index === state.currentActivity ? "is-active" : ""} ${activityIsComplete(activity) ? "is-complete" : ""}" type="button" data-action="go-activity" data-index="${index}" aria-label="النشاط ${index + 1}">${index + 1}</button>
            `).join("")}
          </div>
        </section>
      </aside>
    `;
  }

  function renderActivityItem(item, index) {
    const answer = state.answers[item.id] || "";
    return `
      <article class="question-card" dir="ltr" lang="en">
        <div class="question-number">${item.number}</div>
        <div class="question-body">
          <p class="question-en">${escapeHtml(item.promptEn)}</p>
          ${item.promptAr ? `<p class="question-ar" dir="rtl">${escapeHtml(item.promptAr)}</p>` : ""}
          <textarea class="answer-field" data-answer="${escapeHtml(item.id)}" rows="2" aria-label="Answer for question ${item.number}">${escapeHtml(answer)}</textarea>
        </div>
      </article>
    `;
  }

  function renderActivity() {
    const activity = activities[state.currentActivity];
    const label = activity.sourceLabel ? `<span class="source-label">${escapeHtml(activity.sourceLabel)}</span>` : "";
    root.innerHTML = `
      ${renderTopBar()}
      <main class="exam-page">
        <div class="exam-layout">
          <section class="activity-panel">
            <header class="activity-header">
              <div>
                <span class="eyebrow">النشاط ${state.currentActivity + 1} من ${activities.length}</span>
                ${label}
              </div>
              <span class="page-badge">الصفحة ${activity.sourcePage}</span>
            </header>

            <section class="instruction-card">
              <p dir="ltr" lang="en">${escapeHtml(activity.instructionEn)}</p>
              ${activity.instructionAr ? `<p class="instruction-ar">${escapeHtml(activity.instructionAr)}</p>` : ""}
            </section>

            <section class="questions-list">
              ${activity.items.map(renderActivityItem).join("")}
            </section>

            <footer class="exam-footer">
              <button class="secondary-button" type="button" data-action="previous" ${state.currentActivity === 0 ? "disabled" : ""}>السابق</button>
              <div class="footer-actions">
                ${state.currentActivity < activities.length - 1
                  ? `<button class="primary-button" type="button" data-action="next">التالي</button>`
                  : `<button class="primary-button" type="button" data-action="review">مراجعة الإجابات</button>`}
              </div>
            </footer>
          </section>
          ${renderActivityNavigation()}
        </div>
      </main>
    `;
  }

  function renderReview() {
    const totalAnswered = answeredCount();
    root.innerHTML = `
      ${renderTopBar()}
      <main class="review-page">
        <section class="review-card">
          <div class="review-heading">
            <div>
              <span class="eyebrow">مراجعة الإجابات</span>
              <h1>راجع إجاباتك قبل التسليم</h1>
              <p>يمكنك الرجوع إلى أي نشاط لإكمال الإجابات أو تعديلها.</p>
            </div>
            <span class="review-total" dir="ltr">${totalAnswered}/${answerCount()}</span>
          </div>
          <div class="review-list">
            ${activities.map((activity, index) => {
              const answerItems = activity.items.filter((item) => normalize(state.answers[item.id])).length;
              return `
                <article class="review-row">
                  <div class="review-number">${index + 1}</div>
                  <div class="review-copy">
                    <strong>النشاط ${index + 1}</strong>
                    <small>الصفحة ${activity.sourcePage} · ${answerItems}/${activity.items.length} إجابة</small>
                  </div>
                  <button class="outline-button" type="button" data-action="go-activity" data-index="${index}">فتح النشاط</button>
                </article>
              `;
            }).join("")}
          </div>
          <div class="review-footer">
            <button class="secondary-button" type="button" data-action="resume">العودة للتدريب</button>
            <button class="primary-button" type="button" data-action="submit">تسليم التدريب</button>
          </div>
        </section>
      </main>
    `;
  }

  function renderResults() {
    const result = calculateResults();
    root.innerHTML = `
      ${renderTopBar()}
      <main class="results-page">
        <section class="result-hero">
          <div>
            <span class="eyebrow">النتيجة</span>
            <h1>تم تسليم التدريب</h1>
            <p>${state.student.name ? `الطالب: ${escapeHtml(state.student.name)}` : ""}</p>
          </div>
          <div class="score-orb" dir="ltr"><strong>${marksFormat(result.score)}</strong><small>/ 100.00</small></div>
        </section>

        <section class="result-metrics" dir="ltr">
          <div><span>Score</span><b>${marksFormat(result.score)}</b></div>
          <div><span>Percentage</span><b>${marksFormat(result.percentage)}%</b></div>
          <div><span>Correct</span><b>${result.details.flatMap((group) => group.items).filter((entry) => entry.correct).length}/${answerCount()}</b></div>
        </section>

        <section class="feedback-panel">
          <div class="feedback-heading">
            <span class="eyebrow">التصحيح</span>
            <h2>الإجابات الصحيحة من المصدر</h2>
          </div>
          ${result.details.map(({ activity, items }, groupIndex) => `
            <article class="feedback-activity">
              <header><span>النشاط ${groupIndex + 1}</span><small>الصفحة ${activity.sourcePage}</small></header>
              <div class="feedback-items">
                ${items.map(({ item, correct, earned }) => `
                  <div class="feedback-item ${correct ? "correct" : "wrong"}">
                    <div class="feedback-status">${correct ? "صحيح" : "غير صحيح"}</div>
                    <div class="feedback-content" dir="ltr" lang="en">
                      <p class="feedback-prompt"><b>${item.number}.</b> ${escapeHtml(item.promptEn)}</p>
                      <p><small>Your answer</small><span>${escapeHtml(state.answers[item.id] || "—")}</span></p>
                      <p><small>Correct answer</small><span>${escapeHtml(item.answer)}</span></p>
                      ${item.answerAr ? `<p class="feedback-ar" dir="rtl"><small>الإجابة في المصدر</small><span>${escapeHtml(item.answerAr)}</span></p>` : ""}
                    </div>
                    <div class="feedback-mark" dir="ltr">${marksFormat(earned)} / ${marksFormat(item.maxMarks)}</div>
                  </div>
                `).join("")}
              </div>
            </article>
          `).join("")}
          <div class="result-actions">
            <button class="secondary-button" type="button" data-action="home">الرئيسية</button>
            <button class="primary-button" type="button" data-action="new-attempt">بدء محاولة جديدة</button>
          </div>
        </section>
      </main>
    `;
  }

  function render() {
    document.documentElement.dataset.theme = state.theme;
    if (state.view === "home") return renderHome();
    if (state.view === "exam") return renderActivity();
    if (state.view === "review") return renderReview();
    if (state.view === "results") return renderResults();
    renderHome();
  }

  function openActivity(index) {
    state.currentActivity = Math.max(0, Math.min(index, activities.length - 1));
    state.view = "exam";
    state.started = true;
    saveState();
    render();
  }

  root.addEventListener("input", (event) => {
    const answerId = event.target.dataset.answer;
    const studentKey = event.target.dataset.student;
    if (answerId) {
      state.answers[answerId] = event.target.value;
      saveState();
    }
    if (studentKey) {
      state.student[studentKey] = event.target.value;
      saveState();
    }
  });

  root.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const action = button.dataset.action;

    if (action === "theme") {
      state.theme = state.theme === "dark" ? "light" : "dark";
      saveState();
      render();
      return;
    }
    if (action === "home") {
      state.view = "home";
      saveState();
      render();
      return;
    }
    if (action === "start") {
      state.started = true;
      state.submitted = false;
      state.view = "exam";
      state.currentActivity = 0;
      saveState();
      render();
      return;
    }
    if (action === "continue" || action === "resume") {
      state.view = "exam";
      state.started = true;
      saveState();
      render();
      return;
    }
    if (action === "new-attempt") {
      if (window.confirm("هل تريد بدء محاولة جديدة؟ ستُحذف إجابات المحاولة الحالية.")) {
        resetAttempt();
        state.view = "home";
        render();
      }
      return;
    }
    if (action === "go-activity") {
      openActivity(Number(button.dataset.index));
      return;
    }
    if (action === "previous") {
      openActivity(state.currentActivity - 1);
      return;
    }
    if (action === "next") {
      openActivity(state.currentActivity + 1);
      return;
    }
    if (action === "review") {
      state.view = "review";
      state.started = true;
      saveState();
      render();
      return;
    }
    if (action === "submit") {
      if (window.confirm("هل تريد تسليم التدريب وعرض التصحيح؟")) {
        state.submitted = true;
        state.view = "results";
        saveState();
        render();
      }
    }
  });

  render();
})();
