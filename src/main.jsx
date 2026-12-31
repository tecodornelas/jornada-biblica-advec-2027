
import React, { Component, useEffect, useMemo, useState } from 'react';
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
  Printer,
  Search,
  BookText
} from 'lucide-react';
import logo from '../LOGO - ADVEC.png';
import './style.css';
import { supabase } from './supabase';

const TOTAL_CAPITULOS_BIBLIA = 1189;

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril',
  'Maio', 'Junho', 'Julho', 'Agosto',
  'Setembro', 'Outubro', 'Novembro', 'Dezembro'
];

const PERFIS_ADMIN = ['pastor', 'vice_dirigente', 'secretario'];

function normalizarTexto(valor = '') {
  return String(valor)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizarNomeLivro(nome = '') {
  let livro = normalizarTexto(nome)
    .replace(/[.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  livro = livro.replace(/^III\s+/, '3 ');
  livro = livro.replace(/^II\s+/, '2 ');
  livro = livro.replace(/^I\s+/, '1 ');

  if (livro === 'CANTARES') livro = 'CANTICOS';
  if (livro === '1 TESSALON') livro = '1 TESSALONICENSES';
  if (livro === '2 TESSALON') livro = '2 TESSALONICENSES';

  return livro;
}

function chaveCapitulo(livro, capitulo) {
  return `${normalizarNomeLivro(livro)}|${Number(capitulo)}`;
}

function localizarLivro(nome, catalogo) {
  const procurado = normalizarNomeLivro(nome);

  return catalogo.find(
    (item) => normalizarNomeLivro(item.livro) === procurado
  )?.livro || null;
}

function expandirIntervalo(livro, inicio, fim, catalogo) {
  const nomeCanonico = localizarLivro(livro, catalogo);
  if (!nomeCanonico) {
    console.warn('Livro não encontrado no catálogo:', livro);
    return [];
  }

  const primeiro = Number(inicio);
  const ultimo = Number(fim);

  if (
    !Number.isInteger(primeiro) ||
    !Number.isInteger(ultimo) ||
    primeiro < 1 ||
    ultimo < primeiro
  ) {
    return [];
  }

  const disponiveis = new Set(
    catalogo
      .filter((item) => item.livro === nomeCanonico)
      .map((item) => Number(item.capitulo))
  );

  const resultado = [];

  for (let capitulo = primeiro; capitulo <= ultimo; capitulo++) {
    if (disponiveis.has(capitulo)) {
      resultado.push({ livro: nomeCanonico, capitulo });
    }
  }

  return resultado;
}

function interpretarReferencia(referencia, catalogo) {
  const texto = normalizarTexto(referencia);
  if (!texto) return [];

  // Obadias/Jonas 01-04.
  if (texto.includes('OBADIAS') && texto.includes('JONAS')) {
    return [
      ...expandirIntervalo('OBADIAS', 1, 1, catalogo),
      ...expandirIntervalo('JONAS', 1, 4, catalogo)
    ];
  }

  // II e III João e Judas.
  if (
    texto.includes('II E III JOAO') ||
    texto.includes('2 E 3 JOAO')
  ) {
    return [
      ...expandirIntervalo('2 JOAO', 1, 1, catalogo),
      ...expandirIntervalo('3 JOAO', 1, 1, catalogo),
      ...expandirIntervalo('JUDAS', 1, 1, catalogo)
    ];
  }

  // Tito 01-03 e Filem. 01.
  if (texto.includes('TITO') && texto.includes('FILEM')) {
    const tito = texto.match(/TITO\s+(\d+)\s*-\s*(\d+)/);
    const filemom = texto.match(/FILEM\.?\s*(\d+)/);

    const resultado = [];

    if (tito) {
      resultado.push(
        ...expandirIntervalo('TITO', tito[1], tito[2], catalogo)
      );
    }

    if (filemom) {
      resultado.push(
        ...expandirIntervalo('FILEMOM', filemom[1], filemom[1], catalogo)
      );
    }

    return resultado;
  }

  // Livro 01-03.
  const intervalo = texto.match(/^(.+?)\s+(\d+)\s*-\s*(\d+)$/);

  if (intervalo) {
    return expandirIntervalo(
      intervalo[1],
      intervalo[2],
      intervalo[3],
      catalogo
    );
  }

  // Livro 01.
  const unico = texto.match(/^(.+?)\s+(\d+)$/);

  if (unico) {
    return expandirIntervalo(
      unico[1],
      unico[2],
      unico[2],
      catalogo
    );
  }

  console.warn('Referência não reconhecida:', referencia);
  return [];
}


class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Erro de renderização da Jornada Bíblica:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{ maxWidth: '720px', margin: '48px auto', padding: '24px', fontFamily: 'Arial, sans-serif' }}>
          <h1>Não foi possível carregar a Jornada Bíblica.</h1>
          <p>Ocorreu um erro na tela. Atualize a página; se o problema continuar, informe a equipe de comunicação.</p>
          <button onClick={() => window.location.reload()} style={{ padding: '12px 18px', cursor: 'pointer' }}>Atualizar página</button>
        </main>
      );
    }
    return this.props.children;
  }
}

