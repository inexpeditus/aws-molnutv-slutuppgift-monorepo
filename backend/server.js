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

// Pages allowed to call the API, separated by commas
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.disable("x-powered-by");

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

// CORS: tells the browser which pages may read the responses
app.use((req, res, next) => {
  res.vary("Origin");
  const origin = req.get("origin");
  if (origin && allowedOrigins.includes(origin)) {
    res.set({
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
      "Access-Control-Max-Age": "600",
    });
  }
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
});

app.use(express.json());

app.use((req, res, next) => {
  if (req.body && JSON.stringify(req.body).includes("\\u0000")) {
    return res.status(400).json({ error: "invalid characters" });
  }
  next();
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", version });
});

app.use("/places", places);
app.use(threads);
app.use(comments);

// Error handler: log details, never send them to the client
app.use((err, req, res, next) => {
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: "invalid request" });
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
