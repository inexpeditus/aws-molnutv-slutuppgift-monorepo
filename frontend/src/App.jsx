import { useEffect, useState } from "react";
import { BrowserRouter, Link, Route, Routes } from "react-router";
import { getMe } from "./api.js";
import CodeBox from "./CodeBox.jsx";
import Home from "./Home.jsx";
import Place from "./Place.jsx";
import Thread from "./Thread.jsx";
import User from "./User.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");

  function save(newUser) {
    sessionStorage.setItem("code", newUser.code);
    setUser(newUser);
  }

  async function login(code) {
    const me = await getMe(code);
    save({ id: me.publicId, code });
  }

  function logout() {
    if (!window.confirm("Har du sparat koden?")) return;
    sessionStorage.removeItem("code");
    setUser(null);
  }

  // Check the saved code before anything can be posted
  useEffect(() => {
    async function restore() {
      const code = sessionStorage.getItem("code");
      try {
        if (code) await login(code);
        setStatus("ready");
      } catch (err) {
        if (err.status === 401) {
          sessionStorage.removeItem("code");
          setStatus("ready");
        } else {
          setStatus("error");
        }
      }
    }
    restore();
  }, []);

  if (status === "loading") return <p>Laddar...</p>;
  if (status === "error") {
    return <p>Kunde inte nå servern. Ladda om sidan.</p>;
  }

  return (
    <BrowserRouter>
      <header>
        <h1>
          <Link to="/">Places</Link>
        </h1>
        <CodeBox user={user} login={login} logout={logout} />
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route
            path="/:slug"
            element={<Place user={user} onNewUser={save} />}
          />
          <Route
            path="/threads/:id"
            element={<Thread user={user} onNewUser={save} />}
          />
          <Route path="/users/:publicId" element={<User />} />
        </Routes>
      </main>
    </BrowserRouter>
  );
}
