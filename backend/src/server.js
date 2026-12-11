require("dotenv").config({ quiet: true });

const app = require("./app");
const connectDB = require("./config/db");
const { redactMongoUri } = require("./utils/redactMongoUri");

const DEFAULT_PORT = 5000;

/**
 * Start the HTTP listener used by local development and persistent hosts.
 *
 * Dependencies are injectable so startup can be exercised without a real
 * database. Vercel imports the exported app and never calls this.
 */
const startServer = async ({
  port = process.env.PORT || DEFAULT_PORT,
  connect = connectDB,
} = {}) => {
  await connect();

  return new Promise((resolve, reject) => {
    const onError = (error) => reject(error);
    const server = app.listen(port, () => {
      server.off("error", onError);
      console.log(`MIZAN Server running on port ${port}`);
      resolve(server);
    });

    server.once("error", onError);
  });
};

/**
 * CLI startup path. Sets a non-zero exit code on failure without terminating
 * the process abruptly from library/runtime code.
 */
const main = async ({ start = startServer } = {}) => {
  try {
    return await start();
  } catch (error) {
    console.error(
      "Server startup failed:",
      redactMongoUri(error && error.message)
    );
    process.exitCode = 1;
    return null;
  }
};

if (require.main === module && process.env.VERCEL !== "1") {
  main();
}

module.exports = app;
module.exports.startServer = startServer;
module.exports.main = main;
