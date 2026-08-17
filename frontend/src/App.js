import { BrowserRouter, Routes, Route, useNavigate } from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import Lobby from "./pages/Lobby"; // your existing component

function LandingRoute() {
  const navigate = useNavigate();
  return (
    <LandingPage
      onAuthSuccess={(data) => {
        localStorage.setItem("token", data.token);
        navigate("/lobby");
      }}
    />
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingRoute />} />
        <Route path="/lobby" element={<Lobby />} />
        {/* your other existing routes */}
      </Routes>
    </BrowserRouter>
  );
}

export default App;