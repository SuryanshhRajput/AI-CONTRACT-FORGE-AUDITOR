// npm i express body-parser solc
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");
const solc = require("solc");
const fs = require("fs");
const path = require("path");

const app = express();
app.use(cors({ origin: "*", methods: ["GET", "POST", "OPTIONS"] }));
app.use(bodyParser.json({ limit: "5mb" }));

const projectRoot = path.resolve(__dirname, "..", "..");
const dependencyRoots = [
  path.join(__dirname, "node_modules"),
  path.join(projectRoot, "node_modules"),
  projectRoot
];

const resolveImportPath = (importPath) => {
  // Absolute paths or already provided sources
  if (path.isAbsolute(importPath) && fs.existsSync(importPath)) {
    return importPath;
  }

  for (const root of dependencyRoots) {
    const candidate = path.join(root, importPath);
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  return null;
};

const compileWithSolc = (input) => {
  const normalizedInput = {
    language: "Solidity",
    sources: input.sources,
    settings: input.settings ?? {
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
    },
  };

  const findImports = (importPath) => {
    try {
      if (normalizedInput.sources[importPath]?.content) {
        return { contents: normalizedInput.sources[importPath].content };
      }

      const resolvedPath = resolveImportPath(importPath);
      if (!resolvedPath) {
        console.warn(`[compiler] Missing import: ${importPath}`);
        return { error: `File not found: ${importPath}` };
      }

      const fileContents = fs.readFileSync(resolvedPath, "utf8");
      return { contents: fileContents };
    } catch (error) {
      console.error(`[compiler] Failed to load import ${importPath}:`, error);
      return { error: `Unable to load ${importPath}: ${error.message}` };
    }
  };

  return JSON.parse(solc.compile(JSON.stringify(normalizedInput), { import: findImports }));
};

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.post("/compile", (req, res) => {
  try {
    // Support both full standard JSON input and simplified body with `source`
    if (req.body && req.body.language === "Solidity" && req.body.sources) {
      const output = compileWithSolc(req.body);
      return res.json(output);
    }

    const { source, filename = "Contract.sol" } = req.body;
    if (typeof source !== "string" || !source.trim()) {
      return res.status(400).json({ error: "Invalid input source specified." });
    }

    const standardInput = {
      language: "Solidity",
      sources: {
        [filename]: { content: source },
      },
      settings: {
        optimizer: { enabled: true, runs: 200 },
        outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } },
      },
    };

    const output = compileWithSolc(standardInput);
    return res.json(output);
  } catch (err) {
    console.error("Compilation error:", err);
    return res.status(500).json({ error: err.toString() });
  }
});

const PORT = process.env.PORT || 4000;
const HOST = process.env.HOST || "0.0.0.0";
app.listen(PORT, HOST, () => {
  console.log(`solc compiler running on http://${HOST}:${PORT}`);
});
