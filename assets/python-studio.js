(() => {
 "use strict";
 const $ = id => document.getElementById(id);
 const code = $("pythonCode"), output = $("pythonOutput"), status = $("pythonStatus");
 if (!code || !output || !status) return;
 const key = "ethan-code-python-v1";
 const examples = {
  hello: 'name = "Ethan Learner"\nprint("Hello,", name)\nprint("Welcome to Python!")',
  variables: 'name = "Ada"\nage = 12\nnext_year = age + 1\nprint(name, "will be", next_year, "next year.")',
  loop: 'for number in range(1, 6):\n    print("Practice round", number)',
  function: 'def greet(name):\n    return "Hello, " + name + "!"\n\nprint(greet("Ethan"))',
  list: 'projects = ["My website", "Mini game", "Python quiz"]\nfor project in projects:\n    print("Project:", project)'
 };
 try { const saved = localStorage.getItem(key); if (saved) code.value = saved; } catch (_) {}
 const save = () => { try { localStorage.setItem(key, code.value); $("pythonSaveState").textContent = "Saved on this device"; } catch (_) { $("pythonSaveState").textContent = "Local save unavailable"; } };
 code.addEventListener("input", save);
 let worker = null, timer = null, requestId = 0, busy = false;
 const setBusy = value => { busy = value; $("pythonRun").disabled = value; $("pythonStop").disabled = !value; };
 const stop = message => { if (worker) worker.terminate(); worker = null; clearTimeout(timer); setBusy(false); if (message) { output.textContent = message; status.textContent = "Execution stopped"; } };
 const createWorker = () => {
  const instance = new Worker("assets/python-worker.js");
  instance.onmessage = event => {
   if (event.data.id !== requestId) return;
   if (event.data.type === "status") status.textContent = event.data.text;
   if (event.data.type === "result" || event.data.type === "error") { clearTimeout(timer); setBusy(false); output.textContent = event.data.text; status.textContent = event.data.type === "error" ? "Python reported an error" : "Program completed"; }
  };
  instance.onerror = () => { clearTimeout(timer); setBusy(false); status.textContent = "Python runtime could not start"; output.textContent = "Could not load Python. Check your internet connection and try again."; };
  return instance;
 };
 $("pythonRun").addEventListener("click", () => { if (busy) return; save(); output.textContent = "Starting Python…"; setBusy(true); status.textContent = "Starting Python runtime…"; if (!worker) worker = createWorker(); requestId += 1; worker.postMessage({ id: requestId, code: code.value }); timer = setTimeout(() => stop("Stopped after 12 seconds to keep the learning page responsive."), 12000); });
 $("pythonStop").addEventListener("click", () => stop("You stopped this run."));
 $("pythonClear").addEventListener("click", () => { output.textContent = "Output cleared."; });
 $("pythonLoadExample").addEventListener("click", () => { code.value = examples[$("pythonExample").value] || examples.hello; save(); output.textContent = "Example loaded. Press Run Python."; });
 $("pythonDownload").addEventListener("click", () => { const blob = new Blob([code.value], { type: "text/x-python;charset=utf-8" }); const url = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = url; link.download = "my-ethan-code-program.py"; document.body.append(link); link.click(); link.remove(); URL.revokeObjectURL(url); });
 $("pythonStop").disabled = true;
 window.addEventListener("pagehide", () => stop());
})();