import { Router } from "express";
import { pool } from "./db.js";

export const places = Router();

// "Göteborg" -> "goteborg"
function slugify(text) {
  return text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// Search places
places.get("/", async (req, res) => {
  const q = typeof req.query.q === "string" ? req.query.q : "";
  const { rows } = await pool.query(
    `SELECT slug, name FROM places
       WHERE slug LIKE $1 ORDER BY name LIMIT 20`,
    [slugify(q) + "%"],
  );
  res.json(rows);
});

// Get one place
places.get("/:slug", async (req, res) => {
  const { rows } = await pool.query(
    "SELECT slug, name FROM places WHERE slug = $1",
    [req.params.slug],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "place not found" });
  }
  res.json(rows[0]);
});

// Create a place
places.post("/", async (req, res) => {
  const input = req.body?.name;
  const name = typeof input === "string" ? input.trim() : "";
  const slug = slugify(name);
  if (slug.length < 2 || name.length > 50) {
    return res.status(400).json({ error: "invalid name" });
  }
  const { rows } = await pool.query(
    `INSERT INTO places (slug, name) VALUES ($1, $2)
       ON CONFLICT (slug) DO NOTHING
       RETURNING slug, name`,
    [slug, name],
  );
  if (rows.length === 0) {
    return res.status(409).json({
      error: "place already exists",
      slug,
    });
  }
  res.status(201).json(rows[0]);
});
