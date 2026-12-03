
  import { useEffect, useState } from "react";
  import { searchPlaces } from "./api.js";

  export default function App() {
    const [places, setPlaces] = useState([]);
    const [error, setError] = useState("");

    useEffect(() => {
      searchPlaces("")
        .then(setPlaces)
        .catch((err) => setError(err.message));
    }, []);

    return (
      <main>
        <h1>Lokalt</h1>
        {error && <p>{error}</p>}
        <ul>
          {places.map((p) => (
            <li key={p.slug}>{p.name}</li>
          ))}
        </ul>
      </main>
    );
  }
