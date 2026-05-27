import React, { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as SecureStore from "expo-secure-store";
import * as Crypto from "expo-crypto";
import * as LocalAuthentication from "expo-local-authentication";

import Login from "./screens/Login";
import Cadastro from "./screens/Cadastro";
import RecuperarSenha from "./screens/RecuperarSenha";
import TelaInicial from "./screens/TelaInicial";
import Denuncia from "./screens/Denuncia";

const USERS_KEY = "@ecoguard_users";
const REPORTS_KEY = "@ecoguard_reports";
const SESSION_KEY = "@ecoguard_session";
const AUDIT_KEY = "@ecoguard_audit_logs";
const NOTIFICATIONS_KEY = "@ecoguard_notifications";
const BIOMETRIC_TOKEN_KEY = "@ecoguard_biometric_token";
const BIOMETRIC_ENABLED_KEY = "@ecoguard_biometric_enabled";
const BIOMETRIC_FALLBACK_KEY = "@ecoguard_biometric_token_fallback";

const EMPTY_LOGIN_FORM = { usuario: "", senha: "" };

const EMPTY_REGISTER_FORM = {
  nome: "",
  cpf: "",
  usuario: "",
  email: "",
  cep: "",
  telefone: "",
  endereco: "",
  cidade: "",
  bio: "",
  senha: "",
  confirmarSenha: "",
  pergunta1: "",
  resposta1: "",
  pergunta2: "",
  resposta2: "",
};

const EMPTY_RECOVER_FORM = {
  usuario: "",
  cpf: "",
  resposta1: "",
  resposta2: "",
  novaSenha: "",
  confirmarSenha: "",
};

const ADMIN_DEFAULT = {
  id: "admin-001",
  nome: "Administrador EcoGuard",
  usuario: "admin",
  email: "admin@ecoguard.com",
  cpf: "00000000000",
  cep: "00000000",
  telefone: "",
  endereco: "",
  cidade: "",
  bio: "Conta administrativa do EcoGuard.",
  fotoPerfil: "",
  senha: "admin123",
  tipo: "admin",
};

const REPORTS_DEFAULT = [
  {
    id: "rep-001",
    userId: "demo-user",
    userName: "Equipe EcoGuard",
    tipo: "Desmatamento",
    descricao:
      "Corte irregular de árvores próximo a uma área de preservação ambiental.",
    status: "Em análise",
    data: "19/05/2026",
    createdAt: "2026-05-19T12:00:00.000Z",
    latitude: -23.55052,
    longitude: -46.633308,
    imagem:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=900",
    video: null,
    evidenceHash: "DEMO-HASH-001",
    likes: 14,
    likedBy: [],
    shareCode: "ECO-DESMATAMENTO-001",
    solution: null,
  },
  {
    id: "rep-002",
    userId: "demo-user",
    userName: "Equipe EcoGuard",
    tipo: "Queimada",
    descricao:
      "Foco de incêndio identificado em região de mata seca. Situação exige atenção.",
    status: "Pendente",
    data: "18/05/2026",
    createdAt: "2026-05-18T12:00:00.000Z",
    latitude: -23.8306,
    longitude: -46.8114,
    imagem:
      "https://images.unsplash.com/photo-1508873696983-2df519f0397e?q=80&w=900",
    video: null,
    evidenceHash: "DEMO-HASH-002",
    likes: 31,
    likedBy: [],
    shareCode: "ECO-QUEIMADA-002",
    solution: null,
  },
];

function safeJsonParse(value, fallback) {
  if (!value) return fallback;

  try {
    return JSON.parse(value);
  } catch (error) {
    return fallback;
  }
}

function normalizeLookup(value) {
  return String(value || "").trim().toLowerCase();
}

export default function App() {
  const [screen, setScreen] = useState("login");
  const [loginType, setLoginType] = useState("usuario");
  const [currentUser, setCurrentUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [notifications, setNotifications] = useState([]);

  const [loginForm, setLoginForm] = useState(EMPTY_LOGIN_FORM);
  const [loginError, setLoginError] = useState("");
  const [registerForm, setRegisterForm] = useState(EMPTY_REGISTER_FORM);
  const [recoverStep, setRecoverStep] = useState(1);
  const [recoverUser, setRecoverUser] = useState(null);
  const [recoverError, setRecoverError] = useState("");
  const [recoverForm, setRecoverForm] = useState(EMPTY_RECOVER_FORM);

  useEffect(() => {
    startApp();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function hashText(value) {
    return Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      String(value || "")
    );
  }

  async function normalizeUser(user) {
    const source = user && typeof user === "object" ? user : {};

    const base = {
      id:
        source.id ||
        `user-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      nome: "",
      usuario: "",
      email: "",
      cpf: "",
      cep: "",
      telefone: "",
      endereco: "",
      cidade: "",
      bio: "",
      fotoPerfil: "",
      tipo: "usuario",
      ...source,
    };

    if (!base.senhaHash && base.senha) {
      base.senhaHash = await hashText(base.senha);
    }

    delete base.senha;
    return base;
  }

  async function startApp() {
    try {
      const savedUsers = await AsyncStorage.getItem(USERS_KEY);
      const savedReports = await AsyncStorage.getItem(REPORTS_KEY);
      const savedSession = await AsyncStorage.getItem(SESSION_KEY);
      const savedLogs = await AsyncStorage.getItem(AUDIT_KEY);
      const savedNotifications = await AsyncStorage.getItem(NOTIFICATIONS_KEY);

      let initialUsers = safeJsonParse(savedUsers, [ADMIN_DEFAULT]);

      if (!Array.isArray(initialUsers)) {
        initialUsers = [ADMIN_DEFAULT];
      }

      const hasAdmin = initialUsers.some((user) => user.tipo === "admin");

      if (!hasAdmin) {
        initialUsers = [ADMIN_DEFAULT, ...initialUsers];
      }

      initialUsers = await Promise.all(initialUsers.map(normalizeUser));

      let initialReports = safeJsonParse(savedReports, REPORTS_DEFAULT);

      if (!Array.isArray(initialReports)) {
        initialReports = REPORTS_DEFAULT;
      }

      initialReports = initialReports.map((report) => ({
        solution: null,
        shareCode: "",
        video: null,
        evidenceHash: "",
        createdAt: new Date().toISOString(),
        ...report,
        likedBy: Array.isArray(report.likedBy) ? report.likedBy : [],
      }));

      const initialLogs = safeJsonParse(savedLogs, []);
      const initialNotifications = safeJsonParse(savedNotifications, []);

      setUsers(initialUsers);
      setReports(initialReports);
      setAuditLogs(Array.isArray(initialLogs) ? initialLogs : []);
      setNotifications(
        Array.isArray(initialNotifications) ? initialNotifications : []
      );

      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(initialUsers));
      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(initialReports));

      await AsyncStorage.setItem(
        AUDIT_KEY,
        JSON.stringify(Array.isArray(initialLogs) ? initialLogs : [])
      );

      await AsyncStorage.setItem(
        NOTIFICATIONS_KEY,
        JSON.stringify(
          Array.isArray(initialNotifications) ? initialNotifications : []
        )
      );

      if (savedSession) {
        const session = safeJsonParse(savedSession, null);

        if (!session) {
          await clearSession();
          return;
        }

        const user = initialUsers.find(
          (item) => item.id === session.id && item.tipo === session.tipo
        );

        if (user) {
          setCurrentUser(user);
          setScreen("home");
        }
      }
    } catch (error) {
      console.log("Erro ao iniciar app:", error);
      setLoginError("Não foi possível iniciar o aplicativo.");
    }
  }

  async function saveUsers(newUsers) {
    setUsers(newUsers);
    await AsyncStorage.setItem(USERS_KEY, JSON.stringify(newUsers));
  }

  async function saveReports(newReports) {
    setReports(newReports);
    await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(newReports));
  }

  async function saveAuditLogs(newLogs) {
    setAuditLogs(newLogs);
    await AsyncStorage.setItem(AUDIT_KEY, JSON.stringify(newLogs));
  }

  async function saveNotifications(newNotifications) {
    setNotifications(newNotifications);
    await AsyncStorage.setItem(
      NOTIFICATIONS_KEY,
      JSON.stringify(newNotifications)
    );
  }

  async function addNotification(notification) {
    try {
      const userId = notification?.userId;

      if (!userId) {
        return;
      }

      const newNotification = {
        id: `notif-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
        userId,
        reportId: notification.reportId || null,
        title: notification.title || "Atualização EcoGuard",
        message: notification.message || "Você possui uma nova atualização.",
        type: notification.type || "info",
        read: false,
        createdAt: new Date().toISOString(),
        date: new Date().toLocaleString("pt-BR"),
      };

      const savedNotifications = await AsyncStorage.getItem(NOTIFICATIONS_KEY);
      const currentNotifications = safeJsonParse(
        savedNotifications,
        notifications
      );

      const sourceNotifications = Array.isArray(currentNotifications)
        ? currentNotifications
        : [];

      const updated = [newNotification, ...sourceNotifications].slice(0, 300);

      await saveNotifications(updated);
    } catch (error) {
      console.log("Erro ao criar notificação:", error);
    }
  }

  async function markNotificationAsRead(notificationId) {
    const updated = notifications.map((notification) =>
      notification.id === notificationId
        ? { ...notification, read: true }
        : notification
    );

    await saveNotifications(updated);
  }

  async function markAllNotificationsAsRead(userId) {
    const updated = notifications.map((notification) =>
      notification.userId === userId
        ? { ...notification, read: true }
        : notification
    );

    await saveNotifications(updated);
  }

  async function addAuditLog(action, details = {}, userOverride = null) {
    const user = userOverride || currentUser;

    const log = {
      id: `log-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      action,
      details,
      userId: user?.id || "sistema",
      userName: user?.nome || "Sistema",
      userType: user?.tipo || "sistema",
      createdAt: new Date().toISOString(),
      date: new Date().toLocaleString("pt-BR"),
    };

    const savedLogs = await AsyncStorage.getItem(AUDIT_KEY);
    const currentLogs = safeJsonParse(savedLogs, auditLogs);
    const sourceLogs = Array.isArray(currentLogs) ? currentLogs : [];
    const updated = [log, ...sourceLogs].slice(0, 250);

    await saveAuditLogs(updated);
  }

  async function saveSession(user) {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ id: user.id, tipo: user.tipo })
    );
  }

  async function clearSession() {
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  async function updateCurrentUser(updatedUser) {
    const updatedUsers = users.map((user) =>
      user.id === updatedUser.id ? updatedUser : user
    );

    setCurrentUser(updatedUser);
    await saveUsers(updatedUsers);
    await addAuditLog(
      "perfil_atualizado",
      { alvo: updatedUser.id },
      updatedUser
    );
  }

  function createBiometricToken(user) {
    return JSON.stringify({
      tokenId: Crypto.randomUUID(),
      userId: user.id,
      tipo: user.tipo,
      createdAt: new Date().toISOString(),
    });
  }

  async function removeBiometricToken() {
    try {
      const secureStoreAvailable = await SecureStore.isAvailableAsync();

      if (secureStoreAvailable) {
        await SecureStore.deleteItemAsync(BIOMETRIC_TOKEN_KEY);
      }

      await AsyncStorage.removeItem(BIOMETRIC_TOKEN_KEY);
      await AsyncStorage.removeItem(BIOMETRIC_FALLBACK_KEY);
      await AsyncStorage.removeItem(BIOMETRIC_ENABLED_KEY);
    } catch (error) {
      console.log("Erro ao remover token biométrico:", error);
    }
  }

  async function saveBiometricToken(user) {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();

      if (!hasHardware) {
        Alert.alert(
          "Biometria indisponível",
          "Este dispositivo não possui suporte para biometria."
        );
        return false;
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!isEnrolled) {
        Alert.alert(
          "Biometria não cadastrada",
          "Cadastre uma digital, reconhecimento facial ou bloqueio de tela nas configurações do celular."
        );
        return false;
      }

      const authentication = await LocalAuthentication.authenticateAsync({
        promptMessage:
          user.tipo === "admin"
            ? "Confirme sua biometria para ativar o login do administrador"
            : "Confirme sua biometria para ativar o login seguro",
        cancelLabel: "Cancelar",
        fallbackLabel: "Usar senha do aparelho",
        disableDeviceFallback: false,
      });

      if (!authentication.success) {
        Alert.alert(
          "Biometria cancelada",
          "O login biométrico não foi ativado porque a autenticação foi cancelada."
        );
        return false;
      }

      const token = createBiometricToken(user);
      let savedInSecureStore = false;

      try {
        const secureStoreAvailable = await SecureStore.isAvailableAsync();

        if (secureStoreAvailable) {
          await SecureStore.setItemAsync(BIOMETRIC_TOKEN_KEY, token);
          savedInSecureStore = true;
        }
      } catch (secureError) {
        console.log("SecureStore falhou, usando fallback:", secureError);
        savedInSecureStore = false;
      }

      if (!savedInSecureStore) {
        await AsyncStorage.setItem(BIOMETRIC_FALLBACK_KEY, token);
      }

      await AsyncStorage.setItem(BIOMETRIC_ENABLED_KEY, "true");

      await addAuditLog(
        "biometria_ativada",
        {
          tipo: user.tipo,
          armazenamento: savedInSecureStore ? "SecureStore" : "AsyncStorage",
        },
        user
      );

      return true;
    } catch (error) {
      console.log("Erro ao salvar token biométrico:", error);

      await AsyncStorage.removeItem(BIOMETRIC_ENABLED_KEY);

      Alert.alert(
        "Erro ao ativar biometria",
        "Não foi possível ativar a biometria neste dispositivo. Verifique se há biometria cadastrada e tente novamente."
      );

      return false;
    }
  }

  async function login() {
    const usuario = String(loginForm.usuario || "").trim();
    const senha = String(loginForm.senha || "").trim();

    setLoginError("");

    if (!usuario || !senha) {
      setLoginError("Preencha usuário e senha.");
      return;
    }

    const userByType = users.find(
      (user) =>
        normalizeLookup(user.usuario) === normalizeLookup(usuario) &&
        user.tipo === loginType
    );

    if (!userByType) {
      setLoginError(
        loginType === "admin"
          ? "Administrador não encontrado."
          : "Usuário não cadastrado. Verifique o nome de usuário ou crie um cadastro."
      );

      await addAuditLog("login_falhou", {
        usuario,
        tipo: loginType,
        motivo: "usuario_nao_encontrado",
      });

      return;
    }

    const senhaHash = await hashText(senha);

    if (userByType.senhaHash !== senhaHash) {
      setLoginError("Senha incorreta. Tente novamente.");

      await addAuditLog(
        "login_falhou",
        {
          usuario,
          tipo: loginType,
          motivo: "senha_incorreta",
        },
        userByType
      );

      return;
    }

    setCurrentUser(userByType);
    await saveSession(userByType);
    await addAuditLog("login_sucesso", { tipo: userByType.tipo }, userByType);

    setLoginForm(EMPTY_LOGIN_FORM);
    setLoginError("");
    setScreen("home");

    const biometricEnabled = await AsyncStorage.getItem(BIOMETRIC_ENABLED_KEY);

    if (biometricEnabled === "true") return;

    Alert.alert(
      "Ativar biometria?",
      userByType.tipo === "admin"
        ? "Deseja entrar como administrador usando biometria nas próximas vezes?"
        : "Deseja entrar com biometria nas próximas vezes?",
      [
        { text: "Agora não", style: "cancel" },
        {
          text: "Ativar",
          onPress: async () => {
            const tokenSaved = await saveBiometricToken(userByType);

            if (tokenSaved) {
              Alert.alert(
                "Biometria ativada",
                "Agora você pode sair da conta e entrar com biometria."
              );
            }
          },
        },
      ]
    );
  }

  async function biometricLogin() {
    setLoginError("");

    try {
      const biometricEnabled = await AsyncStorage.getItem(
        BIOMETRIC_ENABLED_KEY
      );

      if (biometricEnabled !== "true") {
        Alert.alert(
          "Biometria não configurada",
          "Entre com usuário e senha primeiro e aceite ativar a biometria."
        );
        return;
      }

      const hasHardware = await LocalAuthentication.hasHardwareAsync();

      if (!hasHardware) {
        Alert.alert(
          "Biometria indisponível",
          "Este dispositivo não possui suporte para biometria."
        );
        return;
      }

      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!isEnrolled) {
        Alert.alert(
          "Biometria não cadastrada",
          "Cadastre uma digital, reconhecimento facial ou bloqueio de tela nas configurações do celular."
        );
        return;
      }

      const authentication = await LocalAuthentication.authenticateAsync({
        promptMessage: "Confirme sua biometria para entrar no EcoGuard",
        cancelLabel: "Cancelar",
        fallbackLabel: "Usar senha do aparelho",
        disableDeviceFallback: false,
      });

      if (!authentication.success) {
        Alert.alert("Acesso cancelado", "A biometria não foi confirmada.");
        return;
      }

      let tokenString = null;

      try {
        const secureStoreAvailable = await SecureStore.isAvailableAsync();

        if (secureStoreAvailable) {
          tokenString = await SecureStore.getItemAsync(BIOMETRIC_TOKEN_KEY);
        }
      } catch (secureError) {
        console.log("Erro ao ler SecureStore:", secureError);
      }

      if (!tokenString) {
        tokenString = await AsyncStorage.getItem(BIOMETRIC_FALLBACK_KEY);
      }

      if (!tokenString) {
        await removeBiometricToken();

        Alert.alert(
          "Token não encontrado",
          "Faça login novamente com usuário e senha para ativar a biometria."
        );

        return;
      }

      const tokenData = safeJsonParse(tokenString, null);

      const tipoValido =
        tokenData?.tipo === "usuario" || tokenData?.tipo === "admin";

      if (!tokenData?.userId || !tokenData?.tokenId || !tipoValido) {
        await removeBiometricToken();

        Alert.alert(
          "Token inválido",
          "Faça login novamente com usuário e senha para gerar um novo token."
        );

        return;
      }

      const biometricUser = users.find(
        (user) => user.id === tokenData.userId && user.tipo === tokenData.tipo
      );

      if (!biometricUser) {
        await removeBiometricToken();

        Alert.alert(
          "Conta não encontrada",
          "Faça login novamente com usuário e senha."
        );

        return;
      }

      setCurrentUser(biometricUser);
      await saveSession(biometricUser);
      await addAuditLog(
        "login_biometrico",
        { tipo: biometricUser.tipo },
        biometricUser
      );

      setLoginForm(EMPTY_LOGIN_FORM);
      setLoginType(tokenData.tipo);
      setScreen("home");
    } catch (error) {
      console.log("Erro ao entrar com biometria:", error);

      Alert.alert(
        "Erro na biometria",
        "Não foi possível entrar com biometria. Tente entrar com usuário e senha."
      );
    }
  }

  async function registerUser() {
    try {
      const cleanNome = String(registerForm.nome || "").trim();
      const cleanUsuario = String(registerForm.usuario || "").trim();

      const cleanEmail = String(registerForm.email || "")
        .trim()
        .toLowerCase();

      const cleanCpf = String(registerForm.cpf || "").replace(/\D/g, "");
      const cleanCep = String(registerForm.cep || "").replace(/\D/g, "");
      const cleanSenha = String(registerForm.senha || "");
      const cleanConfirmarSenha = String(registerForm.confirmarSenha || "");

      const cleanPergunta1 =
        String(registerForm.pergunta1 || "").trim() ||
        "Qual informação você cadastrou como pergunta 1?";

      const cleanResposta1 =
        String(registerForm.resposta1 || "").trim() || "ecoguard";

      const cleanPergunta2 =
        String(registerForm.pergunta2 || "").trim() ||
        "Qual informação você cadastrou como pergunta 2?";

      const cleanResposta2 =
        String(registerForm.resposta2 || "").trim() || "ecoguard";

      if (!cleanNome) {
        Alert.alert("Atenção", "Preencha o nome completo.");
        return "Preencha o nome completo.";
      }

      if (!cleanCpf) {
        Alert.alert("Atenção", "Preencha o CPF.");
        return "Preencha o CPF.";
      }

      if (cleanCpf.length !== 11) {
        Alert.alert("Atenção", "O CPF precisa ter exatamente 11 números.");
        return "O CPF precisa ter exatamente 11 números.";
      }

      if (!cleanUsuario) {
        Alert.alert("Atenção", "Preencha o usuário.");
        return "Preencha o usuário.";
      }

      if (!cleanEmail) {
        Alert.alert("Atenção", "Preencha o e-mail.");
        return "Preencha o e-mail.";
      }

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        Alert.alert("Atenção", "Informe um e-mail válido.");
        return "Informe um e-mail válido.";
      }

      if (!cleanCep) {
        Alert.alert("Atenção", "Preencha o CEP.");
        return "Preencha o CEP.";
      }

      if (cleanCep.length !== 8) {
        Alert.alert("Atenção", "O CEP precisa ter exatamente 8 números.");
        return "O CEP precisa ter exatamente 8 números.";
      }

      if (!cleanSenha) {
        Alert.alert("Atenção", "Preencha a senha.");
        return "Preencha a senha.";
      }

      if (cleanSenha.length < 6) {
        Alert.alert(
          "Atenção",
          "A senha precisa ter pelo menos 6 caracteres."
        );

        return "A senha precisa ter pelo menos 6 caracteres.";
      }

      if (!cleanConfirmarSenha) {
        Alert.alert("Atenção", "Confirme sua senha.");
        return "Confirme sua senha.";
      }

      if (cleanSenha !== cleanConfirmarSenha) {
        Alert.alert("Atenção", "As senhas não coincidem.");
        return "As senhas não coincidem.";
      }

      const exists = users.some((user) => {
        const userUsuario = String(user.usuario || "")
          .trim()
          .toLowerCase();

        const userEmail = String(user.email || "").trim().toLowerCase();
        const userCpf = String(user.cpf || "").replace(/\D/g, "");

        return (
          userUsuario === cleanUsuario.toLowerCase() ||
          userEmail === cleanEmail ||
          userCpf === cleanCpf
        );
      });

      if (exists) {
        Alert.alert(
          "Atenção",
          "Já existe uma conta com esse usuário, CPF ou e-mail. Use dados diferentes."
        );

        return "Já existe uma conta com esse usuário, CPF ou e-mail. Use dados diferentes.";
      }

      const newUser = {
        id: `user-${Date.now()}`,
        nome: cleanNome,
        cpf: cleanCpf,
        usuario: cleanUsuario,
        email: cleanEmail,
        cep: cleanCep,
        telefone: String(registerForm.telefone || "").trim(),
        endereco: String(registerForm.endereco || "").trim(),
        cidade: String(registerForm.cidade || "").trim(),
        bio: String(registerForm.bio || "").trim(),
        fotoPerfil: "",
        senhaHash: await hashText(cleanSenha),
        pergunta1: cleanPergunta1,
        resposta1: cleanResposta1,
        pergunta2: cleanPergunta2,
        resposta2: cleanResposta2,
        tipo: "usuario",
      };

      const updatedUsers = [...users, newUser];

      await saveUsers(updatedUsers);

      await addAuditLog(
        "cadastro_usuario",
        {
          usuario: newUser.usuario,
          email: newUser.email,
        },
        newUser
      );

      setRegisterForm(EMPTY_REGISTER_FORM);

      Alert.alert("Sucesso", "Cadastro realizado. Agora faça login.");

      setScreen("login");
      setLoginType("usuario");
      setLoginForm(EMPTY_LOGIN_FORM);
      setLoginError("");

      return true;
    } catch (error) {
      console.log("Erro ao cadastrar usuário:", error);

      Alert.alert(
        "Erro no cadastro",
        "Não foi possível salvar o cadastro. Tente novamente."
      );

      return "Não foi possível salvar o cadastro. Tente novamente.";
    }
  }

  function verificarUsuarioRecuperacao() {
    setRecoverError("");

    const usuario = String(recoverForm.usuario || "").trim();
    const cpf = String(recoverForm.cpf || "").replace(/\D/g, "");

    if (!usuario || !cpf) {
      setRecoverError("Informe o usuário e o CPF para continuar.");
      return false;
    }

    if (!/^\d{11}$/.test(cpf)) {
      setRecoverError("Informe um CPF com 11 números.");
      return false;
    }

    const user = users.find((item) => {
      const userCpf = String(item.cpf || "").replace(/\D/g, "");

      return (
        item.tipo === "usuario" &&
        normalizeLookup(item.usuario) === normalizeLookup(usuario) &&
        userCpf === cpf
      );
    });

    if (!user) {
      setRecoverError("Usuário ou CPF não encontrado. Verifique os dados.");
      return false;
    }

    if (
      !user.pergunta1 ||
      !user.pergunta2 ||
      !user.resposta1 ||
      !user.resposta2
    ) {
      setRecoverError(
        "Esta conta não possui perguntas de segurança cadastradas. Crie um novo cadastro ou fale com o administrador."
      );

      return false;
    }

    setRecoverUser(user);
    setRecoverStep(2);
    setRecoverError("");

    return true;
  }

  function confirmarPerguntasSeguranca() {
    setRecoverError("");

    if (!recoverUser) {
      setRecoverError(
        "Conta não localizada. Volte e informe usuário e CPF novamente."
      );

      setRecoverStep(1);
      return false;
    }

    const resposta1 = String(recoverForm.resposta1 || "").trim();
    const resposta2 = String(recoverForm.resposta2 || "").trim();

    if (!resposta1 || !resposta2) {
      setRecoverError("Responda as duas perguntas de segurança.");
      return false;
    }

    const resposta1Correta =
      normalizeLookup(recoverUser.resposta1) === normalizeLookup(resposta1);

    const resposta2Correta =
      normalizeLookup(recoverUser.resposta2) === normalizeLookup(resposta2);

    if (!resposta1Correta || !resposta2Correta) {
      setRecoverError("Uma ou mais respostas de segurança estão incorretas.");
      return false;
    }

    setRecoverStep(3);
    setRecoverError("");

    return true;
  }

  async function redefinirSenha() {
    try {
      setRecoverError("");

      if (!recoverUser) {
        setRecoverError(
          "Conta não localizada. Volte e informe usuário e CPF novamente."
        );

        setRecoverStep(1);
        return false;
      }

      const novaSenha = String(recoverForm.novaSenha || "");
      const confirmarSenha = String(recoverForm.confirmarSenha || "");

      if (!novaSenha || !confirmarSenha) {
        setRecoverError("Digite e confirme a nova senha.");
        return false;
      }

      if (novaSenha.length < 6) {
        setRecoverError("A nova senha precisa ter pelo menos 6 caracteres.");
        return false;
      }

      if (novaSenha !== confirmarSenha) {
        setRecoverError("As senhas não coincidem.");
        return false;
      }

      const novaSenhaHash = await hashText(novaSenha);

      const updatedUsers = users.map((user) =>
        user.id === recoverUser.id
          ? { ...user, senhaHash: novaSenhaHash }
          : user
      );

      setUsers(updatedUsers);

      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(updatedUsers));

      await addAuditLog(
        "senha_redefinida",
        { usuario: recoverUser.usuario },
        recoverUser
      );

      resetRecover();

      Alert.alert(
        "Sucesso",
        "Senha redefinida com segurança. Faça login com a nova senha."
      );

      setScreen("login");
      setLoginType("usuario");
      setLoginForm(EMPTY_LOGIN_FORM);
      setLoginError("");

      return true;
    } catch (error) {
      console.log("Erro ao redefinir senha:", error);

      setRecoverError(
        "Não foi possível salvar a nova senha. Tente novamente."
      );

      return false;
    }
  }

  function resetRecover() {
    setRecoverStep(1);
    setRecoverUser(null);
    setRecoverError("");
    setRecoverForm(EMPTY_RECOVER_FORM);
  }

  async function logout() {
    if (currentUser) {
      await addAuditLog("logout", { tipo: currentUser.tipo }, currentUser);
    }

    await clearSession();

    setCurrentUser(null);
    setScreen("login");
    setLoginType("usuario");
    setLoginForm(EMPTY_LOGIN_FORM);
    setLoginError("");
  }

  const myReports = useMemo(() => {
    if (!currentUser) return [];

    return reports.filter((report) => report.userId === currentUser.id);
  }, [reports, currentUser]);

  if (screen === "login") {
    return (
      <Login
        loginType={loginType}
        setLoginType={setLoginType}
        loginForm={loginForm}
        setLoginForm={setLoginForm}
        loginError={loginError}
        setLoginError={setLoginError}
        login={login}
        biometricLogin={biometricLogin}
        goCadastro={() => {
          setLoginError("");
          setScreen("cadastro");
        }}
        goRecuperar={() => {
          setLoginError("");
          resetRecover();
          setScreen("recuperar");
        }}
      />
    );
  }

  if (screen === "cadastro") {
    return (
      <Cadastro
        registerForm={registerForm}
        setRegisterForm={setRegisterForm}
        registerUser={registerUser}
        voltar={() => setScreen("login")}
      />
    );
  }

  if (screen === "recuperar") {
    return (
      <RecuperarSenha
        recoverStep={recoverStep}
        recoverUser={recoverUser}
        recoverForm={recoverForm}
        setRecoverForm={setRecoverForm}
        recoverError={recoverError}
        setRecoverError={setRecoverError}
        verificarUsuarioRecuperacao={verificarUsuarioRecuperacao}
        confirmarPerguntasSeguranca={confirmarPerguntasSeguranca}
        redefinirSenha={redefinirSenha}
        voltarLogin={() => {
          resetRecover();
          setScreen("login");
        }}
        voltarEtapa1={() => {
          setRecoverStep(1);
          setRecoverUser(null);
          setRecoverError("");
          setRecoverForm({
            ...recoverForm,
            resposta1: "",
            resposta2: "",
          });
        }}
        voltarEtapa2={() => {
          setRecoverStep(2);
          setRecoverError("");
        }}
      />
    );
  }

  if (screen === "denuncia") {
    return (
      <Denuncia
        currentUser={currentUser}
        reports={reports}
        saveReports={saveReports}
        addAuditLog={addAuditLog}
        addNotification={addNotification}
        voltar={() => setScreen("home")}
      />
    );
  }

  return (
    <TelaInicial
      currentUser={currentUser}
      updateCurrentUser={updateCurrentUser}
      reports={reports}
      saveReports={saveReports}
      myReports={myReports}
      auditLogs={auditLogs}
      notifications={notifications}
      addAuditLog={addAuditLog}
      addNotification={addNotification}
      markNotificationAsRead={markNotificationAsRead}
      markAllNotificationsAsRead={markAllNotificationsAsRead}
      abrirDenuncia={() => setScreen("denuncia")}
      logout={logout}
    />
  );
}