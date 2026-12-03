
import app from "./app";
import { connectDB, pool } from "./config/db";
import { env } from "./config/env";

const startServer = async (): Promise<void> => {
  try {
    // 1. Verify PostgreSQL connection before starting Express
    await connectDB();

    // 2. Start Express server
    const server = app.listen(env.PORT, () => {
      console.log("----------------------------------------");
      console.log("🚀 EventHive API started successfully");
      console.log(`🌐 URL: http://localhost:${env.PORT}`);
      console.log(`🌍 Environment: ${env.NODE_ENV}`);
      console.log("----------------------------------------");
    });

    // 3. Prevent multiple shutdown executions
    let isShuttingDown = false;

    // 4. Graceful shutdown
    const shutdown = (signal: string): void => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`\n${signal} received. Shutting down EventHive...`);

      server.close(async (error) => {
        try {
          // Close PostgreSQL connection pool
          await pool.end();
          console.log("✅ Database pool closed.");

          if (error) {
            console.error("❌ Server shutdown error:", error);
            process.exitCode = 1;
            return;
          }

          console.log("✅ HTTP server closed.");
          console.log("👋 EventHive shutdown completed.");
          process.exitCode = 0;
        } catch (poolError) {
          console.error("❌ Database pool shutdown error:", poolError);
          process.exitCode = 1;
        }
      });
    };

    // 5. Listen for shutdown signals
    process.once("SIGTERM", () => shutdown("SIGTERM"));
    process.once("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("❌ Failed to start EventHive:", error);

    try {
      await pool.end();
      console.log("Database pool closed after startup failure.");
    } catch (poolError) {
      console.error("❌ Database pool shutdown error:", poolError);
    }

    process.exitCode = 1;
  }
};

// Start local HTTP server (Vercel @vercel/node invokes the exported app directly)
if (!process.env.VERCEL) {
  void startServer();
}

export default app;
