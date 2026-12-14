
import React from 'react';
import ReactDOM from 'react-dom/client';
import './style.css';

function App() {
  return (
    <main className="app">
      <section className="welcome">
        <p className="year">2027</p>
        <h1>Jornada Bíblica ADVEC</h1>
        <h2>O ANO DA UNIDADE</h2>
        <p>
          Um ano caminhando juntos na Palavra de Deus.
        </p>
        <div className="loading">
          Nossa jornada está sendo preparada.
        </div>
      </section>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
