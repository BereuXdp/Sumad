import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion, useAnimationControls } from 'motion/react'
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react'
import { AUTH_BYPASS, useAuth } from '../auth'
import { ApiError } from '../api/client'
import { ease } from '../components/Card'
import { ThemeToggle } from '../components/ThemeToggle'

export function Login() {
  const { login, loginDemo } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const shake = useAnimationControls()

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      await login(email.trim(), password)
    } catch (err) {
      // Modo demonstração (só em dev): qualquer e-mail/senha entra direto com dados fictícios.
      if (AUTH_BYPASS) {
        loginDemo(email.trim())
        return
      }
      setError(
        err instanceof ApiError
          ? err.status >= 500 ? 'O servidor não respondeu. Tente de novo em instantes.' : err.message
          : err instanceof TypeError ? 'Não foi possível conectar ao servidor.' : (err as Error).message,
      )
      shake.start({ x: [0, -10, 10, -6, 6, 0], transition: { duration: 0.4 } })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login">
      <ThemeToggle className="icon-btn login__theme" />
      <motion.div
        className="login__brand"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease }}
      >
        <span className="sidebar__logo">S</span>
        <b>SUMAD</b>
      </motion.div>

      <motion.div animate={shake}>
        <motion.form
          className="login__card"
          onSubmit={onSubmit}
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.7, ease, delay: 0.1 }}
        >
          <h1>Entrar</h1>
          <p className="login__sub">Use suas credenciais para acessar os módulos administrativos do SUMAD.</p>
          {AUTH_BYPASS && (
            <p className="demo-chip demo-chip--block">
              Modo demonstração ativo: qualquer e-mail e senha entram com dados fictícios. Uma conta real carrega os dados reais.
            </p>
          )}

          <label className="field">
            <span>E-mail</span>
            <div className="field__box">
              <Mail size={16} />
              <input
                type="email" autoComplete="username" required autoFocus
                value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@empresa.com.br"
              />
            </div>
          </label>

          <label className="field">
            <span>Senha</span>
            <div className="field__box">
              <Lock size={16} />
              <input
                type={show ? 'text' : 'password'} autoComplete="current-password" required
                value={password} onChange={(e) => setPassword(e.target.value)}
              />
              <button type="button" className="field__toggle" onClick={() => setShow((s) => !s)} aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>

          <AnimatePresence>
            {error && (
              <motion.p
                className="login__error"
                role="alert"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
              >
                <AlertCircle size={16} /> {error}
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {error && AUTH_BYPASS && (
              <motion.button
                type="button"
                className="btn btn--ghost login__demo"
                onClick={() => loginDemo(email.trim())}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 52 }}
                exit={{ opacity: 0, height: 0 }}
              >
                Entrar no modo demonstração (dados fictícios)
              </motion.button>
            )}
          </AnimatePresence>

          <motion.button
            className="btn btn--primary login__submit"
            type="submit"
            disabled={busy}
            whileHover={busy ? undefined : { scale: 1.02 }}
            whileTap={busy ? undefined : { scale: 0.97 }}
          >
            <AnimatePresence mode="wait" initial={false}>
              {busy ? (
                <motion.span key="busy" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  <Loader2 size={18} className="spin" />
                </motion.span>
              ) : (
                <motion.span key="idle" className="login__submit-label" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                  Continuar <ArrowRight size={16} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <a className="link login__forgot" href="https://sumad.devmais.com/recuperar-senha" target="_blank" rel="noreferrer">
            Esqueci minha senha
          </a>
        </motion.form>
      </motion.div>
    </div>
  )
}
