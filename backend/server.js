import express from "express";
import { readFileSync } from "node:fs";
import { initDb, pool } from "./db.js";
import { places } from "./places.js";
import { threads } from "./threads.js";
import { comments } from "./comments.js";

const file = new URL("./package.json", import.meta.url);
const { version } = JSON.parse(readFileSync(file));

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());

app.use((req, res, next) => {
  const start = Date.now();
  res.on("finish", () => {
    console.log(
      JSON.stringify({
        method: req.method,
        path: req.originalUrl.split("?")[0],
        status: res.statusCode,
        ms: Date.now() - start,
      }),
    );
  });
  next();
});

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", version });
});

app.use("/places", places);
app.use(threads);
app.use(comments);

// Error handler: log details, never send them to the client
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "invalid JSON" });
  }
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

await initDb();
console.log("Database ready");

const server = app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});

// ECS sends SIGTERM before it stops a container
process.on("SIGTERM", () => {
  console.log("SIGTERM received, shutting down");
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
});
