import { createAuthClient } from "https://esm.sh/@neondatabase/auth";

(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const auth = createAuthClient("https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth");
  const root = $("learnerDashboard");
  if (!root) return;

  const readProgress = () => {
    try {
      const data = JSON.parse(localStorage.getItem("ethanKidsCode") || "{}");
      return {
        done: Array.isArray(data.done) ? data.done : [],
        stars: Math.max(0, Number(data.stars) || 0)
      };
    } catch (_) { return { done: [], stars: 0 }; }
  };
  const readChallenges = () => {
    try { const data = JSON.parse(localStorage.getItem("ethanCodeChallengeV8") || "{}"); return data && typeof data === "object" ? data : {}; }
    catch (_) { return {}; }
  };
  const render = () => {
    const courses = Array.isArray(window.ETHAN_CODE_COURSES) ? window.ETHAN_CODE_COURSES : [];
    const progress = readProgress();
    const total = courses.reduce((sum, course) => sum + (course.lessons?.length || 0), 0);
    const completed = progress.done.length;
    const challengeProgress = readChallenges();
    const challengeDone = Object.values(challengeProgress).filter(item => item?.done).length;
    const percent = total ? Math.min(100, Math.round(completed / total * 100)) : 0;
    $("dashLessonsDone").textContent = completed;
    $("dashLessonsTotal").textContent = total;
    $("dashLearningPercent").textContent = percent + "%";
    $("dashLearningStars").textContent = progress.stars;
    const challengeCount = $("dashChallengesDone");
    if (challengeCount) challengeCount.textContent = challengeDone + " / 12";
    $("dashOverallBar").style.width = percent + "%";

    const list = $("dashCourseList");
    list.replaceChildren();
    courses.forEach((course, index) => {
      const count = (course.lessons || []).filter((_, lessonIndex) => progress.done.includes(index + "-" + lessonIndex)).length;
      const courseTotal = course.lessons?.length || 0;
      const pct = courseTotal ? Math.round(count / courseTotal * 100) : 0;
      const card = document.createElement("a");
      card.className = "dash-course-row";
      card.href = "courses.html";
      const icon = document.createElement("span");
      icon.className = "dash-course-icon";
      icon.textContent = course.icon || "💻";
      const details = document.createElement("span");
      details.className = "dash-course-details";
      const name = document.createElement("strong");
      name.textContent = course.name;
      const meta = document.createElement("small");
      meta.textContent = count + " of " + courseTotal + " lessons completed";
      const track = document.createElement("span");
      track.className = "dash-course-track";
      const fill = document.createElement("i");
      fill.style.width = pct + "%";
      track.append(fill);
      details.append(name, meta, track);
      const percentage = document.createElement("b");
      percentage.className = "dash-course-percent";
      percentage.textContent = pct + "%";
      card.append(icon, details, percentage);
      list.append(card);
    });

    const achievements = [];
    achievements.push({ icon: "🌱", name: "Coding Starter", earned: true });
    achievements.push({ icon: "⭐", name: "Lesson Explorer", earned: completed >= 3 });
    achievements.push({ icon: "🛠️", name: "Young Builder", earned: completed >= 9 });
    achievements.push({ icon: "🏆", name: "Code Creator", earned: completed >= 18 });
    achievements.push({ icon: "🧪", name: "Challenge Finisher", earned: challengeDone >= 12 });
    $("dashAchievements").replaceChildren();
    achievements.forEach(item => {
      const badge = document.createElement("div");
      badge.className = "dash-achievement" + (item.earned ? " earned" : "");
      const icon = document.createElement("span");
      icon.textContent = item.icon;
      const name = document.createElement("strong");
      name.textContent = item.name;
      const state = document.createElement("small");
      state.textContent = item.earned ? "Achieved" : "Keep learning";
      badge.append(icon, name, state);
      $("dashAchievements").append(badge);
    });
  };

  const account = async () => {
    try {
      const result = await auth.getSession();
      const user = result?.data?.user || result?.data?.session?.user || result?.user || null;
      if (user) {
        $("dashAccountName").textContent = "Welcome back, " + (user.name || "learner");
        $("dashAccountState").textContent = "Your learner account is connected.";
        $("dashAccountLink").hidden = true;
      } else {
        $("dashAccountName").textContent = "Welcome to your learning space";
        $("dashAccountState").textContent = "Sign in to the Online Classroom to back up your progress across devices.";
        $("dashAccountLink").hidden = false;
      }
    } catch (_) {
      $("dashAccountName").textContent = "Your learning space";
      $("dashAccountState").textContent = "Account status could not be checked. Your device progress remains available.";
      $("dashAccountLink").hidden = false;
    }
  };

  render();
  account();
  window.addEventListener("ethan:cloud-state-loaded", render);
  window.addEventListener("ethan:progress-updated", render);
  window.addEventListener("ethan:challenge-progress-updated", render);
})();
