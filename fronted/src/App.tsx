import { useState } from "react";
import { getTicketById, type Ticket } from "./api/tickets";
import { ChatMessage } from "./components/ChatMessage";
import { ChatOption } from "./components/ChatOption";

type Step =
  | "menu"
  | "waiting-ticket-id"
  | "showing-ticket";

function App() {
  const [step, setStep] = useState<Step>("menu");
  const [ticketId, setTicketId] = useState("");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [error, setError] = useState("");

  async function handleTicketSearch() {
    setError("");
    setTicket(null);

    try {
      const result = await getTicketById(ticketId);

      setTicket(result);
      setStep("showing-ticket");
    } catch {
      setError("No se encontró el ticket indicado.");
    }
  }

  function resetChat() {
    setStep("menu");
    setTicketId("");
    setTicket(null);
    setError("");
  }

  return (
    <main>
      <h1>Chatbot empresarial</h1>

      <ChatMessage sender="bot">
        Hola. ¿Qué necesitás hacer?
      </ChatMessage>

      {step === "menu" && (
        <>
          <ChatOption
            onClick={() => {
              alert("Todavía no implementado");
            }}
          >
            Registrar ticket
          </ChatOption>

          <ChatOption
            onClick={() => {
              alert("Todavía no implementado");
            }}
          >
            Registrar cliente
          </ChatOption>

          <ChatOption
            onClick={() => {
              setStep("waiting-ticket-id");
            }}
          >
            Consultar ticket
          </ChatOption>
        </>
      )}

      {step === "waiting-ticket-id" && (
        <section>
          <ChatMessage sender="bot">
            Indicá el número de ticket.
          </ChatMessage>

          <input
            type="text"
            value={ticketId}
            onChange={(event) =>
              setTicketId(event.target.value)
            }
            placeholder="Ejemplo: 5"
          />

          <button
            onClick={handleTicketSearch}
            disabled={!ticketId.trim()}
          >
            Consultar
          </button>

          {error && <p>{error}</p>}
        </section>
      )}

      {step === "showing-ticket" && ticket && (
        <section>
          <ChatMessage sender="bot">
            <div>
              <p>
                Tu ticket #{ticket.id} está actualmente
                en estado: <strong>{ticket.statusLabel}</strong>.
              </p>

              <p>{ticket.statusMessage}</p>
            </div>
          </ChatMessage>

          <button onClick={resetChat}>
            Volver al menú
          </button>
        </section>
      )}
    </main>
  );
}

export default App;