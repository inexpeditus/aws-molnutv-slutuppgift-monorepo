import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router";
import { createThread, getPlace, getThreads } from "./api.js";

export default function Place({ user, onNewUser }) {
  const { slug } = useParams();
  const location = useLocation();
  const [name, setName] = useState(location.state?.name ?? slug);
  const [threads, setThreads] = useState([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    getPlace(slug)
      .then((place) => setName(place.name))
      .catch((err) => {
        // 404 means nobody has written here yet
        if (err.status !== 404) setError(err.message);
      });
    getThreads(slug)
      .then(setThreads)
      .catch((err) => setError(err.message));
  }, [slug]);

  async function submit(e) {
    e.preventDefault();
    setError("");
    try {
      const thread = { title, body, place: name };
      const data = await createThread(slug, thread, user?.code);
      if (data.code) {
        onNewUser({ id: data.author, code: data.code, isNew: true });
      }
      setTitle("");
      setBody("");
      setThreads(await getThreads(slug));
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <>
      <h2>{name}</h2>
      {error && <p className="error">{error}</p>}
      <form onSubmit={submit}>
        <input
          placeholder="Titel"
          maxLength={120}
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <textarea
          placeholder="Text"
          maxLength={5000}
          required
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
        <button>Skapa tråd</button>
      </form>
      {threads.length === 0 && <p>Inga trådar än.</p>}
      <ul>
        {threads.map((t) => (
          <li key={t.id}>
            <Link to={`/threads/${t.id}`}>{t.title}</Link>{" "}
            <small>{t.author}</small>
          </li>
        ))}
      </ul>
    </>
  );
}
