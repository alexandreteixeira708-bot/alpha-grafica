import { FormEvent, useEffect, useState } from "react";
import { X, Lock, Mail, User, Phone, MapPin, AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import {
  ClienteProfile,
  EMAIL_ADMIN,
  isAdminEmail,
  maskBrazilianPhone,
  supabase,
} from "../lib/supabase";
import { LogoVertical } from "./LogoVertical";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: "login" | "register";
  adminOnlyMode?: boolean;
  checkoutPrompt?: boolean;
  onAuthenticated: (profile: ClienteProfile | null, email: string) => void;
}

export function AuthModal({
  isOpen,
  onClose,
  initialTab = "login",
  adminOnlyMode = false,
  checkoutPrompt = false,
  onAuthenticated,
}: AuthModalProps) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  // Login fields
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");

  // Register fields
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [email, setEmail] = useState("");
  const [endereco, setEndereco] = useState("");
  const [bairro, setBairro] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTab(adminOnlyMode ? "login" : initialTab);
      setErrorMsg(null);
      setInfoMsg(null);
    } else {
      setLoginEmail("");
      setLoginPassword("");
      setNome("");
      setTelefone("");
      setEmail("");
      setEndereco("");
      setBairro("");
      setPassword("");
      setErrorMsg(null);
      setInfoMsg(null);
    }
  }, [isOpen, initialTab, adminOnlyMode]);

  if (!isOpen) return null;

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanEmail = loginEmail.trim().toLowerCase();
    if (!cleanEmail || !loginPassword) {
      setErrorMsg("Preencha seu e-mail e senha para entrar.");
      return;
    }

    if (adminOnlyMode && !isAdminEmail(cleanEmail)) {
      setErrorMsg(
        `Acesso restrito. Utilize o e-mail administrativo (${EMAIL_ADMIN}).`
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: loginPassword,
      });

      if (error || !data.user) {
        setErrorMsg(
          error?.message === "Invalid login credentials"
            ? "E-mail ou senha incorretos."
            : error?.message || "Não foi possível entrar. Verifique seus dados."
        );
        return;
      }

      const user = data.user;
      if (adminOnlyMode && !isAdminEmail(user.email)) {
        await supabase.auth.signOut();
        setErrorMsg("Esta conta não possui permissão de Área Profissional.");
        return;
      }

      const { data: profileData } = await supabase
        .from("clientes")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

      const resolvedProfile: ClienteProfile = (profileData as ClienteProfile) ?? {
        id: user.id,
        nome:
          (user.user_metadata?.nome as string) ||
          user.email?.split("@")[0] ||
          "Cliente",
        email: user.email || cleanEmail,
        telefone: (user.user_metadata?.telefone as string) || "",
        endereco: (user.user_metadata?.endereco as string) || "",
        bairro: (user.user_metadata?.bairro as string) || "",
      };

      if (!profileData) {
        await supabase
          .from("clientes")
          .upsert(
            {
              id: resolvedProfile.id,
              nome: resolvedProfile.nome,
              email: resolvedProfile.email,
              telefone: resolvedProfile.telefone,
              endereco: resolvedProfile.endereco,
              bairro: resolvedProfile.bairro,
            },
            { onConflict: "id" }
          );
      }

      onAuthenticated(resolvedProfile, user.email || cleanEmail);
      onClose();
    } catch {
      setErrorMsg("Erro de conexão ao tentar entrar. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    const cleanNome = nome.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = telefone.trim();
    const cleanEndereco = endereco.trim();
    const cleanBairro = bairro.trim();

    if (!cleanNome || cleanNome.length < 3) {
      setErrorMsg("Informe seu nome completo.");
      return;
    }
    if (cleanPhone.replace(/\D/g, "").length < 10) {
      setErrorMsg("Informe um WhatsApp válido com DDD.");
      return;
    }
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setErrorMsg("Informe um e-mail válido.");
      return;
    }
    if (password.length < 6) {
      setErrorMsg("A senha deve ter pelo menos 6 caracteres.");
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            nome: cleanNome,
            telefone: cleanPhone,
            endereco: cleanEndereco,
            bairro: cleanBairro,
          },
        },
      });

      if (error) {
        setErrorMsg(
          error.message.includes("already registered")
            ? "Este e-mail já está cadastrado. Faça login na aba Entrar."
            : error.message
        );
        return;
      }

      if (data.user) {
        const clientPayload = {
          id: data.user.id,
          nome: cleanNome,
          email: cleanEmail,
          telefone: cleanPhone,
          endereco: cleanEndereco,
          bairro: cleanBairro,
        };

        const { error: upsertError } = await supabase
          .from("clientes")
          .upsert(clientPayload, { onConflict: "id" });

        if (upsertError) {
          console.error(
            "Erro ao salvar perfil em public.clientes:",
            upsertError.code,
            upsertError.message
          );
          if (data.session) {
            setErrorMsg(
              `Conta criada, mas falhou ao salvar na tabela clientes ([${upsertError.code ?? "ERR"}] ${upsertError.message}).`
            );
            return;
          }
        }

        if (data.session) {
          onAuthenticated(clientPayload, cleanEmail);
          onClose();
        } else {
          setInfoMsg(
            "Conta criada! Verifique sua caixa de entrada para confirmar o e-mail e depois faça login."
          );
          setTab("login");
          setLoginEmail(cleanEmail);
        }
      }
    } catch {
      setErrorMsg("Não foi possível concluir o cadastro agora. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1145]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={adminOnlyMode ? "Login Área Profissional" : "Entrar ou Cadastrar"}
    >
      <div className="relative w-full max-w-md rounded-3xl bg-white text-[#0A1145] shadow-2xl overflow-hidden max-h-[92dvh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-[#0A1145] text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#F25C05]">
              {adminOnlyMode ? "Acesso Restrito" : "Conta Alpha Gráfica"}
            </p>
            <h2 className="font-[family-name:var(--font-display)] font-extrabold text-xl">
              {adminOnlyMode
                ? "Área Profissional"
                : tab === "login"
                ? "Entrar na sua Conta"
                : "Criar Conta Rápida"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar modal de autenticação"
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="flex justify-center pt-1">
            <LogoVertical lightText={false} className="w-28 h-auto" />
          </div>

          {checkoutPrompt && !adminOnlyMode && (
            <div className="rounded-2xl bg-[#F25C05]/10 border border-[#F25C05]/30 px-4 py-3 text-xs font-semibold text-[#0A1145]">
              Entre ou crie sua conta rápida para preencher seus dados automaticamente e gerar o pagamento do pedido.
            </div>
          )}

          {!adminOnlyMode && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-full bg-[#F4F6FA] border border-[#0A1145]/10">
              <button
                type="button"
                onClick={() => {
                  setTab("login");
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-full text-xs font-bold transition-all cursor-pointer ${
                  tab === "login"
                    ? "bg-[#0A1145] text-white shadow-sm"
                    : "text-[#0A1145]/75 hover:text-[#0A1145]"
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab("register");
                  setErrorMsg(null);
                }}
                className={`min-h-[40px] rounded-full text-xs font-bold transition-all cursor-pointer ${
                  tab === "register"
                    ? "bg-[#F25C05] text-white shadow-sm"
                    : "text-[#0A1145]/75 hover:text-[#0A1145]"
                }`}
              >
                Criar Conta
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-xs font-semibold text-red-700 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {infoMsg && (
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{infoMsg}</span>
            </div>
          )}

          {tab === "login" || adminOnlyMode ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label
                  htmlFor="auth-login-email"
                  className="block text-xs font-bold text-[#0A1145] mb-1.5"
                >
                  E-mail
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-login-email"
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder={
                      adminOnlyMode ? EMAIL_ADMIN : "seuemail@exemplo.com"
                    }
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2.5 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-login-password"
                  className="block text-xs font-bold text-[#0A1145] mb-1.5"
                >
                  Senha
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-login-password"
                    type="password"
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Sua senha"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2.5 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-60 text-white font-extrabold text-sm py-3 px-6 transition-colors cursor-pointer"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{adminOnlyMode ? "Acessar Painel" : "Entrar"}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label
                  htmlFor="auth-reg-nome"
                  className="block text-xs font-bold text-[#0A1145] mb-1"
                >
                  Nome Completo *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-reg-nome"
                    type="text"
                    required
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex.: Maria Clara Santos"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-reg-phone"
                  className="block text-xs font-bold text-[#0A1145] mb-1"
                >
                  WhatsApp *
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-reg-phone"
                    type="tel"
                    required
                    value={telefone}
                    onChange={(e) =>
                      setTelefone(maskBrazilianPhone(e.target.value))
                    }
                    placeholder="(85) 99999-9999"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2 text-sm text-[#0A1145] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-reg-email"
                  className="block text-xs font-bold text-[#0A1145] mb-1"
                >
                  E-mail *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-reg-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seuemail@exemplo.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="auth-reg-endereco"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    Endereço (Opcional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-reg-endereco"
                      type="text"
                      value={endereco}
                      onChange={(e) => setEndereco(e.target.value)}
                      placeholder="Rua, nº e comp."
                      className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-reg-bairro"
                    className="block text-xs font-bold text-[#0A1145] mb-1"
                  >
                    Bairro (Opcional)
                  </label>
                  <input
                    id="auth-reg-bairro"
                    type="text"
                    value={bairro}
                    onChange={(e) => setBairro(e.target.value)}
                    placeholder="Ex.: Aldeota"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] px-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-reg-password"
                  className="block text-xs font-bold text-[#0A1145] mb-1"
                >
                  Senha (mínimo 6 caracteres) *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#0A1145]/45 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-reg-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full min-h-[44px] rounded-xl border border-[#0A1145]/15 bg-[#F4F6FA] pl-10 pr-3.5 py-2 text-sm text-[#0A1145] focus:outline-none focus:ring-2 focus:ring-[#F25C05]/30 focus:border-[#F25C05]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-full bg-[#F25C05] hover:bg-[#ff6d1f] disabled:opacity-60 text-white font-extrabold text-sm py-3 px-6 transition-colors cursor-pointer mt-1"
              >
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Criar Conta e Continuar</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
