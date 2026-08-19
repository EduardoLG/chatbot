import { useEffect, useState } from "react";

function App() {
  const [status, setStatus] = useState("Comprobando backend...");

  useEffect(() => {
    fetch("http://localhost:3000/api/health")
      .then((response) => response.json())
      .then((data) => {
        setStatus(data.status === "ok"
          ? "Backend conectado correctamente."
          : "Backend respondió, pero algo no está bien.");
      })
      .catch(() => {
        setStatus("No se pudo conectar con el backend.");
      });
  }, []);

  return (
    <main>
      <h1>Chatbot Dolibarr</h1>
      <p>{status}</p>
    </main>
  );
}

export default App;