window.PURSUITDESK_WORKSPACE.ready.then(() => {
  const script = document.createElement("script");
  script.src = "/workspace/app.js";
  document.body.append(script);
}).catch((error) => {
  const app = document.getElementById("app");
  app.textContent = "";
  const message = document.createElement("p");
  message.textContent = error.message || "PursuitDesk could not open the workspace.";
  const retry = document.createElement("button");
  retry.textContent = "Try again";
  retry.addEventListener("click", () => location.reload());
  app.append(message, retry);
});
