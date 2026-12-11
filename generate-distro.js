const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const workspaceDir = __dirname;
const modsDir = path.join(workspaceDir, "mods");
const outputFile = path.join(workspaceDir, "distribution.json");

const baseUrl =
  "https://raw.githubusercontent.com/tercero2018-ship-it/mcfeka-distro/main/mods";
const manifestUrl =
  "https://raw.githubusercontent.com/tercero2018-ship-it/mcfeka-distro/main/fabric-version-manifest.json";

function getFileMd5(filePath) {
  const buffer = fs.readFileSync(filePath);
  return crypto.createHash("md5").update(buffer).digest("hex");
}

function getFileSize(filePath) {
  return fs.statSync(filePath).size;
}

if (!fs.existsSync(modsDir)) {
  console.error("No existe la carpeta mods en:", modsDir);
  process.exit(1);
}

let existingFabricModule = null;
if (fs.existsSync(outputFile)) {
  try {
    const prevData = JSON.parse(fs.readFileSync(outputFile, "utf8"));
    const prevServer = prevData.servers && prevData.servers[0];
    if (prevServer && Array.isArray(prevServer.modules)) {
      existingFabricModule = prevServer.modules.find(
        (m) => m.type === "Fabric"
      );
    }
  } catch (err) {
    console.warn("No se pudo leer el distribution.json previo, se usará base nueva.");
  }
}

const loaderJarName = "fabric-loader-0.20.1.jar";
const loaderJarPath = path.join(modsDir, loaderJarName);
const loaderMd5 = fs.existsSync(loaderJarPath)
  ? getFileMd5(loaderJarPath)
  : existingFabricModule?.artifact?.MD5 || "2e3dc8eebfde75fc8078c931090cd46f";
const loaderSize = fs.existsSync(loaderJarPath)
  ? getFileSize(loaderJarPath)
  : existingFabricModule?.artifact?.size || 1988880;

const fabricModule = existingFabricModule
  ? {
      ...existingFabricModule,
      artifact: {
        ...existingFabricModule.artifact,
        size: loaderSize,
        MD5: loaderMd5,
        url: `${baseUrl}/${encodeURIComponent(loaderJarName)}`,
      },
      subModules: Array.isArray(existingFabricModule.subModules)
        ? existingFabricModule.subModules.map((sub) =>
            sub.type === "FabricMod"
              ? {
                  ...sub,
                  artifact: {
                    ...sub.artifact,
                    size: loaderSize,
                    MD5: loaderMd5,
                    url: `${baseUrl}/${encodeURIComponent(loaderJarName)}`,
                  },
                }
              : sub
          )
        : [
            {
              id: "net.fabricmc:fabric-loader:0.20.1",
              name: "Fabric Loader",
              type: "FabricMod",
              artifact: {
                size: loaderSize,
                MD5: loaderMd5,
                url: `${baseUrl}/${encodeURIComponent(loaderJarName)}`,
              },
            },
            {
              id: "fabric-loader-version-manifest-0.20.1-26.3",
              name: "Fabric Version Manifest",
              type: "VersionManifest",
              artifact: {
                size: 2838,
                MD5: "b3cf8ef72cdbe2fa4461bf1347b3eca4",
                url: manifestUrl,
              },
            },
          ],
    }
  : {
      id: "net.fabricmc:fabric-loader:0.20.1-26.3",
      name: "Fabric",
      type: "Fabric",
      version: "0.20.1-26.3",
      artifact: {
        size: loaderSize,
        MD5: loaderMd5,
        url: `${baseUrl}/${encodeURIComponent(loaderJarName)}`,
      },
      subModules: [
        {
          id: "net.fabricmc:fabric-loader:0.20.1",
          name: "Fabric Loader",
          type: "FabricMod",
          artifact: {
            size: loaderSize,
            MD5: loaderMd5,
            url: `${baseUrl}/${encodeURIComponent(loaderJarName)}`,
          },
        },
        {
          id: "fabric-loader-version-manifest-0.20.1-26.3",
          name: "Fabric Version Manifest",
          type: "VersionManifest",
          artifact: {
            size: 2838,
            MD5: "b3cf8ef72cdbe2fa4461bf1347b3eca4",
            url: manifestUrl,
          },
        },
      ],
    };

const jarFiles = fs
  .readdirSync(modsDir, { withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith(".jar"))
  .map((entry) => entry.name)
  .filter((name) => name !== loaderJarName)
  .sort((a, b) => a.localeCompare(b));

const modModules = jarFiles.map((fileName) => {
  const fullPath = path.join(modsDir, fileName);
  const baseName = fileName.replace(/\.jar$/i, "");
  return {
    id: `${baseName}:26.3`,
    name: baseName,
    type: "FabricMod",
    artifact: {
      size: getFileSize(fullPath),
      MD5: getFileMd5(fullPath),
      url: `${baseUrl}/${encodeURIComponent(fileName)}`,
    },
  };
});

const distribution = {
  version: "1.0.0",
  rss: "",
  discord: {
    clientId: "",
    smallImageText: "",
    smallImageKey: "",
  },
  servers: [
    {
      id: "mcfeka-26-3",
      name: "MCFEKA 26.3",
      description: "Servidor Fabric 26.3 con Iris Shaders",
      icon: "",
      version: "1.0.0",
      address: "103.195.100.57:25608",
      minecraftVersion: "26.3",
      javaOptions: {
        suggestedMajor: 25,
        supported: ">=25.x",
      },
      discord: {
        shortId: "MCFEKA",
        largeImageText: "MCFEKA 26.3",
        largeImageKey: "",
      },
      mainServer: true,
      autoconnect: true,
      modules: [fabricModule, ...modModules],
    },
  ],
};

fs.writeFileSync(outputFile, JSON.stringify(distribution, null, 2) + "\n", "utf8");
console.log(`Listo: distribution.json actualizado con ${modModules.length} mods.`);