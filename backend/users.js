import { createHash, randomBytes } from "node:crypto";

function hash(code) {
  return createHash("sha256").update(code).digest("hex");
}

// Returns the user, or null if the code is wrong.
// Creates a new user if no code was sent.
export async function getOrCreateUser(req, db) {
  const header = req.get("authorization");
  if (header) {
    const code = header.replace(/^Bearer /, "");
    const { rows } = await db.query(
      "SELECT id, public_id FROM users WHERE code_hash = $1",
      [hash(code)],
    );
    return rows[0] ?? null;
  }
  const code = randomBytes(24).toString("base64url");
  const publicId = randomBytes(5).toString("hex");
  const { rows } = await db.query(
    `INSERT INTO users (public_id, code_hash)
       VALUES ($1, $2) RETURNING id, public_id`,
    [publicId, hash(code)],
  );
  return { ...rows[0], code };
}
