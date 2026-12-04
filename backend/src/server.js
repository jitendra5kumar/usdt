const app = require("./app");
const env = require("./config/env");
const { connectDB, disconnectDB } = require("./config/db");
const { seedInitialData } = require("./services/seed.service");

let server;

const startServer = async () => {
  try {
    await connectDB();
    await seedInitialData();

    server = app.listen(env.PORT, () => {
      console.log(
        `[Server] Running in ${env.NODE_ENV} mode on http://localhost:${env.PORT}`
      );
    });
  } catch (err) {
    console.error("[Server] Startup failed:", err);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
};

process.on("SIGINT", () => gracefulShutdown("SIGINT"));
process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));

startServer();
