import { createAuthClient } from "https://esm.sh/@neondatabase/auth";
(() => {
 "use strict";
 const $ = id => document.getElementById(id);
 const root = $("cloudProjects");
 if (!root) return;
 const AUTH_URL = "https://ep-autumn-firefly-ba3rs5vd.neonauth.c-8.eu-central-1.aws.neon.tech/ethancode/auth";
 const DATA_URL = "https://ep-autumn-firefly-ba3rs5vd.apirest.c-8.eu-central-1.aws.neon.tech/ethancode/rest/v1";
 const auth = createAuthClient(AUTH_URL);
 let user = null, selectedId = null, projects = [], busy = false;
 const status = (message, kind = "") => { $("cloudProjectStatus").textContent = message; $("cloudProjectStatus").dataset.state = kind; };
 const token = async () => {
  const result = await auth.getJWTToken();
  const value = result?.data?.token || result?.token || result;
  if (typeof value !== "string" || !value) throw new Error("Please sign in again to use cloud projects.");
  return value;
 };
 const api = async (path, options = {}) => {
  const jwt = await token();
  const response = await fetch(DATA_URL + path, { ...options, headers: {
   Authorization: "Bearer " + jwt, "Content-Type": "application/json", Accept: "application/json",
   ...(options.headers || {})
  }});
  const raw = await response.text(); let body = null;
  try { body = raw ? JSON.parse(raw) : null; } catch (_) { body = raw; }
  if (!response.ok) throw new Error(body?.message || body?.details || body?.hint || "Cloud project request failed (" + response.status + ").");
  return body;
 };
 const escapeText = value => String(value || "");
 const currentContent = type => type === "python"
  ? { code: $("pythonCode")?.value || "" }
  : { html: $("studioHtml")?.value || "", css: $("studioCss")?.value || "", js: $("studioJs")?.value || "" };
 const loadContent = (type, content) => {
  if (type === "python") {
   if ($("pythonCode")) { $("pythonCode").value = String(content?.code || ""); $("pythonCode").dispatchEvent(new Event("input", { bubbles: true })); }
   $("pythonStudio")?.scrollIntoView({ behavior: "smooth", block: "start" });
  } else {
   ["html","css","js"].forEach(key => { const input = $("studio" + key[0].toUpperCase() + key.slice(1)); if (input) { input.value = String(content?.[key] || ""); input.dispatchEvent(new Event("input", { bubbles: true })); } });
   $("studioRun")?.click();
   $("studioOutput")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  $("cloudProjectType").value = type;
 };
 const render = () => {
  const list = $("cloudProjectList"); list.replaceChildren();
  if (!projects.length) { const p = document.createElement("p"); p.textContent = "No cloud projects yet. Save your first project above."; list.append(p); return; }
  projects.forEach(project => {
   const row = document.createElement("article"); row.className = "cloud-project-row" + (project.id === selectedId ? " selected" : "");
   const details = document.createElement("div"), title = document.createElement("strong"), meta = document.createElement("small");
   title.textContent = project.title;
   meta.textContent = (project.project_type === "python" ? "Python" : "HTML, CSS & JavaScript") + " · Updated " + new Date(project.updated_at).toLocaleString();
   details.append(title, meta);
   const actions = document.createElement("div");
   const open = document.createElement("button"); open.type = "button"; open.className = "secondary"; open.textContent = "Open";
   open.addEventListener("click", () => { selectedId = project.id; $("cloudProjectTitle").value = project.title; loadContent(project.project_type, project.content); render(); status("Project opened from your account.", "success"); });
   const choose = document.createElement("button"); choose.type = "button"; choose.className = "secondary"; choose.textContent = "Select";
   choose.addEventListener("click", () => { selectedId = project.id; $("cloudProjectTitle").value = project.title; $("cloudProjectType").value = project.project_type; render(); status("Selected for updating.", "success"); });
   actions.append(open, choose); row.append(details, actions); list.append(row);
  });
 };
 const refresh = async () => {
  if (!user) return;
  status("Loading your saved projects…", "syncing");
  projects = await api("/ethan_code_projects?select=id,title,project_type,content,updated_at&order=updated_at.desc&limit=50");
  render(); status("Your cloud portfolio is up to date.", "success");
 };
 const save = async () => {
  if (!user || busy) return;
  const title = $("cloudProjectTitle").value.trim(), type = $("cloudProjectType").value;
  if (!title || title.length > 120) { status("Enter a project name between 1 and 120 characters.", "error"); $("cloudProjectTitle").focus(); return; }
  const content = currentContent(type);
  if (!Object.values(content).some(value => value.trim())) { status("Add some code before saving this project.", "error"); return; }
  if (new TextEncoder().encode(JSON.stringify(content)).length > 450000) { status("This project is too large to save. Reduce it below 450 KB.", "error"); return; }
  busy = true; $("cloudProjectSave").disabled = true; status("Saving your project securely…", "syncing");
  try {
   const payload = { title, project_type: type, content, updated_at: new Date().toISOString() };
   if (selectedId) {
    await api("/ethan_code_projects?id=eq." + encodeURIComponent(selectedId), { method: "PATCH", headers: { Prefer: "return=minimal" }, body: JSON.stringify(payload) });
   } else {
    const rows = await api("/ethan_code_projects", { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(payload) });
    selectedId = rows?.[0]?.id || null;
   }
   await refresh(); status("Project saved to your Ethan Code account.", "success");
  } catch (error) { status(error.message || "Could not save your project.", "error"); }
  finally { busy = false; $("cloudProjectSave").disabled = false; }
 };
 const init = async () => {
  try {
   const result = await auth.getSession();
   user = result?.data?.user || result?.data?.session?.user || result?.user || null;
   if (!user) { status("Sign in to save projects to your account."); $("cloudProjectList").textContent = "Please sign in through Ethan Code Online Classroom, then return here."; $("cloudProjectSave").disabled = true; return; }
   await refresh();
  } catch (error) { status(error.message || "Could not connect to your account.", "error"); }
 };
 $("cloudProjectSave").addEventListener("click", save);
 $("cloudProjectRefresh").addEventListener("click", () => refresh().catch(error => status(error.message, "error")));
 $("cloudProjectNew").addEventListener("click", () => { selectedId = null; $("cloudProjectTitle").value = "My new project"; $("cloudProjectType").value = "web"; loadContent("web", {html:"<h1>My new project</h1>",css:"body { font-family: sans-serif; }",js:""}); status("New project ready. Save it when you are happy.", ""); render(); });
 $("cloudProjectType").addEventListener("change", () => { status("Choose the editor contents you want to save: web code or Python code."); });
 init();
})();