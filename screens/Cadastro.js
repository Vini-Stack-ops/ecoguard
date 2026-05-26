import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button, Field, Header } from "../components/UI";

export default function Cadastro({
  registerForm,
  setRegisterForm,
  registerUser,
  voltar,
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#064E3B" />

      <Header title="Criar cadastro" subtitle="Cadastro de usuário" back={voltar} />

      <ScrollView contentContainerStyle={styles.page}>
        <Field
          label="Nome completo"
          value={registerForm.nome}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, nome: value })
          }
          placeholder="Ex: Gabriel Mathias"
        />

        <Field
          label="CPF"
          value={registerForm.cpf}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, cpf: value })
          }
          placeholder="Somente números"
          keyboardType="numeric"
        />

        <Field
          label="Usuário"
          value={registerForm.usuario}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, usuario: value })
          }
          placeholder="Crie um usuário"
        />

        <Field
          label="E-mail"
          value={registerForm.email}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, email: value })
          }
          placeholder="email@exemplo.com"
        />

        <Field
          label="CEP"
          value={registerForm.cep}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, cep: value })
          }
          placeholder="00000000"
          keyboardType="numeric"
        />

        <Field
          label="Senha"
          value={registerForm.senha}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, senha: value })
          }
          placeholder="Crie uma senha"
          secureTextEntry
        />

        <Field
          label="Confirmar senha"
          value={registerForm.confirmarSenha}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, confirmarSenha: value })
          }
          placeholder="Repita sua senha"
          secureTextEntry
        />

        <View style={styles.sectionTitleBox}>
          <Text style={styles.sectionTitle}>Segurança da conta</Text>
          <Text style={styles.sectionSubtitle}>
            Essas perguntas serão usadas para recuperar sua senha.
          </Text>
        </View>

        <Field
          label="Pergunta de segurança 1"
          value={registerForm.pergunta1}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, pergunta1: value })
          }
          placeholder="Ex: Nome do primeiro pet"
        />

        <Field
          label="Resposta 1"
          value={registerForm.resposta1}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, resposta1: value })
          }
          placeholder="Digite a resposta"
        />

        <Field
          label="Pergunta de segurança 2"
          value={registerForm.pergunta2}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, pergunta2: value })
          }
          placeholder="Ex: Cidade natal"
        />

        <Field
          label="Resposta 2"
          value={registerForm.resposta2}
          onChangeText={(value) =>
            setRegisterForm({ ...registerForm, resposta2: value })
          }
          placeholder="Digite a resposta"
        />

        <Button title="Finalizar cadastro" onPress={registerUser} icon="check" />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F1F5F3",
  },

  page: {
    padding: 20,
    paddingBottom: 40,
  },

  sectionTitleBox: {
    marginTop: 10,
    marginBottom: 14,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#064E3B",
  },

  sectionSubtitle: {
    color: "#64748B",
    marginTop: 4,
  },
});