"use strict";
importScripts("https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js");
let pyodide;
self.onmessage = async event => {
 const { id, code } = event.data;
 try {
  if (!pyodide) { self.postMessage({ id, type: "status", text: "Loading Python runtime…" }); pyodide = await loadPyodide(); }
  const lines = [];
  pyodide.setStdout({ batched: text => lines.push(text) });
  pyodide.setStderr({ batched: text => lines.push(text) });
  await pyodide.runPythonAsync(code);
  self.postMessage({ id, type: "result", text: lines.join("\n") || "(Program finished with no printed output.)" });
 } catch (error) { self.postMessage({ id, type: "error", text: String(error) }); }
};