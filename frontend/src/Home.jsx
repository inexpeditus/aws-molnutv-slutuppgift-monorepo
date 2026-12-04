import { useEffect, useState } from "react";
import { Link } from "react-router";
import { searchPlaces, slugify } from "./api.js";

export default function Home() {
  const [q, setQ] = useState("");
  const [places, setPlaces] = useState([]);
  const [error, setError] = useState("");

  const name = q.trim();
  const slug = slugify(name);
  const exists = places.some((p) => p.slug === slug);

  useEffect(() => {
    let current = true;
    searchPlaces(q)
      .then((data) => current && setPlaces(data))
      .catch((err) => current && setError(err.message));
    return () => {
      current = false;
    };
  }, [q]);

  return (
    <>
      <input
        placeholder="Sök ort"
        maxLength={50}
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {error && <p className="error">{error}</p>}
      <ul>
        {places.map((p) => (
          <li key={p.slug}>
            <Link to={`/${p.slug}`}>{p.name}</Link>
          </li>
        ))}
      </ul>
      {slug.length >= 2 && !exists && (
        <p>
          Inga trådar i {name} än.{" "}
          <Link to={`/${slug}`} state={{ name }}>
            Skriv den första
          </Link>
        </p>
      )}
    </>
  );
}
