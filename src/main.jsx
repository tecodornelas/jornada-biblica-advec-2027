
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
  Clock3,
  CheckCircle2,
  Printer
} from 'lucide-react';
import logo from '../LOGO - ADVEC.png';
import './style.css';
import { supabase } from './supabase';

function App() {
  const [leituras, setLeituras] = useState([]);
  const [leiturasConcluidas, setLeiturasConcluidas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [mesSelecionado, setMesSelecionado] = useState(1);
  const [sessao, setSessao] = useState(null);
  const [perfilUsuario, setPerfilUsuario] = useState(null);
  const [totalInscritosPublico, setTotalInscritosPublico] = useState(0);
  const [mostrarPainelAdmin, setMostrarPainelAdmin] = useState(false);
  const [participantes, setParticipantes] = useState([]);
  const [buscaParticipante, setBuscaParticipante] = useState('');
  const [progressoGeral, setProgressoGeral] = useState([]);
  const [carregandoAdmin, setCarregandoAdmin] = useState(false);
  const [participanteSelecionado, setParticipanteSelecionado] = useState(null);
  const [mostrarAcesso, setMostrarAcesso] = useState(false);
  const [modoAcesso, setModoAcesso] = useState('login');
  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [senha, setSenha] = useState('');
  const [mensagemAcesso, setMensagemAcesso] = useState('');
  const [carregandoAcesso, setCarregandoAcesso] = useState(false);
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarNovaSenha, setConfirmarNovaSenha] = useState('');
  const [modoRecuperacao, setModoRecuperacao] = useState(false);
  const [ranking, setRanking] = useState([]);
  const [carregandoRanking, setCarregandoRanking] = useState(true);
  const [secaoAtiva, setSecaoAtiva] = useState('inicio');

  async function buscarRanking() {
    setCarregandoRanking(true);

    const { data, error } = await supabase.rpc('get_public_ranking');

    if (error) {
      console.error('Erro ao buscar ranking:', error);
      setRanking([]);
    } else {
      setRanking(data || []);
    }

    setCarregandoRanking(false);
  }

  useEffect(() => {
    buscarRanking();
  }, []);

  async function handleCadastro() {
    setMensagemAcesso('');

    if (totalInscritosPublico >= 500) {
      setModoAcesso('login');
      setMensagemAcesso(
        'As inscrições foram encerradas. Todas as 500 vagas foram preenchidas.'
      );
      return;
    }

    if (!nome.trim() || !whatsapp.trim() || !email.trim() || !senha) {
      setMensagemAcesso('Preencha todos os campos.');
      return;
    }

    setCarregandoAcesso(true);

    const { error } = await supabase.auth.signUp({
      email: email.trim(),
      password: senha,
      options: {
        data: {
          nome: nome.trim(),
          whatsapp: whatsapp.trim()
        }
      }
    });

    if (error) {
      const { data: totalAtualizado } =
        await supabase.rpc('get_participant_count');

      if (totalAtualizado >= 500) {
        setTotalInscritosPublico(totalAtualizado);
        setModoAcesso('login');
        setMensagemAcesso(
          'As inscrições foram encerradas. Todas as 500 vagas foram preenchidas.'
        );
      } else {
        setMensagemAcesso(
          'Não foi possível realizar o cadastro. Confira os dados e tente novamente.'
        );
      }
    } else {
      setMensagemAcesso(
        'Cadastro realizado! Confira seu e-mail para confirmar sua conta.'
      );

      const { data: totalAtualizado, error: erroContador } =
        await supabase.rpc('get_participant_count');

      if (!erroContador) {
        setTotalInscritosPublico(totalAtualizado ?? 0);
      }
    }

    setCarregandoAcesso(false);
  }

  async function handleLogin() {
    setMensagemAcesso('');
    setCarregandoAcesso(true);

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha
    });

    if (error) {
      setMensagemAcesso('E-mail ou senha incorretos. Confira seus dados.');
    } else {
      setMostrarAcesso(false);
      setSenha('');
      setMensagemAcesso('');
      setModoRecuperacao(false);
    }

    setCarregandoAcesso(false);
  }

  async function handleRecuperarSenha() {
    setMensagemAcesso('');

    if (!email.trim()) {
      setMensagemAcesso(
        'Informe seu e-mail para receber o link de recuperação.'
      );
      return;
    }

    setCarregandoAcesso(true);

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      {
        redirectTo: window.location.origin
      }
    );

    if (error) {
      setMensagemAcesso(
        'Não foi possível enviar o e-mail de recuperação. Tente novamente.'
      );
    } else {
      setMensagemAcesso(
        'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.'
      );
    }

    setCarregandoAcesso(false);
  }

  async function handleAtualizarSenha() {
    setMensagemAcesso('');

    if (novaSenha.length < 6) {
      setMensagemAcesso(
        'A nova senha deve ter pelo menos 6 caracteres.'
      );
      return;
    }

    if (novaSenha !== confirmarNovaSenha) {
      setMensagemAcesso('As senhas não coincidem.');
      return;
    }

    setCarregandoAcesso(true);

    const { error } = await supabase.auth.updateUser({
      password: novaSenha
    });

    if (error) {
      setMensagemAcesso(
        'Não foi possível atualizar a senha. Solicite um novo link.'
      );
    } else {
      await supabase.auth.signOut();

      setSessao(null);
      setModoRecuperacao(false);
      setModoAcesso('login');
      setSenha('');
      setNovaSenha('');
      setConfirmarNovaSenha('');
      setMensagemAcesso(
        'Senha alterada com sucesso! Agora você já pode entrar com sua nova senha.'
      );
    }

    setCarregandoAcesso(false);
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessao(session);
    });

    const { data: { subscription } } =
      supabase.auth.onAuthStateChange((event, session) => {
        setSessao(session);

        if (event === 'PASSWORD_RECOVERY') {
          setModoRecuperacao(true);
          setMostrarAcesso(true);
          setModoAcesso('login');
          setMensagemAcesso('');
        }
      });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function buscarTotalInscritos() {
      const { data, error } =
        await supabase.rpc('get_participant_count');

      if (error) {
        console.error('Erro ao buscar total de participantes:', error);
        return;
      }

      setTotalInscritosPublico(data ?? 0);
    }

    buscarTotalInscritos();
  }, []);

  useEffect(() => {
    async function buscarPerfil() {
      if (!sessao) {
        setPerfilUsuario(null);
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('perfil')
        .eq('id', sessao.user.id)
        .single();

      if (error) {
        console.error('Erro ao buscar perfil:', error);
        setPerfilUsuario(null);
        return;
      }

      setPerfilUsuario(data?.perfil ?? null);
    }

    buscarPerfil();
  }, [sessao]);

  useEffect(() => {
    async function buscarDadosAdmin() {
      if (
        !mostrarPainelAdmin ||
        !['pastor', 'vice_dirigente', 'secretario'].includes(perfilUsuario)
      ) {
        return;
      }

      setCarregandoAdmin(true);

      const { data: listaParticipantes, error: erroParticipantes } =
        await supabase
          .from('profiles')
          .select('id, nome, email, perfil')
          .eq('perfil', 'participante')
          .order('nome');

      if (erroParticipantes) {
        console.error('Erro ao buscar participantes:', erroParticipantes);
        setCarregandoAdmin(false);
        return;
      }

      const todosRegistrosProgresso = [];
      let inicio = 0;
      const limite = 1000;

      while (true) {
        const { data: loteProgresso, error: erroProgresso } =
          await supabase
            .from('reading_progress')
            .select('user_id, plan_id, completed_at')
            .range(inicio, inicio + limite - 1);

        if (erroProgresso) {
          console.error('Erro ao buscar progresso:', erroProgresso);
          setCarregandoAdmin(false);
          return;
        }

        todosRegistrosProgresso.push(...(loteProgresso || []));

        if (!loteProgresso || loteProgresso.length < limite) {
          break;
        }

        inicio += limite;
      }

      setParticipantes(listaParticipantes || []);
      setProgressoGeral(todosRegistrosProgresso);
      setCarregandoAdmin(false);
    }

    buscarDadosAdmin();
  }, [mostrarPainelAdmin, perfilUsuario]);

  const meses = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro'
  ];

  const participantesFiltrados = participantes.filter((participante) =>
    participante.nome
      ?.toLowerCase()
      .includes(buscaParticipante.toLowerCase().trim())
  );

  const totalLeituras = leituras.length;
  const totalParticipantes = participantes.length;
  const totalLeiturasConcluidas = progressoGeral.length;

  const percentualProgresso = totalLeituras > 0
    ? Math.round((leiturasConcluidas.length / totalLeituras) * 100)
    : 0;

  const totalLeiturasPossiveis =
    totalParticipantes * totalLeituras;

  const percentualGeral =
    totalLeiturasPossiveis > 0
      ? Math.round(
          (totalLeiturasConcluidas / totalLeiturasPossiveis) * 100
        )
      : 0;

  const dadosMensais = meses.map((mes, index) => {
    const numeroMes = index + 1;

    const leiturasMes = leituras.filter(
      (leitura) => Number(leitura.mes) === numeroMes
    );

    const idsLeituras = leiturasMes.map((leitura) => leitura.id);

    const concluidas = progressoGeral.filter(
      (item) => idsLeituras.includes(item.plan_id)
    ).length;

    const possiveis = totalParticipantes * leiturasMes.length;

    const percentual = possiveis > 0
      ? Math.round((concluidas / possiveis) * 100)
      : 0;

    return {
      mes,
      concluidas,
      possiveis,
      percentual
    };
  });

  const leiturasDoMes = leituras.filter(
    (leitura) => Number(leitura.mes) === mesSelecionado
  );

  useEffect(() => {
    async function carregarLeituras() {
      const { data, error } = await supabase
        .from('reading_plan')
        .select('id, ano, mes, dia, referencia')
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

  useEffect(() => {
    async function carregarProgresso() {
      if (!sessao) {
        setLeiturasConcluidas([]);
        return;
      }

      const { data, error } = await supabase
        .from('reading_progress')
        .select('plan_id')
        .eq('user_id', sessao.user.id);

      if (error) {
        console.error('Erro ao carregar progresso:', error);
      } else {
        setLeiturasConcluidas(
          data.map((item) => item.plan_id)
        );
      }
    }

    carregarProgresso();
  }, [sessao]);

  async function handleMarcarLeitura(leitura) {
    if (!sessao) {
      setMostrarAcesso(true);
      setMensagemAcesso('Entre na sua conta para marcar suas leituras.');
      return;
    }

    const jaConcluida = leiturasConcluidas.includes(leitura.id);

    if (jaConcluida) {
      const { error } = await supabase
        .from('reading_progress')
        .delete()
        .eq('user_id', sessao.user.id)
        .eq('plan_id', leitura.id);

      if (error) {
        console.error('Erro ao desmarcar leitura:', error);
        return;
      }

      setLeiturasConcluidas((atual) =>
        atual.filter((id) => id !== leitura.id)
      );

      await buscarRanking();
    } else {
      const { error } = await supabase
        .from('reading_progress')
        .insert({
          user_id: sessao.user.id,
          plan_id: leitura.id,
          completed_at: new Date().toISOString()
        });

      if (error) {
        console.error('Erro ao marcar leitura:', error);
        return;
      }

      setLeiturasConcluidas((atual) => [...atual, leitura.id]);

      await buscarRanking();
    }
  }

  function navegarPara(secao) {
    setSecaoAtiva(secao);

    if (secao === 'inicio') {
      setMostrarPainelAdmin(false);
    }

    if (secao === 'meu-progresso' && !sessao) {
      setMostrarAcesso(true);
      setModoAcesso('login');
      setModoRecuperacao(false);
      setMensagemAcesso(
        'Entre na sua conta para consultar seu progresso individual.'
      );
    }
  }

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
          <a
            className={`nav-item ${secaoAtiva === 'inicio' ? 'active' : ''}`}
            href="#inicio"
            onClick={() => navegarPara('inicio')}
          >
            <Home size={19} /> Início
          </a>

          <a
            className={`nav-item ${secaoAtiva === 'leituras' ? 'active' : ''}`}
            href="#leituras"
            onClick={() => navegarPara('leituras')}
          >
            <BookOpen size={19} /> Plano de leitura
          </a>

          <a
            className={`nav-item ${secaoAtiva === 'calendario' ? 'active' : ''}`}
            href="#calendario"
            onClick={() => navegarPara('calendario')}
          >
            <CalendarDays size={19} /> Calendário
          </a>

          <a
            className={`nav-item ${secaoAtiva === 'meu-progresso' ? 'active' : ''}`}
            href="#meu-progresso"
            onClick={() => navegarPara('meu-progresso')}
          >
            <ChartNoAxesCombined size={19} /> Meu progresso
          </a>
        </nav>

        <div className="sidebar-bottom">
          <div className="year-mark">2027</div>
          <p>ADVEC | Taguatinga</p>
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

          {sessao ? (
            <div className="user-info">
              {['pastor', 'vice_dirigente', 'secretario'].includes(perfilUsuario) && (
                <button
                  className="gold-button"
                  onClick={() => setMostrarPainelAdmin(true)}
                >
                  Painel Administrativo
                </button>
              )}

              {sessao.user.email}

              <button onClick={() => supabase.auth.signOut()}>
                Sair
              </button>
            </div>
          ) : (
            <button
              className="gold-button"
              onClick={() => {
                setModoAcesso('login');
                setModoRecuperacao(false);
                setMensagemAcesso('');
                setMostrarAcesso(true);
              }}
            >
              {totalInscritosPublico >= 500 ? 'Entrar' : 'Entrar / Cadastrar'}
            </button>
          )}
        </header>

        {mostrarAcesso && (
          <div className="access-overlay">
            <div className="access-modal">
              <button
                className="close-access"
                onClick={() => {
                  setMostrarAcesso(false);
                  setModoRecuperacao(false);
                  setMensagemAcesso('');
                }}
              >
                ×
              </button>

              {modoRecuperacao && sessao ? (
                <>
                  <h2>Redefinir senha</h2>
                  <p>Digite e confirme sua nova senha.</p>

                  <input
                    type="password"
                    placeholder="Nova senha"
                    value={novaSenha}
                    onChange={(e) => setNovaSenha(e.target.value)}
                  />

                  <input
                    type="password"
                    placeholder="Confirmar nova senha"
                    value={confirmarNovaSenha}
                    onChange={(e) => setConfirmarNovaSenha(e.target.value)}
                  />

                  <button
                    className="gold-button"
                    onClick={handleAtualizarSenha}
                    disabled={carregandoAcesso}
                  >
                    {carregandoAcesso ? 'Aguarde...' : 'Salvar nova senha'}
                  </button>
                </>
              ) : modoRecuperacao ? (
                <>
                  <h2>Recuperar senha</h2>
                  <p>Informe seu e-mail para receber o link de recuperação.</p>

                  <input
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <button
                    className="gold-button"
                    onClick={handleRecuperarSenha}
                    disabled={carregandoAcesso}
                  >
                    {carregandoAcesso ? 'Aguarde...' : 'Enviar link de recuperação'}
                  </button>

                  <button
                    className="access-switch"
                    onClick={() => {
                      setModoRecuperacao(false);
                      setModoAcesso('login');
                      setMensagemAcesso('');
                    }}
                  >
                    Voltar ao login
                  </button>
                </>
              ) : (
                <>
                  <h2>
                    {modoAcesso === 'login'
                      ? 'Bem-vindo de volta!'
                      : 'Faça seu cadastro'}
                  </h2>

                  <p>Jornada Bíblica ADVEC 2027</p>

                  {modoAcesso === 'cadastro' && (
                    <>
                      <input
                        type="text"
                        placeholder="Nome completo"
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                      />

                      <input
                        type="tel"
                        placeholder="WhatsApp"
                        value={whatsapp}
                        onChange={(e) => setWhatsapp(e.target.value)}
                      />
                    </>
                  )}

                  <input
                    type="email"
                    placeholder="E-mail"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />

                  <input
                    type="password"
                    placeholder="Senha"
                    value={senha}
                    onChange={(e) => setSenha(e.target.value)}
                  />

                  <button
                    className="gold-button"
                    onClick={modoAcesso === 'login' ? handleLogin : handleCadastro}
                    disabled={carregandoAcesso}
                  >
                    {carregandoAcesso
                      ? 'Aguarde...'
                      : modoAcesso === 'login'
                        ? 'Entrar'
                        : 'Criar cadastro'}
                  </button>

                  {modoAcesso === 'login' && (
                    <button
                      className="access-switch"
                      onClick={() => {
                        setModoRecuperacao(true);
                        setMensagemAcesso('');
                      }}
                    >
                      Esqueceu sua senha?
                    </button>
                  )}

                  {totalInscritosPublico < 500 && (
                    <button
                      className="access-switch"
                      onClick={() => {
                        setModoAcesso(
                          modoAcesso === 'login' ? 'cadastro' : 'login'
                        );
                        setMensagemAcesso('');
                      }}
                    >
                      {modoAcesso === 'login'
                        ? 'Ainda não tem cadastro? Cadastre-se'
                        : 'Já tem cadastro? Entrar'}
                    </button>
                  )}
                </>
              )}

              {mensagemAcesso && <p>{mensagemAcesso}</p>}
            </div>
          </div>
        )}

        <div className="content">
          {mostrarPainelAdmin ? (
            <section className="admin-panel">
              <h1>Painel Administrativo</h1>
              <p>Acompanhamento da Jornada Bíblica ADVEC 2027.</p>

              {carregandoAdmin ? (
                <p>Carregando dados dos participantes...</p>
              ) : (
                <>
                  <div className="admin-stats">
                    <article className="feature-card">
                      <span className="card-label">PARTICIPANTES</span>
                      <h2>{totalParticipantes}</h2>
                    </article>

                    <article className="feature-card">
                      <span className="card-label">LEITURAS CONCLUÍDAS</span>
                      <h2>{totalLeiturasConcluidas}</h2>
                    </article>

                    <article className="feature-card">
                      <span className="card-label">PROGRESSO GERAL</span>
                      <h2>{percentualGeral}%</h2>
                    </article>
                  </div>

                  {participanteSelecionado && (
                    <section className="feature-card">
                      <h2>Histórico de {participanteSelecionado.nome}</h2>

                      <p>
                        Leituras concluídas e pendentes na Jornada Bíblica 2027.
                      </p>

                      <button
                        className="gold-button"
                        onClick={() => setParticipanteSelecionado(null)}
                      >
                        Fechar histórico
                      </button>

                      {leituras.map((leitura) => {
                        const concluida = progressoGeral.some(
                          (item) =>
                            item.user_id === participanteSelecionado.id &&
                            item.plan_id === leitura.id
                        );

                        return (
                          <div
                            key={leitura.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              marginBottom: '10px'
                            }}
                          >
                            {concluida ? (
                              <CheckCircle2 color="green" size={18} />
                            ) : (
                              <Clock3 color="gray" size={18} />
                            )}

                            <span>
                              Dia {leitura.dia}/{leitura.mes}: {leitura.referencia}
                              {' — '}
                              {concluida ? 'Concluída' : 'Pendente'}
                            </span>
                          </div>
                        );
                      })}
                    </section>
                  )}

                  <section
                    className="feature-card progresso-mensal-print"
                    style={{ marginBottom: '30px' }}
                  >
                    <h2>Progresso mensal da igreja</h2>
                    <p>Percentual de leituras concluídas em cada mês.</p>

                    {dadosMensais.map((item) => (
                      <div key={item.mes} style={{ marginBottom: '16px' }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            marginBottom: '6px'
                          }}
                        >
                          <strong>{item.mes}</strong>
                          <strong>{item.percentual}%</strong>
                        </div>

                        <div
                          style={{
                            width: '100%',
                            height: '12px',
                            background: '#e8edf2',
                            borderRadius: '20px',
                            overflow: 'hidden'
                          }}
                        >
                          <div
                            style={{
                              width: `${item.percentual}%`,
                              height: '100%',
                              background: '#d9b96f',
                              borderRadius: '20px',
                              transition: 'width 0.4s ease'
                            }}
                          />
                        </div>

                        <small>
                          {item.concluidas} de {item.possiveis} leituras concluídas
                        </small>
                      </div>
                    ))}
                  </section>

                  <div style={{ marginBottom: '20px', textAlign: 'right' }}>
                    <button
                      className="gold-button"
                      onClick={() => window.print()}
                    >
                      <Printer size={18} style={{ marginRight: '8px' }} />
                      Exportar relatório em PDF
                    </button>
                  </div>

                  <h2 className="participantes-print">Participantes da Jornada</h2>

                  <p className="participantes-total-print">
                    Total de participantes cadastrados: {totalParticipantes}
                  </p>

                  <input
                    className="busca-participante-print"
                    type="text"
                    placeholder="Buscar participante pelo nome..."
                    value={buscaParticipante}
                    onChange={(e) => setBuscaParticipante(e.target.value)}
                    style={{
                      width: '100%',
                      maxWidth: '450px',
                      padding: '14px',
                      margin: '15px 0 20px',
                      border: '1px solid #d8dee8',
                      borderRadius: '10px',
                      fontSize: '15px'
                    }}
                  />

                  <div className="admin-participants lista-participantes-print">
                    {participantesFiltrados.length === 0 ? (
                      <p>Nenhum participante encontrado com esse nome.</p>
                    ) : (
                      participantesFiltrados.map((participante) => {
                        const concluidas = progressoGeral.filter(
                          (item) => item.user_id === participante.id
                        ).length;

                        const percentual = totalLeituras > 0
                          ? Math.round((concluidas / totalLeituras) * 100)
                          : 0;

                        return (
                          <article className="feature-card" key={participante.id}>
                            <h3>{participante.nome}</h3>
                            <p>{participante.email}</p>
                            <strong>{concluidas} leituras concluídas</strong>
                            <p>{percentual}% de progresso</p>

                            <button
                              className="gold-button"
                              onClick={() => setParticipanteSelecionado(participante)}
                            >
                              Ver histórico
                            </button>
                          </article>
                        );
                      })
                    )}
                  </div>

                  <section
                    className="feature-card relatorio-geral-print"
                    style={{ marginTop: '30px' }}
                  >
                    <h2>Relatório Geral da Jornada</h2>
                    <p>Acompanhamento consolidado da igreja.</p>

                    <div style={{ marginTop: '20px' }}>
                      <strong>Participantes cadastrados:</strong>
                      <p>{totalParticipantes}</p>

                      <strong>Leituras possíveis:</strong>
                      <p>{totalLeiturasPossiveis}</p>

                      <strong>Leituras concluídas:</strong>
                      <p>{totalLeiturasConcluidas}</p>

                      <strong>Leituras pendentes:</strong>
                      <p>
                        {Math.max(0, totalLeiturasPossiveis - totalLeiturasConcluidas)}
                      </p>

                      <strong>Percentual geral de conclusão:</strong>
                      <p>{percentualGeral}%</p>
                    </div>
                  </section>
                </>
              )}

              <button
                className="gold-button"
                onClick={() => setMostrarPainelAdmin(false)}
              >
                Voltar à Jornada
              </button>
            </section>
          ) : (
            <>
              <section className="welcome-card" id="inicio">
                <div className="welcome-text">
                  <span className="eyebrow">
                    ADVEC | Taguatinga
                  </span>

                  <h1>2027<br />Ano da Unidade.</h1>

                  <p>
                    SOMOS 1 - Assembleia de Deus Vitória Em Cristo
                  </p>

                  <a
                    className="gold-button"
                    href="#leituras"
                    onClick={() => navegarPara('leituras')}
                  >
                    Conheça a jornada <ArrowRight size={17} />
                  </a>
                </div>

                <div className="welcome-decoration">
                  <BookOpen size={104} strokeWidth={1} />
                  <span>2027</span>
                </div>
              </section>

              <section
                className="feature-card"
                style={{ margin: '25px 0', padding: '24px' }}
              >
                <span className="eyebrow">FAÇA PARTE DESTA JORNADA</span>

                <h3>Inscrições para a Jornada Bíblica 2027</h3>

                <p>
                  {totalInscritosPublico} de 500 participantes cadastrados
                </p>

                <div
                  style={{
                    width: '100%',
                    height: '12px',
                    background: '#e8edf2',
                    borderRadius: '20px',
                    overflow: 'hidden',
                    margin: '15px 0'
                  }}
                >
                  <div
                    style={{
                      width: `${Math.min((totalInscritosPublico / 500) * 100, 100)}%`,
                      height: '100%',
                      background: '#d9b96f',
                      borderRadius: '20px',
                      transition: 'width 0.4s ease'
                    }}
                  />
                </div>

                <strong>
                  {Math.max(0, 500 - totalInscritosPublico)} vagas disponíveis
                </strong>

                {totalInscritosPublico >= 500 && (
                  <p>
                    As inscrições foram encerradas. Todas as vagas foram preenchidas!
                  </p>
                )}
              </section>

              <section className="feature-card ranking-section">
                <div className="ranking-heading">
                  <span className="eyebrow">JORNADA BÍBLICA ADVEC 2027</span>
                  <h2>Ranking da Jornada</h2>
                  <p>Os 7 participantes com maior percentual de leitura.</p>
                </div>

                {carregandoRanking ? (
                  <p>Carregando ranking...</p>
                ) : ranking.length > 0 ? (
                  <div className="ranking-list">
                    {ranking.map((participante, index) => (
                      <article
                        className="ranking-item"
                        key={`${participante.nome}-${index}`}
                      >
                        <div className="ranking-position">
                          {index + 1}º
                        </div>

                        <div className="ranking-person">
                          <strong>{participante.nome}</strong>
                        </div>

                        <strong className="ranking-percent">
                          {participante.percentual}%
                        </strong>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p>
                    O ranking será exibido assim que houver participantes cadastrados.
                  </p>
                )}
              </section>

              <div className="section-heading" id="leituras">
                <div>
                  <span className="eyebrow">NOSSA CAMINHADA</span>
                  <h2>Jornada Bíblica 2027</h2>

                  <div className="month-selector" id="calendario">
                    {meses.map((mes, index) => (
                      <button
                        key={mes}
                        className={
                          mesSelecionado === index + 1
                            ? 'month-button active'
                            : 'month-button'
                        }
                        onClick={() => setMesSelecionado(index + 1)}
                      >
                        {mes}
                      </button>
                    ))}
                  </div>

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

                  <span className="card-label">PLANO DE LEITURA</span>
                  <h3>Leituras de 2027</h3>

                  {carregando ? (
                    <p>Carregando plano de leitura...</p>
                  ) : leituras.length > 0 ? (
                    <>
                      <p>
                        {leituras.length} leituras cadastradas no plano.
                      </p>

                      <div>
                        {!sessao && (
                          <p>Entre na sua conta para marcar suas leituras.</p>
                        )}

                        {leiturasDoMes.map((leitura) => (
                          <label
                            key={leitura.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              marginBottom: '12px',
                              cursor: sessao ? 'pointer' : 'default'
                            }}
                          >
                            {sessao && (
                              <input
                                type="checkbox"
                                checked={leiturasConcluidas.includes(leitura.id)}
                                onChange={() => handleMarcarLeitura(leitura)}
                              />
                            )}

                            <span>
                              Dia {leitura.dia}/{leitura.mes}: {leitura.referencia}
                            </span>
                          </label>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p>Não foi possível carregar as leituras.</p>
                  )}
                </article>
              </section>

              <section
                className="feature-card"
                id="meu-progresso"
                style={{ margin: '25px 0', padding: '24px' }}
              >
                <span className="eyebrow">SUA CAMINHADA</span>
                <h2>Meu progresso</h2>

                {!sessao ? (
                  <>
                    <p>
                      Entre na sua conta para acompanhar suas leituras concluídas
                      e seu progresso na Jornada Bíblica 2027.
                    </p>

                    <button
                      className="gold-button"
                      onClick={() => {
                        setModoAcesso('login');
                        setModoRecuperacao(false);
                        setMensagemAcesso('');
                        setMostrarAcesso(true);
                      }}
                    >
                      Entrar para consultar meu progresso
                    </button>
                  </>
                ) : (
                  <>
                    <p>
                      Acompanhe seu desenvolvimento pessoal na leitura bíblica.
                    </p>

                    <div className="admin-stats">
                      <article className="feature-card">
                        <span className="card-label">LEITURAS CONCLUÍDAS</span>
                        <h2>{leiturasConcluidas.length}</h2>
                      </article>

                      <article className="feature-card">
                        <span className="card-label">TOTAL DO PLANO</span>
                        <h2>{totalLeituras}</h2>
                      </article>

                      <article className="feature-card">
                        <span className="card-label">MEU PROGRESSO</span>
                        <h2>{percentualProgresso}%</h2>
                      </article>
                    </div>

                    <div
                      style={{
                        width: '100%',
                        height: '12px',
                        background: '#e8edf2',
                        borderRadius: '20px',
                        overflow: 'hidden',
                        margin: '18px 0'
                      }}
                    >
                      <div
                        style={{
                          width: `${Math.min(percentualProgresso, 100)}%`,
                          height: '100%',
                          background: '#d9b96f',
                          borderRadius: '20px',
                          transition: 'width 0.4s ease'
                        }}
                      />
                    </div>

                    <p>
                      {Math.max(0, totalLeituras - leiturasConcluidas.length)}
                      {' '}leituras restantes para concluir o plano.
                    </p>
                  </>
                )}
              </section>

              <section className="quote-card">
                <div className="quote-icon">
                  <Clock3 size={21} />
                </div>

                <div>
                  <span className="eyebrow">NOSSOS PILARES</span>
                  <h3>Assembleia de Deus Vitória em Cristo | Somos Um!</h3>
                  <p>VISÃO | UNIDADE | AUTORIDADE | PALAVRA DE DEUS</p>
                </div>
              </section>

              <footer>
                Assembleia de Deus Vitória em Cristo • ADVEC Taguatinga
              </footer>
            </>
          )}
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
