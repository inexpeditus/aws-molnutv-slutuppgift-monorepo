import express from "express";
import { readFileSync } from "node:fs";
import { initDb } from "./db.js";
import { places } from "./places.js";
import { threads } from "./threads.js";
import { comments } from "./comments.js";

const file = new URL("./package.json", import.meta.url);
const { version } = JSON.parse(readFileSync(file));

const app = express();
const port = process.env.PORT ?? 3000;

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

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
