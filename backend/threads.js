import { Router } from "express";
import { pool, transaction } from "./db.js";
import { findUser, getOrCreateUser } from "./users.js";
import { slugify } from "./places.js";

export const threads = Router();

function clean(value, max) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > 0 && text.length <= max ? text : null;
}

// List threads in a place, newest first
threads.get("/places/:slug/threads", async (req, res) => {
  const { rows } = await pool.query(
    `SELECT t.id, v.title, v.version, t.created_at,
              u.public_id AS author
       FROM threads t
       JOIN places p ON p.id = t.place_id
       JOIN users u ON u.id = t.user_id
       JOIN LATERAL (
         SELECT title, version FROM thread_versions
         WHERE thread_id = t.id
         ORDER BY version DESC LIMIT 1
       ) v ON true
       WHERE p.slug = $1
       ORDER BY t.id DESC LIMIT 50`,
    [req.params.slug],
  );
  res.json(rows);
});

threads.post("/places/:slug/threads", async (req, res) => {
  const { slug } = req.params;
  const title = clean(req.body?.title, 120);
  const body = clean(req.body?.body, 5000);
  const name = clean(req.body?.place, 50) ?? slug;
  if (!title || !body) {
    return res.status(400).json({ error: "invalid title or body" });
  }
  if (slug.length < 2 || slug.length > 50 || slugify(name) !== slug) {
    return res.status(400).json({ error: "invalid place" });
  }
  const result = await transaction(async (db) => {
    const user = await getOrCreateUser(req, db);
    if (!user) return null;
    await db.query(
      `INSERT INTO places (slug, name) VALUES ($1, $2)
         ON CONFLICT (slug) DO NOTHING`,
      [slug, name]
    );
    const { rows } = await db.query(
      `INSERT INTO threads (place_id, user_id)
         SELECT id, $2 FROM places WHERE slug = $1
         RETURNING id`,
      [slug, user.id]
    );
    await db.query(
      `INSERT INTO thread_versions
           (thread_id, version, title, body)
         VALUES ($1, 1, $2, $3)`,
      [rows[0].id, title, body]
    );
    return {
      id: rows[0].id,
      author: user.public_id,
      code: user.code,
    };
  });
  if (!result) {
    return res.status(401).json({ error: "wrong code" });
  }
  res.set("Cache-Control", "no-store");
  res.status(201).json(result);
});

// Get one thread, latest version
threads.get("/threads/:id", async (req, res) => {
  if (!/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const { rows } = await pool.query(
    `SELECT t.id, v.title, v.body, v.version, t.created_at,
              p.slug AS place, u.public_id AS author
       FROM threads t
       JOIN places p ON p.id = t.place_id
       JOIN users u ON u.id = t.user_id
       JOIN thread_versions v ON v.thread_id = t.id
       WHERE t.id = $1
       ORDER BY v.version DESC LIMIT 1`,
    [req.params.id],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "thread not found" });
  }
  res.json(rows[0]);
});

threads.put("/threads/:id", async (req, res) => {
  if (!/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const title = clean(req.body?.title, 120);
  const body = clean(req.body?.body, 5000);
  if (!title || !body) {
    return res.status(400).json({ error: "invalid title or body" });
  }
  const user = await findUser(req, pool);
  if (!user) {
    return res.status(401).json({ error: "missing or wrong code" });
  }
  const result = await transaction(async (db) => {
    // Lock the thread so two edits cannot get the same version
    const { rows } = await db.query(
      "SELECT user_id FROM threads WHERE id = $1 FOR UPDATE",
      [req.params.id],
    );
    if (rows.length === 0) {
      return { status: 404, data: { error: "thread not found" } };
    }
    if (rows[0].user_id !== user.id) {
      return { status: 403, data: { error: "not your thread" } };
    }
    const saved = await db.query(
      `INSERT INTO thread_versions
           (thread_id, version, title, body)
         SELECT $1, max(version) + 1, $2, $3
         FROM thread_versions WHERE thread_id = $1
         RETURNING version, title, body, created_at`,
      [req.params.id, title, body],
    );
    return { status: 200, data: saved.rows[0] };
  });
  res.status(result.status).json(result.data);
});

// All versions of a thread, newest first
threads.get("/threads/:id/versions", async (req, res) => {
  if (!/^\d{1,9}$/.test(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const { rows } = await pool.query(
    `SELECT version, title, body, created_at
       FROM thread_versions WHERE thread_id = $1
       ORDER BY version DESC`,
    [req.params.id],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "thread not found" });
  }
  res.json(rows);
});
