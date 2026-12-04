const { connectDB, disconnectDB } = require("../config/db");
const { seedInitialData } = require("../services/seed.service");

(async () => {
  try {
    await connectDB();
    await seedInitialData();
    console.log("[SeedRunner] Database seeding complete.");
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error("[SeedRunner] Failed:", err);
    process.exit(1);
  }
})();
