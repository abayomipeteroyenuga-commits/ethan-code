import test from "node:test";
import assert from "node:assert/strict";
import { readdir, readFile, access } from "node:fs/promises";
import { join } from "node:path";
import { execFileSync } from "node:child_process";

const root = process.cwd();
const pages = [
  "index.html", "my-classroom.html", "courses.html", "coding-tools.html",
  "block-lab.html", "code-studio.html", "practice.html", "projects.html", "classroom.html"
];

test("all Ethan Code pages load the shared navigation", async () => {
  for (const page of pages) {
    const html = await readFile(join(root, page), "utf8");
    assert.match(html, /assets\/pro-navigation\.js/, page + " must load shared navigation");
  }
});

test("all local script references resolve", async () => {
  for (const page of pages) {
    const html = await readFile(join(root, page), "utf8");
    const refs = [...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map(m => m[1]);
    for (const ref of refs) {
      if (/^(https?:)?\/\//i.test(ref) || ref.startsWith("data:")) continue;
      await access(join(root, ref.split(/[?#]/)[0]));
    }
  }
});

test("all JavaScript files parse successfully", async () => {
  const walk = async dir => {
    const entries = await readdir(dir, { withFileTypes: true });
    const files = [];
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) files.push(...await walk(path));
      else if (entry.isFile() && entry.name.endsWith(".js")) files.push(path);
    }
    return files;
  };
  const files = [...await walk(join(root, "assets")), join(root, "sw.js")];
  for (const file of files) execFileSync(process.execPath, ["--check", file], { stdio: "pipe" });
});

test("classroom signup no longer contains the obsolete OTP flow", async () => {
  const html = await readFile(join(root, "classroom.html"), "utf8");
  const script = await readFile(join(root, "assets/ethan-classroom-cloud.js"), "utf8");
  assert.doesNotMatch(html, /cloudOtpPanel|cloudVerifyOtp|Email verification code/i);
  assert.doesNotMatch(script, /emailOtp\.verifyEmail|cloudVerifyOtp|cloudOtpPanel/);
});

test("code previews remain sandboxed", async () => {
  for (const page of ["my-classroom.html", "courses.html", "coding-tools.html", "block-lab.html", "code-studio.html", "practice.html", "projects.html", "classroom.html"]) {
    const html = await readFile(join(root, page), "utf8");
    assert.match(html, /<iframe[^>]*\bsandbox=/i, page + " must keep iframe sandboxing");
  }
});

test("Python Lab is available and loaded on Code Studio", async () => {
  const html = await readFile(join(root, "code-studio.html"), "utf8");
  const script = await readFile(join(root, "assets/python-studio.js"), "utf8");
  const worker = await readFile(join(root, "assets/python-worker.js"), "utf8");
  const sw = await readFile(join(root, "sw.js"), "utf8");
  assert.match(html, /id="pythonStudio"/);
  assert.match(html, /assets\/python-studio\.js/);
  assert.match(script, /new Worker\("assets\/python-worker\.js"\)/);
  assert.match(worker, /pyodide\/v0\.27\.7/);
  assert.match(script, /12000/);
  assert.match(sw, /ethan-code-v8-33/);
  assert.match(sw, /assets\/python-worker\.js/);
});
test("cloud project portfolio is authenticated and included in PWA", async () => {
  const html = await readFile(join(root, "code-studio.html"), "utf8");
  const script = await readFile(join(root, "assets/cloud-projects.js"), "utf8");
  const sw = await readFile(join(root, "sw.js"), "utf8");
  assert.match(html, /id="cloudProjects"/);
  assert.match(html, /assets\/cloud-projects\.js/);
  assert.match(script, /createAuthClient/);
  assert.match(script, /ethan_code_projects/);
  assert.match(script, /project_type/);
  assert.match(script, /Prefer: "return=representation"/);
  assert.match(script, /cloudProjectSearch/);
  assert.match(script, /cloudProjectFilter/);
  assert.match(script, /cloudProjectSort/);
  assert.match(script, /Duplicate/);
  assert.match(script, /method:"DELETE"/);
  assert.match(script, /DRAFT_KEY/);
  assert.match(sw, /ethan-code-v8-33/);
  assert.match(sw, /assets\/cloud-projects\.js/);
});
