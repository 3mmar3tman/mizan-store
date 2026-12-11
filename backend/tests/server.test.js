const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

const app = require("../src/server");
const { main, startServer } = require("../src/server");

const backendRoot = path.resolve(__dirname, "..");

test("server module exports the Express app without listening", () => {
  assert.equal(typeof app, "function");
  assert.equal(typeof app.listen, "function");
  assert.equal(typeof app.get, "function");
});

test("does not start a listener when VERCEL is set", () => {
  const output = execFileSync(
    process.execPath,
    ["src/server.js"],
    {
      cwd: backendRoot,
      encoding: "utf8",
      timeout: 10_000,
      env: {
        ...process.env,
        VERCEL: "1",
        // Keep dotenv from supplying a real URI if the guard regresses.
        MONGO_URI: "",
      },
    }
  );

  assert.doesNotMatch(output, /MIZAN Server running/);
});

test("startServer listens for local development without a real database", async () => {
  const server = await startServer({
    port: 0,
    connect: async () => {},
  });

  try {
    const { port } = server.address();
    const response = await fetch(
      `http://127.0.0.1:${port}/api/health`
    );
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.success, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test("startServer rejects when the database connection fails", async () => {
  await assert.rejects(
    startServer({
      port: 0,
      connect: async () => {
        throw new Error("connection failed");
      },
    }),
    /connection failed/
  );
});

test("main records startup failure without exiting or leaking the URI", async () => {
  const previousExitCode = process.exitCode;
  const originalConsoleError = console.error;
  const logs = [];

  console.error = (...args) => {
    logs.push(args.join(" "));
  };
  process.exitCode = undefined;

  try {
    await main({
      start: async () => {
        throw new Error(
          "mongodb://user:secret@cluster.example.test/mizan failed"
        );
      },
    });

    const output = logs.join("\n");

    assert.equal(process.exitCode, 1);
    assert.match(output, /Server startup failed/);
    assert.match(output, /redacted-mongodb-uri/);
    assert.ok(!output.includes("user:secret"));
  } finally {
    console.error = originalConsoleError;
    process.exitCode = previousExitCode;
  }
});
