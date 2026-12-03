  import { Router } from "express";
  import { pool } from "./db.js";

  export const places = Router();

  // "Göteborg" -> "goteborg"
  export function slugify(text) {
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
      [slugify(q) + "%"]
    );
    res.json(rows);
  });

  // Get one place
  places.get("/:slug", async (req, res) => {
    const { rows } = await pool.query(
      "SELECT slug, name FROM places WHERE slug = $1",
      [req.params.slug]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: "place not found" });
    }
    res.json(rows[0]);
  });