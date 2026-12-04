import { Router } from "express";
import { pool, transaction } from "./db.js";
import { findUser, getOrCreateUser } from "./users.js";

export const comments = Router();

const validId = (id) => /^\d{1,9}$/.test(id);

// List comments, oldest first
comments.get("/threads/:id/comments", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const { rows } = await pool.query(
    `SELECT c.id, c.body, c.created_at, u.public_id AS author
       FROM comments c
       JOIN users u ON u.id = c.user_id
       WHERE c.thread_id = $1
       ORDER BY c.id LIMIT 200`,
    [req.params.id],
  );
  res.json(rows);
});

// Create a comment
comments.post("/threads/:id/comments", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const input = req.body?.body;
  const body = typeof input === "string" ? input.trim() : "";
  if (!body || body.length > 2000) {
    return res.status(400).json({ error: "invalid body" });
  }
  const thread = await pool.query("SELECT id FROM threads WHERE id = $1", [
    req.params.id,
  ]);
  if (thread.rows.length === 0) {
    return res.status(404).json({ error: "thread not found" });
  }
  const result = await transaction(async (db) => {
    const user = await getOrCreateUser(req, db);
    if (!user) return null;
    const { rows } = await db.query(
      `INSERT INTO comments (thread_id, user_id, body)
         VALUES ($1, $2, $3) RETURNING id, body, created_at`,
      [req.params.id, user.id, body],
    );
    return { ...rows[0], author: user.public_id, code: user.code };
  });
  if (!result) {
    return res.status(401).json({ error: "wrong code" });
  }
  res.set("Cache-Control", "no-store");
  res.status(201).json(result);
});

// Delete your own comment
comments.delete("/comments/:id", async (req, res) => {
  if (!validId(req.params.id)) {
    return res.status(400).json({ error: "invalid id" });
  }
  const user = await findUser(req, pool);
  if (!user) {
    return res.status(401).json({ error: "missing or wrong code" });
  }
  const { rows } = await pool.query(
    "SELECT user_id FROM comments WHERE id = $1",
    [req.params.id],
  );
  if (rows.length === 0) {
    return res.status(404).json({ error: "comment not found" });
  }
  if (rows[0].user_id !== user.id) {
    return res.status(403).json({ error: "not your comment" });
  }
  await pool.query("DELETE FROM comments WHERE id = $1", [req.params.id]);
  res.status(204).end();
});

  comments.get("/me", async (req, res) => {
    res.set("Cache-Control", "no-store");
    const user = await findUser(req, pool);
    if (!user) {
      return res.status(401).json({ error: "wrong code" });
    }
    res.json({ publicId: user.public_id });
  });
  
// A user's threads and comments
comments.get("/users/:publicId", async (req, res) => {
  const user = await pool.query(
    "SELECT id, created_at FROM users WHERE public_id = $1",
    [req.params.publicId],
  );
  if (user.rows.length === 0) {
    return res.status(404).json({ error: "user not found" });
  }
  const { id, created_at } = user.rows[0];
  const threads = await pool.query(
    `SELECT t.id, v.title, p.slug AS place, t.created_at
       FROM threads t
       JOIN places p ON p.id = t.place_id
       JOIN LATERAL (
         SELECT title FROM thread_versions
         WHERE thread_id = t.id
         ORDER BY version DESC LIMIT 1
       ) v ON true
       WHERE t.user_id = $1 ORDER BY t.id DESC LIMIT 50`,
    [id],
  );
  const own = await pool.query(
    `SELECT id, thread_id, body, created_at
       FROM comments WHERE user_id = $1
       ORDER BY id DESC LIMIT 50`,
    [id],
  );
  res.json({
    publicId: req.params.publicId,
    created_at,
    threads: threads.rows,
    comments: own.rows,
  });
});
