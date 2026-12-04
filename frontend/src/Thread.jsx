import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import {
  createComment,
  deleteComment,
  editThread,
  getComments,
  getThread,
  getVersions,
} from "./api.js";

const time = (value) => new Date(value).toLocaleString("sv-SE");

export default function Thread({ user, onNewUser }) {
  const { id } = useParams();
  const [thread, setThread] = useState(null);
  const [comments, setComments] = useState([]);
  const [versions, setVersions] = useState(null);
  const [draft, setDraft] = useState(null);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getThread(id)
      .then(setThread)
      .catch((err) => setError(err.message));
    getComments(id)
      .then(setComments)
      .catch((err) => setError(err.message));
  }, [id]);

  // Runs an action and shows the error if it fails
  async function run(action) {
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    }
  }

  function saveEdit(e) {
    e.preventDefault();
    run(async () => {
      await editThread(id, draft, user?.code);
      setThread(await getThread(id));
      setDraft(null);
      setVersions(null);
    });
  }
  function toggleHistory() {
    if (versions) return setVersions(null);
    run(async () => setVersions(await getVersions(id)));
  }

  function addComment(e) {
    e.preventDefault();
    run(async () => {
      const data = await createComment(id, text, user?.code);
      if (data.code) {
        onNewUser({ id: data.author, code: data.code, isNew: true });
      }
      setText("");
      setComments(await getComments(id));
    });
  }

  function removeComment(commentId) {
    if (!window.confirm("Ta bort kommentaren?")) return;
    run(async () => {
      await deleteComment(commentId, user?.code);
      setComments(await getComments(id));
    });
  }

  if (!thread) return <p>{error || "Laddar..."}</p>;

  return (
    <>
      <Link to={`/${thread.place}`}>Till {thread.place}</Link>

      {draft ? (
        <form onSubmit={saveEdit}>
          <input
            maxLength={120}
            required
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
          />
          <textarea
            maxLength={5000}
            required
            value={draft.body}
            onChange={(e) => setDraft({ ...draft, body: e.target.value })}
          />
          <button>Spara</button>
          <button type="button" onClick={() => setDraft(null)}>
            Avbryt
          </button>
        </form>
      ) : (
        <article>
          <h2>{thread.title}</h2>
          <small>
            <Link to={`/users/${thread.author}`}>{thread.author}</Link>{" "}
            {time(thread.created_at)}
          </small>
          <p className="body">{thread.body}</p>
          <button
            hidden={user?.id !== thread.author}
            onClick={() => setDraft({ title: thread.title, body: thread.body })}
          >
            Ändra
          </button>
        </article>
      )}
      {thread.version > 1 && (
        <button onClick={toggleHistory}>
          {versions ? "Dölj historik" : "Visa historik"}
        </button>
      )}
      {versions && (
        <ol className="history">
          {versions.map((v) => (
            <li key={v.version} value={v.version}>
              <strong>{v.title}</strong> <small>{time(v.created_at)}</small>
              <p className="body">{v.body}</p>
            </li>
          ))}
        </ol>
      )}

      {error && <p className="error">{error}</p>}

      <h3>Kommentarer</h3>
      <ul>
        {comments.map((c) => (
          <li key={c.id}>
            <small>
              <Link to={`/users/${c.author}`}>{c.author}</Link>{" "}
              {time(c.created_at)}
            </small>
            <p className="body">{c.body}</p>
            {user?.id === c.author && (
              <button onClick={() => removeComment(c.id)}>Ta bort</button>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={addComment}>
        <textarea
          placeholder="Kommentar"
          maxLength={2000}
          required
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <button>Kommentera</button>
      </form>
    </>
  );
}
