import express from "express";
import { readFileSync } from "node:fs";

const file = new URL("./package.json", import.meta.url);
const { version } = JSON.parse(readFileSync(file));

const app = express();
const port = process.env.PORT ?? 3000;

app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", version });
});

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
