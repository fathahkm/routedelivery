import { app } from "./app";
import { connectDatabase } from "./database/connection";
import { env } from "./config/env";

const start = async () => {
  await connectDatabase();
  app.listen(env.port, () => {
    console.log(`API listening on port ${env.port}`);
  });
};

start().catch((error) => {
  console.error("Failed to start server", error);
  process.exit(1);
});