function App() {
  const [leituras, setLeituras] = useState([]);
  const [catalogo, setCatalogo] = useState([]);
  const [erroCatalogo, setErroCatalogo] = useState('');
  const [progressoUsuario, setProgressoUsuario] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [carregandoProgresso, setCarregandoProgresso] = useState(false);
  const [salvandoLeitura, setSalvandoLeitura] = useState(false);

  const [mesSelecionado, setMesSelecionado] = useState(1);
  const [modoLeitura, setModoLeitura] = useState('cronologica');
  const [buscaLivro, setBuscaLivro] = useState('');
  const [livroSelecionado, setLivroSelecionado] = useState('');

  const [sessao, setSessao] = useState(null);
  const [perfilUsuario, setPerfilUsuario] = useState(null);
  const [totalInscritosPublico, setTotalInscritosPublico] = useState(0);

  const [mostrarPainelAdmin, setMostrarPainelAdmin] = useState(false);
  const [participantes, setParticipantes] = useState([]);
  const [buscaParticipante, setBuscaParticipante] = useState('');
  const [progressoGeral, setProgressoGeral] = useState([]);
  const [carregandoAdmin, setCarregandoAdmin] = useState(false);
  const [erroAdmin, setErroAdmin] = useState('');
  const [participanteSelecionado, setParticipanteSelecionado] = useState(null);
  const [excluindoParticipanteId, setExcluindoParticipanteId] = useState(null);
  const [zerandoProgressoId, setZerandoProgressoId] = useState(null);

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

  const ehAdmin = PERFIS_ADMIN.includes(perfilUsuario);

  const capitulosConcluidos = useMemo(
    () => new Set(
      progressoUsuario.map(
        (item) => chaveCapitulo(item.livro, item.capitulo)
      )
    ),
    [progressoUsuario]
  );

  const livros = useMemo(() => {
    return [...new Set(catalogo.map((item) => item.livro))];
  }, [catalogo]);

  const livrosFiltrados = useMemo(() => {
    const busca = normalizarTexto(buscaLivro);
    return livros.filter((livro) =>
      normalizarTexto(livro).includes(busca)
    );
  }, [livros, buscaLivro]);

  const capitulosDoLivro = useMemo(() => {
    if (!livroSelecionado) return [];

    return catalogo
      .filter((item) => item.livro === livroSelecionado)
      .sort((a, b) => Number(a.capitulo) - Number(b.capitulo));
  }, [catalogo, livroSelecionado]);

  const totalCapitulosConcluidos = progressoUsuario.length;
  const percentualProgresso = Math.round(
    (totalCapitulosConcluidos / TOTAL_CAPITULOS_BIBLIA) * 100
  );

  const totalLeituras = leituras.length;

  const participantesFiltrados = participantes.filter((participante) =>
    participante.nome
      ?.toLowerCase()
      .includes(buscaParticipante.toLowerCase().trim())
  );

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

  async function buscarTotalInscritos() {
    const { data, error } = await supabase.rpc('get_participant_count');

    if (error) {
      console.error('Erro ao buscar participantes:', error);
      return;
    }

    setTotalInscritosPublico(data ?? 0);
  }

  async function carregarProgressoUsuario(userId) {
    if (!userId) {
      setProgressoUsuario([]);
      return;
    }

    setCarregandoProgresso(true);

    const todos = [];
    let inicio = 0;
    const limite = 1000;

    while (true) {
      const { data, error } = await supabase
        .from('user_chapter_progress')
        .select('livro, capitulo, completed_at')
        .eq('user_id', userId)
        .range(inicio, inicio + limite - 1);

      if (error) {
        console.error('Erro ao carregar progresso:', error);
        setCarregandoProgresso(false);
        return;
      }

      todos.push(...(data || []));
      if (!data || data.length < limite) break;
      inicio += limite;
    }

    const unicos = new Map();
    todos.forEach((item) => {
      const livroCanonico = localizarLivro(item.livro, catalogo) || item.livro;
      const chave = chaveCapitulo(livroCanonico, item.capitulo);
      unicos.set(chave, { ...item, livro: livroCanonico, capitulo: Number(item.capitulo) });
    });
    setProgressoUsuario(Array.from(unicos.values()));
    setCarregandoProgresso(false);
  }

  // Carrega os dados e repete automaticamente a consulta do catálogo
  // quando houver falha temporária de rede ou do serviço Supabase.
  async function carregarDadosIniciais() {
    setCarregando(true);
    setErroCatalogo('');

    try {
      const { data: planoData, error: planoError } = await supabase
        .from('reading_plan')
        .select('id, ano, mes, dia, referencia')
        .eq('ano', 2027)
        .order('mes')
        .order('dia');

      if (planoError) {
        console.error('Erro ao carregar plano:', planoError);
        setLeituras([]);
      } else {
        setLeituras(planoData || []);
      }

      const limite = 1000;
      const maxTentativas = 3;
      let ultimoErro = null;
      let catalogoCarregado = null;

      for (let tentativa = 1; tentativa <= maxTentativas; tentativa++) {
        try {
          const catalogoCompleto = [];
          let inicio = 0;

          while (true) {
            const { data, error } = await supabase
              .from('bible_chapters')
              .select('livro, capitulo, classificacao, tema_principal')
              .order('livro')
              .order('capitulo')
              .range(inicio, inicio + limite - 1);

            if (error) throw error;

            catalogoCompleto.push(...(data || []));

            if (!data || data.length < limite) break;
            inicio += limite;
          }

          if (catalogoCompleto.length < TOTAL_CAPITULOS_BIBLIA) {
            throw new Error(
              `A tabela retornou ${catalogoCompleto.length} capítulos; eram esperados ${TOTAL_CAPITULOS_BIBLIA}. Verifique os registros e as permissões de leitura (RLS) da tabela bible_chapters.`
            );
          }

          catalogoCarregado = catalogoCompleto;
          ultimoErro = null;
          break;
        } catch (error) {
          ultimoErro = error;
          console.warn(
            `Falha ao carregar catálogo bíblico (tentativa ${tentativa}/${maxTentativas}):`,
            error
          );

          if (tentativa < maxTentativas) {
            await new Promise((resolve) => setTimeout(resolve, 900 * tentativa));
          }
        }
      }

      if (!catalogoCarregado) {
        throw ultimoErro || new Error('Não foi possível consultar a tabela bible_chapters.');
      }

      setCatalogo(catalogoCarregado);
      setErroCatalogo('');

      console.info('Catálogo bíblico carregado:', catalogoCarregado.length, 'capítulos');
      console.info(
        'Livros disponíveis:',
        new Set(catalogoCarregado.map((item) => item.livro)).size
      );
    } catch (error) {
      console.error('Erro definitivo ao carregar dados iniciais:', error);
      setCatalogo([]);
      setErroCatalogo(
        error?.message || 'Falha de comunicação com o Supabase ao consultar bible_chapters.'
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    buscarRanking();
    buscarTotalInscritos();
    carregarDadosIniciais();
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSessao(session);
    });

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((event, session) => {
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
    async function buscarPerfil() {
      if (!sessao) {
        setPerfilUsuario(null);
        setProgressoUsuario([]);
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
      await carregarProgressoUsuario(sessao.user.id);
    }

    buscarPerfil();
  }, [sessao]);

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
      setMensagemAcesso(
        'Não foi possível realizar o cadastro. Confira os dados e tente novamente.'
      );
    } else {
      setMensagemAcesso(
        'Cadastro realizado! Confira seu e-mail para confirmar sua conta.'
      );
      await buscarTotalInscritos();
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
      { redirectTo: window.location.origin }
    );

    setMensagemAcesso(
      error
        ? 'Não foi possível enviar o e-mail de recuperação. Tente novamente.'
        : 'Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha.'
    );

    setCarregandoAcesso(false);
  }

  async function handleAtualizarSenha() {
    setMensagemAcesso('');

    if (novaSenha.length < 6) {
      setMensagemAcesso('A nova senha deve ter pelo menos 6 caracteres.');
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

  async function atualizarCapitulos(referencias, marcar) {
    if (!sessao?.user?.id) {
      setMostrarAcesso(true);
      setModoRecuperacao(false);
      setModoAcesso(totalInscritosPublico < 500 ? 'cadastro' : 'login');
      setMensagemAcesso(
        totalInscritosPublico < 500
          ? 'Cadastre-se gratuitamente para marcar suas leituras e acompanhar seu progresso.'
          : 'As inscrições atingiram o limite. Entre na sua conta para continuar.'
      );
      return;
    }

    if (salvandoLeitura) return;

    const unicos = Array.from(
      new Map(
        referencias.map((item) => {
          const livroCanonico = localizarLivro(item.livro, catalogo) || item.livro;
          const capitulo = Number(item.capitulo);
          return [
            chaveCapitulo(livroCanonico, capitulo),
            { livro: livroCanonico, capitulo }
          ];
        })
      ).values()
    );

    if (unicos.length === 0) {
      alert('Não foi possível identificar os capítulos desta referência.');
      return;
    }

    setSalvandoLeitura(true);

    try {
      if (marcar) {
        const jaMarcados = new Set(
          progressoUsuario.map((item) =>
            chaveCapitulo(item.livro, item.capitulo)
          )
        );

        const faltantes = unicos.filter(
          (item) => !jaMarcados.has(chaveCapitulo(item.livro, item.capitulo))
        );

        if (faltantes.length === 0) return;

        const registros = faltantes.map((item) => ({
          user_id: sessao.user.id,
          livro: item.livro,
          capitulo: item.capitulo,
          completed_at: new Date().toISOString()
        }));

        const { error } = await supabase
          .from('user_chapter_progress')
          .insert(registros);

        if (error) {
          if (error.code === '23505') {
            // O registro já existe no banco: atualiza a tela a partir da fonte oficial.
            await carregarProgressoUsuario(sessao.user.id);
            await buscarRanking();
            return;
          }
          throw error;
        }

        // Atualização otimista após confirmação do INSERT. Assim, a tela
        // não depende de uma segunda consulta SELECT para mostrar a marcação.
        setProgressoUsuario((atuais) => {
          const mapa = new Map(
            atuais.map((item) => [
              chaveCapitulo(item.livro, item.capitulo),
              item
            ])
          );
          registros.forEach((item) => {
            mapa.set(chaveCapitulo(item.livro, item.capitulo), item);
          });
          return Array.from(mapa.values());
        });
      } else {
        const porLivro = {};
        unicos.forEach((item) => {
          if (!porLivro[item.livro]) porLivro[item.livro] = [];
          porLivro[item.livro].push(item.capitulo);
        });

        for (const [livro, capitulos] of Object.entries(porLivro)) {
          const { error } = await supabase
            .from('user_chapter_progress')
            .delete()
            .eq('user_id', sessao.user.id)
            .eq('livro', livro)
            .in('capitulo', capitulos);

          if (error) throw error;
        }

        const removidos = new Set(
          unicos.map((item) => chaveCapitulo(item.livro, item.capitulo))
        );
        setProgressoUsuario((atuais) =>
          atuais.filter(
            (item) => !removidos.has(chaveCapitulo(item.livro, item.capitulo))
          )
        );
      }

      // Reconsulta para reconciliar os dados e atualiza o ranking.
      // Se o SELECT falhar, a atualização local já confirmada permanece visível.
      await carregarProgressoUsuario(sessao.user.id);
      await buscarRanking();
    } catch (error) {
      console.error('Erro ao atualizar progresso da leitura:', {
        message: error?.message,
        details: error?.details,
        hint: error?.hint,
        code: error?.code
      });

      // Se uma operação parcial ocorreu (por exemplo, remoção em mais de um
      // livro), tenta reconciliar o estado local antes de avisar o usuário.
      await carregarProgressoUsuario(sessao.user.id);
      alert(
        'Não foi possível salvar sua leitura no banco de dados. ' +
        (error?.message || 'Verifique as permissões da tabela user_chapter_progress no Supabase.')
      );
    } finally {
      setSalvandoLeitura(false);
    }
  }

  async function handleMarcarCapitulo(livro, capitulo) {
    const chave = chaveCapitulo(livro, capitulo);
    await atualizarCapitulos(
      [{ livro, capitulo }],
      !capitulosConcluidos.has(chave)
    );
  }

  async function handleMarcarLeituraCronologica(leitura) {
    const capitulos = interpretarReferencia(leitura.referencia, catalogo);

    if (capitulos.length === 0) {
      alert(`Não foi possível interpretar: ${leitura.referencia}`);
      return;
    }

    const todosConcluidos = capitulos.every((item) =>
      capitulosConcluidos.has(chaveCapitulo(item.livro, item.capitulo))
    );

    await atualizarCapitulos(capitulos, !todosConcluidos);
  }

  async function carregarDadosAdmin() {
    if (!ehAdmin) return;

    setCarregandoAdmin(true);
    setErroAdmin('');

    try {
      const { data: lista, error: erroParticipantes } = await supabase
        .from('profiles')
        .select('id, nome, email, perfil')
        .in('perfil', ['participante', ...PERFIS_ADMIN])
        .order('nome');

      if (erroParticipantes) throw erroParticipantes;

      const todos = [];
      let inicio = 0;
      const limite = 1000;

      while (true) {
        const { data, error } = await supabase
          .from('user_chapter_progress')
          .select('user_id, livro, capitulo, completed_at')
          .order('user_id')
          .order('livro')
          .order('capitulo')
          .range(inicio, inicio + limite - 1);

        if (error) throw error;
        todos.push(...(data || []));
        if (!data || data.length < limite) break;
        inicio += limite;
      }

      // Uma única ocorrência por usuário e capítulo, mesmo que haja
      // registros históricos com variações de acentuação/nome do livro.
      const capitulosUnicos = new Map();
      todos.forEach((item) => {
        const livroCanonico = localizarLivro(item.livro, catalogo) || item.livro;
        const chave = `${item.user_id}|${chaveCapitulo(livroCanonico, item.capitulo)}`;
        capitulosUnicos.set(chave, {
          ...item,
          livro: livroCanonico,
          capitulo: Number(item.capitulo)
        });
      });

      setParticipantes(lista || []);
      setProgressoGeral(Array.from(capitulosUnicos.values()));
      console.info('Painel administrativo atualizado:', {
        perfisIncluidos: ['participante', ...PERFIS_ADMIN],
        usuariosEncontrados: (lista || []).length,
        capitulosUnicosCarregados: capitulosUnicos.size
      });
    } catch (error) {
      console.error('Erro ao carregar painel administrativo:', error);
      setErroAdmin(
        'Não foi possível carregar o relatório geral. Verifique as permissões de leitura (RLS) da tabela user_chapter_progress para os perfis administrativos.'
      );
      setParticipantes([]);
      setProgressoGeral([]);
    } finally {
      setCarregandoAdmin(false);
    }
  }

  async function zerarProgressoParticipante(participante) {
    if (!ehAdmin || !participante?.id) return;

    const concluidas = progressoGeral.filter(
      (item) => item.user_id === participante.id
    ).length;

    if (concluidas === 0) {
      alert(`${participante.nome} já está com o progresso zerado.`);
      return;
    }

    const confirmado = window.confirm(
      `ZERAR PROGRESSO DE ${participante.nome.toUpperCase()}?\n\n` +
      `Serão removidas ${concluidas} marcações de capítulos. O cadastro, o acesso e os dados pessoais serão preservados.\n\n` +
      'Essa ação não poderá ser desfeita. Deseja continuar?'
    );

    if (!confirmado) return;

    setZerandoProgressoId(participante.id);

    try {
      const { error } = await supabase.rpc('admin_reset_participant_progress', {
        p_user_id: participante.id
      });

      if (error) throw error;

      setProgressoGeral((atuais) =>
        atuais.filter((item) => item.user_id !== participante.id)
      );

      if (participanteSelecionado?.id === participante.id) {
        setParticipanteSelecionado(null);
      }

      await buscarRanking();
      await carregarDadosAdmin();
      alert(`O progresso de ${participante.nome} foi zerado. A conta e os dados cadastrais foram mantidos.`);
    } catch (error) {
      console.error('Erro ao zerar progresso do participante:', error);
      alert(
        'Não foi possível zerar o progresso. Verifique se a função SQL admin_reset_participant_progress foi criada no Supabase e se sua conta tem permissão administrativa.\n\n' +
        (error?.message || 'Erro não identificado.')
      );
    } finally {
      setZerandoProgressoId(null);
    }
  }

  async function excluirParticipante(participante) {
    if (!ehAdmin || !participante?.id) return;

    // A interface só permite excluir contas comuns. A validação real
    // também acontece no banco, dentro da função protegida por permissões.
    if (participante.perfil !== 'participante') {
      alert('Por segurança, somente contas de participantes podem ser excluídas por aqui.');
      return;
    }

    const confirmado = window.confirm(
      `ATENÇÃO: a exclusão de ${participante.nome} será permanente.\n\n` +
      'O cadastro, o acesso à conta e todo o histórico de leituras serão apagados.\n\n' +
      'Esta ação não poderá ser desfeita. Deseja continuar?'
    );

    if (!confirmado) return;

    setExcluindoParticipanteId(participante.id);

    try {
      const { data, error } = await supabase.rpc('admin_delete_participant', {
        p_user_id: participante.id
      });

      if (error) throw error;
      if (data?.success === false) {
        throw new Error(data.message || 'O banco não confirmou a exclusão.');
      }

      setParticipantes((atuais) => atuais.filter((item) => item.id !== participante.id));
      setProgressoGeral((atuais) => atuais.filter((item) => item.user_id !== participante.id));
      setParticipanteSelecionado((atual) =>
        atual?.id === participante.id ? null : atual
      );

      await buscarTotalInscritos();
      await buscarRanking();
      alert(`O participante ${participante.nome} foi excluído com sucesso.`);
    } catch (error) {
      console.error('Erro ao excluir participante:', error);
      alert(
        'Não foi possível excluir o participante. Verifique se a função SQL admin_delete_participant foi criada no Supabase e se sua conta tem permissão administrativa.\n\n' +
        (error?.message || 'Erro não identificado.')
      );
    } finally {
      setExcluindoParticipanteId(null);
    }
  }

  useEffect(() => {
    if (mostrarPainelAdmin && ehAdmin) {
      carregarDadosAdmin();
    }
  }, [mostrarPainelAdmin, perfilUsuario]);

  const idsParticipantes = new Set(participantes.map((item) => item.id));
  const progressoParticipantes = progressoGeral.filter(
    (item) => idsParticipantes.has(item.user_id)
  );

  const totalParticipantes = participantes.length;
  const totalLeiturasConcluidas = progressoParticipantes.length;
  const totalLeiturasPossiveis =
    totalParticipantes * TOTAL_CAPITULOS_BIBLIA;

  const percentualGeral = totalLeiturasPossiveis > 0
    ? Math.round(
        (totalLeiturasConcluidas / totalLeiturasPossiveis) * 100
      )
    : 0;

  const dadosMensais = MESES.map((mes, index) => {
    const numeroMes = index + 1;
    const leiturasMes = leituras.filter(
      (item) => Number(item.mes) === numeroMes
    );

    const capitulosMes = new Map();

    leiturasMes.forEach((leitura) => {
      interpretarReferencia(leitura.referencia, catalogo).forEach((item) => {
        const chave = chaveCapitulo(item.livro, item.capitulo);
        capitulosMes.set(chave, item);
      });
    });

    const chaves = new Set(capitulosMes.keys());
    const concluidas = progressoParticipantes.filter((item) =>
      chaves.has(chaveCapitulo(item.livro, item.capitulo))
    ).length;

    const possiveis = totalParticipantes * capitulosMes.size;

    return {
      mes,
      concluidas,
      possiveis,
      percentual: possiveis > 0
        ? Math.round((concluidas / possiveis) * 100)
        : 0
    };
  });

  const leiturasDoMes = leituras.filter(
    (item) => Number(item.mes) === mesSelecionado
  );

  function navegarPara(secao) {
    setSecaoAtiva(secao);

    if (secao === 'inicio') setMostrarPainelAdmin(false);

    if (secao === 'meu-progresso' && !sessao) {
      setMostrarAcesso(true);
      setModoAcesso('login');
      setModoRecuperacao(false);
      setMensagemAcesso(
        'Entre na sua conta para consultar seu progresso individual.'
      );
    }
  }

  function selecionarModo(modo) {
    setModoLeitura(modo);
    setBuscaLivro('');
    setLivroSelecionado('');
  }

  function renderizarSelecaoLivro() {
    return (
      <div style={{ marginTop: '22px' }}>
        <label
          htmlFor="busca-livro"
          style={{ display: 'block', fontWeight: 700, marginBottom: '8px' }}
        >
          Pesquisar livro da Bíblia
        </label>

        <div style={{ position: 'relative', maxWidth: '500px' }}>
          <Search
            size={19}
            style={{
              position: 'absolute',
              left: '13px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: '#687789'
            }}
          />

          <input
            id="busca-livro"
            type="text"
            placeholder="Digite o nome do livro..."
            value={buscaLivro}
            onChange={(e) => {
              setBuscaLivro(e.target.value);
              setLivroSelecionado('');
            }}
            style={{
              width: '100%',
              padding: '13px 14px 13px 42px',
              border: '1px solid #d8dee8',
              borderRadius: '10px',
              fontSize: '15px',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {buscaLivro.trim() !== '' && !livroSelecionado && (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '8px',
              marginTop: '12px'
            }}
          >
            {livrosFiltrados.map((livro) => (
              <button
                key={livro}
                className="month-button"
                onClick={() => {
                  setLivroSelecionado(livro);
                  setBuscaLivro(livro);
                }}
              >
                {livro}
              </button>
            ))}

            {livrosFiltrados.length === 0 && (
              <p>Nenhum livro encontrado.</p>
            )}
          </div>
        )}

        {livroSelecionado && (
          <div style={{ marginTop: '18px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '10px',
                marginBottom: '15px'
              }}
            >
              <h3 style={{ margin: 0 }}>{livroSelecionado}</h3>
              <button
                className="access-switch"
                onClick={() => {
                  setLivroSelecionado('');
                  setBuscaLivro('');
                }}
              >
                Escolher outro livro
              </button>
            </div>

            {modoLeitura === 'mes' && (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))',
                  gap: '10px'
                }}
              >
                {capitulosDoLivro.map((item) => {
                  const concluido = capitulosConcluidos.has(
                    chaveCapitulo(item.livro, item.capitulo)
                  );

                  return (
                    <button
                      key={`${item.livro}-${item.capitulo}`}
                      onClick={() =>
                        handleMarcarCapitulo(item.livro, item.capitulo)
                      }
                      disabled={carregandoProgresso}
                      style={{
                        padding: '14px 8px',
                        borderRadius: '10px',
                        border: concluido
                          ? '1px solid #2f855a'
                          : '1px solid #d8dee8',
                        background: concluido ? '#e6f4ec' : '#fff',
                        color: concluido ? '#236b45' : '#26384d',
                        cursor: 'pointer',
                        fontWeight: 700
                      }}
                    >
                      {concluido ? '✓ ' : ''}Cap. {item.capitulo}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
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

          <div className="topbar-year">2027 — O ANO DA UNIDADE</div>

          {sessao ? (
            <div className="user-info">
              {ehAdmin && (
                <button
                  className="gold-button"
                  onClick={() => setMostrarPainelAdmin(true)}
                >
                  Painel Administrativo
                </button>
              )}
              {sessao.user.email}
              <button onClick={() => supabase.auth.signOut()}>Sair</button>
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '12px 0' }}>
                <button className="gold-button" onClick={carregarDadosAdmin} disabled={carregandoAdmin}>
                  {carregandoAdmin ? 'Atualizando...' : 'Atualizar dados do painel'}
                </button>
              </div>

              {erroAdmin && (
                <div role="alert" style={{ padding: '14px', marginBottom: '18px', border: '1px solid #d99', borderRadius: '8px', background: '#fff5f5', color: '#7a2020' }}>
                  {erroAdmin}
                </div>
              )}

              {carregandoAdmin ? (
                <p>Carregando dados dos participantes...</p>
              ) : (
                <>
                  <div className="admin-stats">
                    <article className="feature-card">
                      <span className="card-label">PARTICIPANTES E LIDERANÇA</span>
                      <h2>{totalParticipantes}</h2>
                    </article>
                    <article className="feature-card">
                      <span className="card-label">CAPÍTULOS CONCLUÍDOS</span>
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
                      <p>Capítulos registrados na Jornada Bíblica 2027.</p>
                      <button
                        className="gold-button"
                        onClick={() => setParticipanteSelecionado(null)}
                      >
                        Fechar histórico
                      </button>

                      <div style={{ marginTop: '18px' }}>
                        {progressoGeral
                          .filter((item) =>
                            item.user_id === participanteSelecionado.id
                          )
                          .sort((a, b) =>
                            a.livro.localeCompare(b.livro) ||
                            Number(a.capitulo) - Number(b.capitulo)
                          )
                          .map((item) => (
                            <div
                              key={`${item.livro}-${item.capitulo}`}
                              style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '10px',
                                marginBottom: '9px'
                              }}
                            >
                              <CheckCircle2 color="green" size={18} />
                              <span>
                                {item.livro} — Capítulo {item.capitulo}
                              </span>
                            </div>
                          ))}
                      </div>
                    </section>
                  )}

                  <section
                    className="feature-card progresso-mensal-print"
                    style={{ marginBottom: '30px' }}
                  >
                    <h2>Progresso mensal da igreja</h2>
                    <p>
                      Percentual de capítulos únicos concluídos em cada mês.
                    </p>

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
                              borderRadius: '20px'
                            }}
                          />
                        </div>
                        <small>
                          {item.concluidas} de {item.possiveis} capítulos possíveis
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

                  <h2 className="participantes-print">
                    Participantes da Jornada
                  </h2>
                  <p className="participantes-total-print">
                    Total de participantes e liderança cadastrados: {totalParticipantes}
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

                        const percentual = Math.round(
                          (concluidas / TOTAL_CAPITULOS_BIBLIA) * 100
                        );

                        return (
                          <article
                            className="feature-card"
                            key={participante.id}
                          >
                            <h3>{participante.nome}</h3>
                            <p>{participante.email}</p>
                            <strong>{concluidas} capítulos concluídos</strong>
                            <p>{percentual}% de progresso</p>
                            <button
                              className="gold-button"
                              onClick={() =>
                                setParticipanteSelecionado(participante)
                              }
                            >
                              Ver histórico
                            </button>
                            <button
                              type="button"
                              disabled={
                                zerandoProgressoId === participante.id ||
                                excluindoParticipanteId === participante.id
                              }
                              onClick={() => zerarProgressoParticipante(participante)}
                              style={{
                                marginTop: '10px',
                                marginRight: '10px',
                                padding: '11px 16px',
                                border: '1px solid #97643E',
                                borderRadius: '8px',
                                background: '#FFF8E9',
                                color: '#65432B',
                                fontWeight: 700,
                                cursor: zerandoProgressoId === participante.id ? 'wait' : 'pointer',
                                opacity: zerandoProgressoId === participante.id ? 0.65 : 1
                              }}
                            >
                              {zerandoProgressoId === participante.id
                                ? 'Zerando progresso...'
                                : 'Zerar progresso'}
                            </button>
                            {participante.perfil === 'participante' && (
                              <button
                                type="button"
                                disabled={excluindoParticipanteId === participante.id ||
                                  zerandoProgressoId === participante.id}
                                onClick={() => excluirParticipante(participante)}
                                style={{
                                  marginLeft: '10px',
                                  padding: '11px 16px',
                                  border: '1px solid #b42318',
                                  borderRadius: '8px',
                                  background: '#fff1f0',
                                  color: '#b42318',
                                  fontWeight: 700,
                                  cursor: excluindoParticipanteId === participante.id ? 'wait' : 'pointer',
                                  opacity: excluindoParticipanteId === participante.id ? 0.65 : 1
                                }}
                              >
                                {excluindoParticipanteId === participante.id
                                  ? 'Excluindo...'
                                  : 'Excluir participante'}
                              </button>
                            )}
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
                      <strong>Participantes e liderança cadastrados:</strong>
                      <p>{totalParticipantes}</p>
                      <strong>Capítulos possíveis:</strong>
                      <p>{totalLeiturasPossiveis}</p>
                      <strong>Capítulos concluídos:</strong>
                      <p>{totalLeiturasConcluidas}</p>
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
                  <span className="eyebrow">ADVEC | Taguatinga</span>
                  <h1>2027<br />Ano da Unidade.</h1>
                  <p>SOMOS 1 - Assembleia de Deus Vitória Em Cristo</p>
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
                <p>{totalInscritosPublico} de 500 participantes cadastrados</p>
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
                      borderRadius: '20px'
                    }}
                  />
                </div>
                <strong>
                  {Math.max(0, 500 - totalInscritosPublico)} vagas disponíveis
                </strong>
                {totalInscritosPublico >= 500 && (
                  <p>As inscrições foram encerradas. Todas as vagas foram preenchidas!</p>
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
                    {ranking.slice(0, 7).map((participante, index) => (
                      <article
                        className="ranking-item"
                        key={`${participante.nome}-${index}`}
                      >
                        <div className="ranking-position">{index + 1}º</div>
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
                  <p>
                    Escolha uma das três formas de avançar na Palavra de Deus.
                  </p>
                </div>
              </div>

              <section className="feature-card" style={{ marginBottom: '24px' }}>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: '10px'
                  }}
                >
                  <button
                    className={modoLeitura === 'cronologica'
                      ? 'month-button active'
                      : 'month-button'}
                    onClick={() => selecionarModo('cronologica')}
                  >
                    <CalendarDays size={18} /> LEITURA CRONOLÓGICA
                  </button>
                  <button
                    className={modoLeitura === 'mes'
                      ? 'month-button active'
                      : 'month-button'}
                    onClick={() => selecionarModo('mes')}
                  >
                    <BookOpen size={18} /> LEITURA DO MÊS
                  </button>
                  <button
                    className={modoLeitura === 'tematica'
                      ? 'month-button active'
                      : 'month-button'}
                    onClick={() => selecionarModo('tematica')}
                  >
                    <BookText size={18} /> LEITURA TEMÁTICA
                  </button>
                </div>

                {!sessao && (
                  <p style={{ marginTop: '18px' }}>
                    Entre na sua conta para marcar capítulos e salvar seu progresso.
                  </p>
                )}

                {carregando ? (
                  <p>Carregando plano e catálogo bíblico...</p>
                ) : catalogo.length === 0 ? (
                  <div style={{ marginTop: '18px' }}>
                    <p>
                      Não foi possível carregar o catálogo bíblico após três tentativas.
                      Verifique sua conexão e as permissões de leitura da tabela bible_chapters.
                    </p>
                    {erroCatalogo && (
                      <p style={{ color: '#9b2c2c', fontSize: '13px', overflowWrap: 'anywhere' }}>
                        Detalhe técnico: {erroCatalogo}
                      </p>
                    )}
                    <button
                      type="button"
                      className="gold-button"
                      onClick={carregarDadosIniciais}
                      style={{ marginTop: '10px' }}
                    >
                      Tentar carregar novamente
                    </button>
                  </div>
                ) : (
                  <>
                    {modoLeitura === 'cronologica' && (
                      <div style={{ marginTop: '22px' }}>
                        <h3>Leitura cronológica de 2027</h3>
                        <p>
                          Acompanhe as leituras organizadas por dia e mês.
                          Os capítulos marcados aqui também serão atualizados nos outros modos.
                        </p>

                        <div className="month-selector" id="calendario">
                          {MESES.map((mes, index) => (
                            <button
                              key={mes}
                              className={mesSelecionado === index + 1
                                ? 'month-button active'
                                : 'month-button'}
                              onClick={() => setMesSelecionado(index + 1)}
                            >
                              {mes}
                            </button>
                          ))}
                        </div>

                        <div style={{ marginTop: '20px' }}>
                          {leiturasDoMes.map((leitura) => {
                            const capitulos = interpretarReferencia(
                              leitura.referencia,
                              catalogo
                            );

                            const concluidos = capitulos.filter((item) =>
                              capitulosConcluidos.has(
                                `${item.livro}|${item.capitulo}`
                              )
                            ).length;

                            const concluida =
                              capitulos.length > 0 &&
                              concluidos === capitulos.length;

                            return (
                              <label
                                key={leitura.id}
                                style={{
                                  display: 'flex',
                                  alignItems: 'flex-start',
                                  gap: '10px',
                                  marginBottom: '13px',
                                  padding: '12px',
                                  borderRadius: '9px',
                                  background: concluida ? '#edf7f0' : '#fff',
                                  border: '1px solid #e3e8ee',
                                  cursor: 'pointer'
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={concluida}
                                  disabled={capitulos.length === 0 || salvandoLeitura}
                                  onChange={() =>
                                    handleMarcarLeituraCronologica(leitura)
                                  }
                                  style={{ marginTop: '4px' }}
                                />
                                <span>
                                  <strong>
                                    Dia {leitura.dia}/{leitura.mes}:
                                  </strong>{' '}
                                  {leitura.referencia}
                                  {capitulos.length > 0 && (
                                    <small
                                      style={{
                                        display: 'block',
                                        marginTop: '4px',
                                        color: '#687789'
                                      }}
                                    >
                                      {concluidos} de {capitulos.length} capítulos marcados
                                    </small>
                                  )}
                                </span>
                              </label>
                            );
                          })}

                          {leiturasDoMes.length === 0 && (
                            <p>Não há leituras cadastradas para este mês.</p>
                          )}
                        </div>
                      </div>
                    )}

                    {modoLeitura === 'mes' && (
                      <div>
                        <h3 style={{ marginTop: '22px' }}>
                          Leitura do mês — escolha seu livro
                        </h3>
                        <p>
                          Pesquise um livro e marque individualmente os capítulos que já leu.
                        </p>
                        {renderizarSelecaoLivro()}
                      </div>
                    )}

                    {modoLeitura === 'tematica' && (
                      <div>
                        <h3 style={{ marginTop: '22px' }}>
                          Leitura temática — explore a Palavra
                        </h3>
                        <p>
                          Escolha um livro para consultar a classificação e o tema principal de cada capítulo.
                        </p>

                        {renderizarSelecaoLivro()}

                        {livroSelecionado && (
                          <div style={{ marginTop: '24px' }}>
                            <h3>Temas de {livroSelecionado}</h3>

                            {capitulosDoLivro.map((item) => {
                              const concluido = capitulosConcluidos.has(
                                chaveCapitulo(item.livro, item.capitulo)
                              );

                              return (
                                <article
                                  key={`${item.livro}-tema-${item.capitulo}`}
                                  className="feature-card"
                                  style={{
                                    marginBottom: '12px',
                                    border: '1px solid #e3e8ee'
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      alignItems: 'center',
                                      gap: '12px',
                                      flexWrap: 'wrap'
                                    }}
                                  >
                                    <h3 style={{ margin: 0 }}>
                                      Capítulo {item.capitulo}
                                    </h3>
                                    <button
                                      className="gold-button"
                                      disabled={carregandoProgresso || salvandoLeitura}
                                      onClick={() =>
                                        handleMarcarCapitulo(
                                          item.livro,
                                          item.capitulo
                                        )
                                      }
                                    >
                                      {concluido
                                        ? 'Desmarcar leitura'
                                        : 'Marcar como lido'}
                                    </button>
                                  </div>

                                  <p>
                                    <strong>Classificação:</strong>{' '}
                                    {item.classificacao || 'Não informada'}
                                  </p>
                                  <p>
                                    <strong>Tema principal:</strong>{' '}
                                    {item.tema_principal || 'Não informado'}
                                  </p>

                                  {concluido && (
                                    <small style={{ color: '#2f855a' }}>
                                      <CheckCircle2
                                        size={15}
                                        style={{
                                          verticalAlign: 'middle',
                                          marginRight: '5px'
                                        }}
                                      />
                                      Capítulo concluído
                                    </small>
                                  )}
                                </article>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}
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
                      Seu progresso considera cada capítulo uma única vez,
                      independentemente do modo de leitura utilizado.
                    </p>

                    <div className="admin-stats">
                      <article className="feature-card">
                        <span className="card-label">CAPÍTULOS CONCLUÍDOS</span>
                        <h2>{totalCapitulosConcluidos}</h2>
                      </article>
                      <article className="feature-card">
                        <span className="card-label">TOTAL DA BÍBLIA</span>
                        <h2>{TOTAL_CAPITULOS_BIBLIA}</h2>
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
                      {Math.max(
                        0,
                        TOTAL_CAPITULOS_BIBLIA - totalCapitulosConcluidos
                      )}{' '}
                      capítulos restantes para concluir a Bíblia.
                    </p>

                    {carregandoProgresso && (
                      <small>Atualizando seu progresso...</small>
                    )}
                  </>
                )}
              </section>

              <section className="quote-card">
                <div className="quote-icon">
                  <Clock3 size={21} />
                </div>
                <div>
                  <span className="eyebrow">NOSSOS PILARES</span>
                  <h3>
                    Assembleia de Deus Vitória em Cristo | Somos Um!
                  </h3>
                  <p>ORAÇÃO | VISÃO | UNIDADE | AUTORIDADE | PALAVRA DE DEUS</p>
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

const elementoRaiz = document.getElementById('root');

if (!elementoRaiz) {
  throw new Error('Elemento #root não encontrado no index.html.');
}

ReactDOM.createRoot(elementoRaiz).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
