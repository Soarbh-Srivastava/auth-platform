import { createApp } from "./app";

import { env } from "./config/env";

import {
  connectDatabase,
  disconnectDatabase,
} from "./infrastructure/database/mongoose";

async function bootStrap() {
  await connectDatabase();
  const app = createApp();
  const server = app.listen(env.PORT, "127.0.0.1", () => {
    console.log(`Server is running on http://127.0.0.1:${env.PORT}`);
  });

  let shuttingDown = false;
  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`Received ${signal}. Shutting down gracefully...`);
    server.close(async (error) => {
      try {
        await disconnectDatabase();
        if (error) {
          console.error("Error during shutdown:", error);
          process.exitCode = 1;
        }
      } catch (dbError) {
        console.error("Error during database disconnection:", dbError);
        process.exitCode = 1;
      }
    });
  };
  process.on("SIGINT", () => void shutdown("SIGINT"));
  process.on("SIGTERM", () => void shutdown("SIGTERM"));
}

bootStrap().catch((error: unknown) => {
  console.error("Error during bootstrap:", error);
  process.exit(1);
});
