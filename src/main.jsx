
import { useEffect, useState } from 'react';
import { supabase } from './supabase';
import logo from '../LOGO - ADVEC.png';

export default function App() {
  const [mode, setMode] = useState('login');
  const [session, setSession] = useState(null);
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    async function loadSession() {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
    }

    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function loadRole() {
      if (!session?.user) {
        setRole('');
        return;
      }

      const { data, error } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', session.user.id)
        .maybeSingle();

      if (!error && data?.role) {
        setRole(data.role);
      } else {
        setRole('participante');
      }
    }

    loadRole();
  }, [session]);

  function clearMessages() {
    setMessage('');
    setError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    clearMessages();
    setLoading(true);

    try {
      if (mode === 'signup') {
        if (password.length < 8) {
          throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        }

        if (password !== confirmPassword) {
          throw new Error('As senhas não são iguais.');
        }

        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: name.trim(),
              whatsapp: whatsapp.trim()
            }
          }
        });

        if (error) throw error;

        if (data.session) {
          setMessage('Cadastro realizado com sucesso!');
        } else {
          setMessage(
            'Cadastro recebido! Verifique seu e-mail para confirmar o acesso.'
          );
        }
      }

      if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password
        });

        if (error) throw error;
      }

      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim()
        );

        if (error) throw error;

        setMessage('Se o e-mail estiver cadastrado, você receberá as instruções de recuperação.');
      }
    } catch (err) {
      setError(err.message || 'Não foi possível realizar a operação.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setRole('');
    setMode('login');
    clearMessages();
  }

  const isAdmin = [
    'pastor',
    'vice_dirigente',
    'secretario'
  ].includes(role);

  const pageStyle = {
    minHeight: '100vh',
    background: '#f3f5f8',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '24px',
    fontFamily: 'Arial, sans-serif',
    color: '#172b45'
  };

  const cardStyle = {
    background: '#ffffff',
    width: '100%',
    maxWidth: '440px',
    padding: '36px',
    borderRadius: '18px',
    boxShadow: '0 12px 40px rgba(23,43,69,0.10)',
    boxSizing: 'border-box'
  };

  const inputStyle = {
    width: '100%',
    padding: '13px 14px',
    border: '1px solid #d7dee8',
    borderRadius: '9px',
    fontSize: '15px',
    boxSizing: 'border-box',
    marginTop: '7px',
    outlineColor: '#c49a45'
  };

  const buttonStyle = {
    width: '100%',
    padding: '14px',
    background: '#172b45',
    color: '#ffffff',
    border: 'none',
    borderRadius: '9px',
    fontSize: '15px',
    fontWeight: 'bold',
    cursor: loading ? 'wait' : 'pointer',
    marginTop: '12px',
    opacity: loading ? 0.7 : 1
  };

  function field(label, value, setter, type = 'text') {
    return (
      <label style={{ display: 'block', marginBottom: '16px', fontSize: '14px', fontWeight: 'bold' }}>
        {label}
        <input
          style={inputStyle}
          type={type}
          value={value}
          onChange={(e) => setter(e.target.value)}
          required
        />
      </label>
    );
  }

  if (session) {
    return (
      <main style={pageStyle}>
        <section style={cardStyle}>
          <img
            src={logo}
            alt="ADVEC"
            style={{
              width: '210px',
              maxWidth: '100%',
              display: 'block',
              margin: '0 auto 28px',
              padding: '8px',
              background: '#ffffff',
              borderRadius: '8px',
              boxSizing: 'border-box'
            }}
          />

          <h1 style={{ textAlign: 'center', fontSize: '25px' }}>
            Bem-vindo à Jornada Bíblica!
          </h1>

          <p style={{ textAlign: 'center', color: '#68778a' }}>
            {session.user.email}
          </p>

          <div style={{
            background: '#f3f5f8',
            padding: '18px',
            borderRadius: '10px',
            marginTop: '24px'
          }}>
            <strong>Seu acesso:</strong>
            <p style={{ marginBottom: 0 }}>
              {isAdmin ? 'Área administrativa' : 'Participante'}
            </p>
          </div>

          <p style={{ textAlign: 'center', marginTop: '24px' }}>
            2027 — O ANO DA UNIDADE
          </p>

          <button style={buttonStyle} onClick={handleLogout}>
            Sair do sistema
          </button>
        </section>
      </main>
    );
  }

  return (
    <main style={pageStyle}>
      <section style={cardStyle}>
        <img
          src={logo}
          alt="ADVEC"
          style={{
            width: '210px',
            maxWidth: '100%',
            display: 'block',
            margin: '0 auto 24px',
            padding: '8px',
            background: '#ffffff',
            borderRadius: '8px',
            boxSizing: 'border-box'
          }}
        />

        <p style={{
          textAlign: 'center',
          color: '#b18a3d',
          fontWeight: 'bold',
          fontSize: '12px',
          letterSpacing: '1.5px'
        }}>
          2027 — O ANO DA UNIDADE
        </p>

        <h1 style={{ textAlign: 'center', fontSize: '25px', marginBottom: '8px' }}>
          Jornada Bíblica ADVEC
        </h1>

        <p style={{
          textAlign: 'center',
          color: '#68778a',
          marginBottom: '28px',
          fontSize: '14px'
        }}>
          {mode === 'login' && 'Entre para continuar sua jornada na Palavra.'}
          {mode === 'signup' && 'Faça seu cadastro para participar.'}
          {mode === 'reset' && 'Informe seu e-mail para recuperar o acesso.'}
        </p>

        <form onSubmit={handleSubmit}>
          {mode === 'signup' && (
            <>
              {field('Nome completo', name, setName)}
              {field('WhatsApp', whatsapp, setWhatsapp, 'tel')}
            </>
          )}

          {field('E-mail', email, setEmail, 'email')}

          {mode !== 'reset' && (
            <>
              {field('Senha', password, setPassword, 'password')}
              {mode === 'signup' &&
                field('Confirme sua senha', confirmPassword, setConfirmPassword, 'password')}
            </>
          )}

          {error && (
            <p style={{ color: '#b42318', fontSize: '14px' }}>{error}</p>
          )}

          {message && (
            <p style={{ color: '#247044', fontSize: '14px' }}>{message}</p>
          )}

          <button type="submit" style={buttonStyle} disabled={loading}>
            {loading
              ? 'Aguarde...'
              : mode === 'login'
                ? 'Entrar'
                : mode === 'signup'
                  ? 'Criar meu cadastro'
                  : 'Enviar recuperação'}
          </button>
        </form>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
          marginTop: '24px',
          textAlign: 'center',
          fontSize: '14px'
        }}>
          {mode === 'login' && (
            <>
              <button type="button" onClick={() => { setMode('reset'); clearMessages(); }}
                style={{ background: 'none', border: 'none', color: '#8b6a2c', cursor: 'pointer' }}>
                Esqueci minha senha
              </button>

              <span>
                Ainda não tem cadastro?{' '}
                <button type="button" onClick={() => { setMode('signup'); clearMessages(); }}
                  style={{ background: 'none', border: 'none', color: '#172b45', fontWeight: 'bold', cursor: 'pointer' }}>
                  Cadastre-se
                </button>
              </span>
            </>
          )}

          {mode !== 'login' && (
            <button type="button" onClick={() => { setMode('login'); clearMessages(); }}
              style={{ background: 'none', border: 'none', color: '#172b45', fontWeight: 'bold', cursor: 'pointer' }}>
              Voltar para entrar
            </button>
          )}
        </div>
      </section>
    </main>
  );
}
