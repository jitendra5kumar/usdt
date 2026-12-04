const mongoose = require("mongoose");
const path = require("path");
const fs = require("fs");
const env = require("./env");

let memoryServer = null;

const connectDB = async () => {
  mongoose.set("strictQuery", true);

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3500,
    });
    console.log(`[MongoDB] Connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    const isLocalUri =
      env.MONGODB_URI.includes("127.0.0.1") || env.MONGODB_URI.includes("localhost");

    if (env.NODE_ENV !== "production" && isLocalUri) {
      console.warn(
        `[MongoDB] Local mongod not running on ${env.MONGODB_URI}. Starting embedded MongoDB server...`
      );
      const { MongoMemoryServer } = require("mongodb-memory-server");
      const dbPath = path.resolve(__dirname, "../../.data/mongodb");
      fs.mkdirSync(dbPath, { recursive: true });

      try {
        memoryServer = await MongoMemoryServer.create({
          instance: {
            port: 27017,
            dbName: "usdtweb",
            dbPath,
            storageEngine: "wiredTiger",
          },
        });
      } catch {
        memoryServer = await MongoMemoryServer.create({
          instance: { dbName: "usdtweb" },
        });
      }

      const uri = memoryServer.getUri("usdtweb");
      const conn = await mongoose.connect(uri);
      console.log(`[MongoDB] Embedded server running at ${uri}`);
      return conn;
    }

    console.error("[MongoDB] Connection failed:", err.message);
    throw err;
  }
};

const disconnectDB = async () => {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

module.exports = { connectDB, disconnectDB };
