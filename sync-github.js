const { execSync } = require("child_process");
const path = require("path");

const workspaceDir = __dirname;
const commitMessage = process.argv[2] || "Actualizar mods y distribution.json";

function run(cmd) {
  console.log(`> ${cmd}`);
  execSync(cmd, { cwd: workspaceDir, stdio: "inherit" });
}

try {
  run("git status");
  run("git add .");
  run(`git commit -m "${commitMessage.replace(/"/g, '\\"')}"`);
  run("git push");
  console.log("Cambios subidos correctamente a GitHub.");
} catch (err) {
  console.error("Revisa si hay cambios nuevos o si el repositorio ya está inicializado en NebulaWorkspace.");
  process.exit(1);
}