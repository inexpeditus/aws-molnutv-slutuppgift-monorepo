
  import { useEffect, useState } from "react";
  import { Link, useParams } from "react-router";
  import { getUser } from "./api.js";

  export default function User() {
    const { publicId } = useParams();
    const [user, setUser] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
      getUser(publicId)
        .then(setUser)
        .catch((err) => setError(err.message));
    }, [publicId]);

    if (!user) return <p>{error || "Laddar..."}</p>;

    return (
      <>
        <h2>{user.publicId}</h2>
        <h3>Trådar</h3>
        <ul>
          {user.threads.map((t) => (
            <li key={t.id}>
              <Link to={`/threads/${t.id}`}>{t.title}</Link>{" "}
              <small>{t.place}</small>
            </li>
          ))}
        </ul>
        <h3>Kommentarer</h3>
        <ul>
          {user.comments.map((c) => (
            <li key={c.id}>
              <Link to={`/threads/${c.thread_id}`}>{c.body}</Link>
            </li>
          ))}
        </ul>
      </>
    );
  }
