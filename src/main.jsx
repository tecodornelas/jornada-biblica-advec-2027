
import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  BookOpen,
  CalendarDays,
  ChartNoAxesCombined,
  Home,
  Menu,
  BookMarked,
  ArrowRight,
  Clock3
} from 'lucide-react';
import logo from '../LOGO - ADVEC.png';
import './style.css';
import { supabase } from './supabase';

function App() {
  const [leituras, setLeituras] = useState([]);
const [carregando, setCarregando] = useState(true);

useEffect(() => {
  async function carregarLeituras() {
    const { data, error } = await supabase
      .from('reading_plan')
      .select('ano, mes, dia, referencia')
      .eq('ano', 2027)
      .order('mes', { ascending: true })
      .order('dia', { ascending: true });

    if (error) {
      console.error('Erro ao carregar leituras:', error);
    } else {
      setLeituras(data || []);
    }

    setCarregando(false);
  }

  carregarLeituras();
}, []);
  return (
    <main className="layout">
      <aside className="sidebar">
        <div className="brand">
          <img src={logo} alt="Logo ADVEC" />
          <div>
            <strong>JORNADA BÍBLICA</strong>
            <span>ADVEC • 2027</span>
          </div>
        </div>

        <div className="menu-label">MENU PRINCIPAL</div>

        <nav className="navigation">
          <a className="nav-item active" href="#">
            <Home size={19} /> Início
          </a>
          <a className="nav-item" href="#">
            <BookOpen size={19} /> Plano de leitura
          </a>
          <a className="nav-item" href="#">
            <CalendarDays size={19} /> Calendário
          </a>
          <a className="nav-item" href="#">
            <ChartNoAxesCombined size={19} /> Meu progresso
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="year-mark">2027</div>
          <p>Um ano caminhando juntos na Palavra de Deus.</p>
        </div>
      </aside>

      <section className="main-area">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Menu">
            <Menu size={22} />
          </button>
          <span className="breadcrumb">Jornada Bíblica / Início</span>
          <div className="topbar-year">
            2027 — O ANO DA UNIDADE
          </div>
        </header>

        <div className="content">
          <section className="welcome-card">
            <div className="welcome-text">
              <span className="eyebrow">
                UMA JORNADA DE FÉ E UNIDADE
              </span>
              <h1>Mais perto de Deus,<br />juntos na Palavra.</h1>
              <p>
                Um ano de dedicação às Escrituras, fortalecendo
                nossa fé e caminhando como uma só igreja.
              </p>
              <a className="gold-button" href="#leituras">
                Conheça a jornada <ArrowRight size={17} />
              </a>
            </div>

            <div className="welcome-decoration">
              <BookOpen size={104} strokeWidth={1} />
              <span>2027</span>
            </div>
          </section>

          <div className="section-heading" id="leituras">
            <div>
              <span className="eyebrow">NOSSA CAMINHADA</span>
              <h2>Jornada Bíblica 2027</h2>
              <p>
                Prepare-se para viver um ano na presença de Deus.
              </p>
            </div>
          </div>

          <section className="feature-grid">
            <article className="feature-card">
              <div className="feature-icon">
                <BookMarked size={23} />
              </div>
              <span className="card-label">LEITURA DIÁRIA</span>
              <h3>Plano de leitura</h3>
              <p>
                Acompanhe as referências bíblicas de cada dia da jornada.
              </p>
              <span className="card-link">
                Em breve <ArrowRight size={16} />
              </span>
            </article>

            <article className="feature-card">
              <div className="feature-icon">
                <CalendarDays size={23} />
              </div>
              <span className="card-label">ORGANIZAÇÃO</span>
              <h3>Calendário</h3>
              <p>
                Visualize as leituras organizadas ao longo de 2027.
              </p>
              <span className="card-link">
                Em breve <ArrowRight size={16} />
              </span>
            </article>

            <article className="feature-card">
              <div className="feature-icon">
                <ChartNoAxesCombined size={23} />
              </div>
              <span className="card-label">ACOMPANHAMENTO</span>
              <h3>Meu progresso</h3>
              <p>
                Acompanhe sua caminhada e suas leituras concluídas.
              </p>
              <span className="card-link">
                Em breve <ArrowRight size={16} />
              </span>
            </article>
          </section>

          <section className="quote-card">
            <div className="quote-icon">
              <Clock3 size={21} />
            </div>
            <div>
              <span className="eyebrow">NOSSO PROPÓSITO</span>
              <h3>Uma igreja, uma fé, uma só Palavra.</h3>
              <p>2027 — O ANO DA UNIDADE</p>
            </div>
          </section>

          <footer>
            Assembleia de Deus Vitória em Cristo • ADVEC Taguatinga
          </footer>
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
