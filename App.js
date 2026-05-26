import React, { useEffect, useMemo, useState } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

import Login from "./screens/Login";
import Cadastro from "./screens/Cadastro";
import RecuperarSenha from "./screens/RecuperarSenha";
import TelaInicial from "./screens/TelaInicial";
import Denuncia from "./screens/Denuncia";

const USERS_KEY = "@ecoguard_users";
const REPORTS_KEY = "@ecoguard_reports";
const SESSION_KEY = "@ecoguard_session";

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
    latitude: -23.55052,
    longitude: -46.633308,
    imagem:
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?q=80&w=900",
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
    latitude: -23.8306,
    longitude: -46.8114,
    imagem:
      "https://images.unsplash.com/photo-1508873696983-2df519f0397e?q=80&w=900",
    likes: 31,
    likedBy: [],
    shareCode: "ECO-QUEIMADA-002",
    solution: null,
  },
];

export default function App() {
  const [screen, setScreen] = useState("login");
  const [loginType, setLoginType] = useState("usuario");
  const [currentUser, setCurrentUser] = useState(null);

  const [users, setUsers] = useState([]);
  const [reports, setReports] = useState([]);

  const [loginForm, setLoginForm] = useState({
    usuario: "",
    senha: "",
  });

  const [loginError, setLoginError] = useState("");

  const [registerForm, setRegisterForm] = useState({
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
  });

  const [recoverStep, setRecoverStep] = useState(1);
  const [recoverUser, setRecoverUser] = useState(null);
  const [recoverError, setRecoverError] = useState("");

  const [recoverForm, setRecoverForm] = useState({
    usuario: "",
    cpf: "",
    resposta1: "",
    resposta2: "",
    novaSenha: "",
    confirmarSenha: "",
  });

  useEffect(() => {
    startApp();
  }, []);

  async function startApp() {
    try {
      const savedUsers = await AsyncStorage.getItem(USERS_KEY);
      const savedReports = await AsyncStorage.getItem(REPORTS_KEY);
      const savedSession = await AsyncStorage.getItem(SESSION_KEY);

      let initialUsers = savedUsers ? JSON.parse(savedUsers) : [ADMIN_DEFAULT];
      let initialReports = savedReports
        ? JSON.parse(savedReports)
        : REPORTS_DEFAULT;

      const hasAdmin = initialUsers.some((user) => user.tipo === "admin");

      if (!hasAdmin) {
        initialUsers = [ADMIN_DEFAULT, ...initialUsers];
      }

      initialUsers = initialUsers.map((user) => ({
        telefone: "",
        endereco: "",
        cidade: "",
        bio: "",
        fotoPerfil: "",
        ...user,
      }));

      initialReports = initialReports.map((report) => ({
        solution: null,
        shareCode: "",
        ...report,
      }));

      setUsers(initialUsers);
      setReports(initialReports);

      await AsyncStorage.setItem(USERS_KEY, JSON.stringify(initialUsers));
      await AsyncStorage.setItem(REPORTS_KEY, JSON.stringify(initialReports));

      if (savedSession) {
        const session = JSON.parse(savedSession);
        const user = initialUsers.find((u) => u.id === session.id);

        if (user) {
          setCurrentUser(user);
          setScreen("home");
        }
      }
    } catch (error) {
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

  async function saveSession(user) {
    await AsyncStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        id: user.id,
        tipo: user.tipo,
      })
    );
  }

  async function clearSession() {
    await AsyncStorage.removeItem(SESSION_KEY);
  }

  function updateCurrentUser(updatedUser) {
    const updatedUsers = users.map((user) =>
      user.id === updatedUser.id ? updatedUser : user
    );

    setCurrentUser(updatedUser);
    saveUsers(updatedUsers);
  }

  function login() {
    const usuario = loginForm.usuario.trim();
    const senha = loginForm.senha.trim();

    setLoginError("");

    if (!usuario || !senha) {
      setLoginError("Preencha usuário e senha.");
      return;
    }

    const userByType = users.find(
      (u) =>
        u.usuario.toLowerCase() === usuario.toLowerCase() &&
        u.tipo === loginType
    );

    if (!userByType) {
      setLoginError(
        loginType === "admin"
          ? "Administrador não encontrado."
          : "Usuário não cadastrado. Verifique o nome de usuário ou crie um cadastro."
      );
      return;
    }

    if (userByType.senha !== senha) {
      setLoginError("Senha incorreta. Tente novamente.");
      return;
    }

    setCurrentUser(userByType);
    saveSession(userByType);

    setLoginForm({
      usuario: "",
      senha: "",
    });

    setLoginError("");
    setScreen("home");
  }

  function registerUser() {
    const {
      nome,
      cpf,
      usuario,
      email,
      cep,
      senha,
      confirmarSenha,
      pergunta1,
      resposta1,
      pergunta2,
      resposta2,
    } = registerForm;

    if (
      !nome ||
      !cpf ||
      !usuario ||
      !email ||
      !cep ||
      !senha ||
      !confirmarSenha ||
      !pergunta1 ||
      !resposta1 ||
      !pergunta2 ||
      !resposta2
    ) {
      Alert.alert("Atenção", "Preencha todos os campos obrigatórios.");
      return;
    }

    if (senha !== confirmarSenha) {
      Alert.alert("Atenção", "As senhas não coincidem.");
      return;
    }

    const exists = users.some(
      (u) =>
        u.usuario.toLowerCase() === usuario.toLowerCase() ||
        u.email.toLowerCase() === email.toLowerCase() ||
        u.cpf === cpf
    );

    if (exists) {
      Alert.alert("Atenção", "Usuário, CPF ou e-mail já cadastrado.");
      return;
    }

    const newUser = {
      id: `user-${Date.now()}`,
      nome,
      cpf,
      usuario,
      email,
      cep,
      telefone: registerForm.telefone || "",
      endereco: registerForm.endereco || "",
      cidade: registerForm.cidade || "",
      bio: registerForm.bio || "",
      fotoPerfil: "",
      senha,
      pergunta1,
      resposta1,
      pergunta2,
      resposta2,
      tipo: "usuario",
    };

    saveUsers([...users, newUser]);

    setRegisterForm({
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
    });

    Alert.alert("Sucesso", "Cadastro realizado. Agora faça login.");
    setScreen("login");
    setLoginType("usuario");
  }

  function verificarUsuarioRecuperacao() {
    setRecoverError("");

    const usuario = recoverForm.usuario.trim();
    const cpf = recoverForm.cpf.trim();

    if (!usuario || !cpf) {
      setRecoverError("Informe o usuário e o CPF para continuar.");
      return;
    }

    const user = users.find(
      (u) =>
        u.tipo === "usuario" &&
        u.usuario.toLowerCase() === usuario.toLowerCase() &&
        u.cpf === cpf
    );

    if (!user) {
      setRecoverError("Usuário ou CPF não encontrado. Verifique os dados.");
      return;
    }

    setRecoverUser(user);
    setRecoverStep(2);
    setRecoverError("");
  }

  function confirmarPerguntasSeguranca() {
    setRecoverError("");

    if (!recoverForm.resposta1 || !recoverForm.resposta2) {
      setRecoverError("Responda as duas perguntas de segurança.");
      return;
    }

    const resposta1Correta =
      String(recoverUser.resposta1).trim().toLowerCase() ===
      recoverForm.resposta1.trim().toLowerCase();

    const resposta2Correta =
      String(recoverUser.resposta2).trim().toLowerCase() ===
      recoverForm.resposta2.trim().toLowerCase();

    if (!resposta1Correta || !resposta2Correta) {
      setRecoverError("Uma ou mais respostas de segurança estão incorretas.");
      return;
    }

    setRecoverStep(3);
    setRecoverError("");
  }

  function redefinirSenha() {
    setRecoverError("");

    if (!recoverForm.novaSenha || !recoverForm.confirmarSenha) {
      setRecoverError("Digite e confirme a nova senha.");
      return;
    }

    if (recoverForm.novaSenha !== recoverForm.confirmarSenha) {
      setRecoverError("As senhas não coincidem.");
      return;
    }

    const updatedUsers = users.map((u) =>
      u.id === recoverUser.id ? { ...u, senha: recoverForm.novaSenha } : u
    );

    saveUsers(updatedUsers);
    resetRecover();

    Alert.alert("Sucesso", "Senha redefinida com sucesso.");
    setScreen("login");
    setLoginType("usuario");
  }

  function resetRecover() {
    setRecoverStep(1);
    setRecoverUser(null);
    setRecoverError("");
    setRecoverForm({
      usuario: "",
      cpf: "",
      resposta1: "",
      resposta2: "",
      novaSenha: "",
      confirmarSenha: "",
    });
  }

  function logout() {
    clearSession();
    setCurrentUser(null);
    setScreen("login");
    setLoginType("usuario");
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
        voltar={() => setScreen("home")}
      />
    );
  }

  return (
    <TelaInicial
      currentUser={currentUser}
      updateCurrentUser={updateCurrentUser}
      users={users}
      reports={reports}
      saveReports={saveReports}
      myReports={myReports}
      abrirDenuncia={() => setScreen("denuncia")}
      logout={logout}
    />
  );
}