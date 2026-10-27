import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AuthScreen } from "./components/AuthScreen";
import "./components/AuthScreen.css"; // Importa gli stili dell'animazione

function App() {
  const handleLoginSuccess = (email: string) => {
    console.log("Login/Registrazione completata per:", email);
    // Qui in seguito passeremo alla schermata della mappa o del passaporto
  };

  return (
    <main style={{ width: '100vw', height: '100vh', backgroundColor: '#f1f5f9', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <AuthScreen onLoginSuccess={handleLoginSuccess} />
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);