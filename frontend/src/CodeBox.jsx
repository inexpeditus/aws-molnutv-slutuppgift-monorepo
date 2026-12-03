  import { useState } from "react";
  import { Link } from "react-router";

  export default function CodeBox({ user, login, logout }) {
    const [input, setInput] = useState("");
    const [error, setError] = useState("");

    async function submit(e) {
      e.preventDefault();
      setError("");
      try {
        await login(input.trim());
        setInput("");
      } catch (err) {
        setError(err.status === 401 ? "Fel kod" : err.message);
      }
    }

    if (user) {
      return (
        <div className="code">
          Du skriver som{" "}
          <Link to={`/users/${user.id}`}>{user.id}</Link>
          {user.isNew && (
            <p className="notice">
              Spara din nya kod: <code>{user.code}</code>
            </p>
          )}
          <button onClick={logout}>Glöm koden</button>
        </div>
      );
    }

    return (
      <form className="code" onSubmit={submit}>
        <input
          placeholder="Klistra in din kod"
          autoComplete="off"
          required
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button>Använd kod</button>
        {error && <p className="error">{error}</p>}
      </form>
    );
  }
