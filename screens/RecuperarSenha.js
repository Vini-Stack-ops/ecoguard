import React from "react";
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Button, ErrorBox, Field, Header } from "../components/UI";

export default function RecuperarSenha({
  recoverStep,
  recoverUser,
  recoverForm,
  setRecoverForm,
  recoverError,
  setRecoverError,
  verificarUsuarioRecuperacao,
  confirmarPerguntasSeguranca,
  redefinirSenha,
  voltarLogin,
  voltarEtapa1,
  voltarEtapa2,
}) {
  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#064E3B" />

      <Header
        title="Recuperar senha"
        subtitle={
          recoverStep === 1
            ? "Confirme sua conta"
            : recoverStep === 2
            ? "Perguntas de segurança"
            : "Nova senha"
        }
        back={voltarLogin}
      />

      <ScrollView contentContainerStyle={styles.page}>
        <View style={styles.recoverProgress}>
          <Step number="1" active={recoverStep >= 1} />
          <View style={styles.recoverLine} />
          <Step number="2" active={recoverStep >= 2} />
          <View style={styles.recoverLine} />
          <Step number="3" active={recoverStep >= 3} />
        </View>

        {recoverStep === 1 && (
          <>
            <Text style={styles.recoverTitle}>Identificação da conta</Text>
            <Text style={styles.recoverSubtitle}>
              Informe o usuário e CPF cadastrados para localizar sua conta.
            </Text>

            <Field
              label="Usuário"
              value={recoverForm.usuario}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, usuario: value });
                setRecoverError("");
              }}
              placeholder="Digite seu usuário"
            />

            <Field
              label="CPF"
              value={recoverForm.cpf}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, cpf: value });
                setRecoverError("");
              }}
              placeholder="Somente números"
              keyboardType="numeric"
            />

            <ErrorBox message={recoverError} />

            <Button
              title="Continuar"
              onPress={verificarUsuarioRecuperacao}
              icon="arrow-right"
            />
          </>
        )}

        {recoverStep === 2 && recoverUser && (
          <>
            <Text style={styles.recoverTitle}>Perguntas de segurança</Text>
            <Text style={styles.recoverSubtitle}>
              Responda as perguntas cadastradas para confirmar sua identidade.
            </Text>

            <View style={styles.questionBox}>
              <Text style={styles.questionLabel}>Pergunta 1</Text>
              <Text style={styles.questionText}>{recoverUser.pergunta1}</Text>
            </View>

            <Field
              label="Resposta 1"
              value={recoverForm.resposta1}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, resposta1: value });
                setRecoverError("");
              }}
              placeholder="Digite sua resposta"
            />

            <View style={styles.questionBox}>
              <Text style={styles.questionLabel}>Pergunta 2</Text>
              <Text style={styles.questionText}>{recoverUser.pergunta2}</Text>
            </View>

            <Field
              label="Resposta 2"
              value={recoverForm.resposta2}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, resposta2: value });
                setRecoverError("");
              }}
              placeholder="Digite sua resposta"
            />

            <ErrorBox message={recoverError} />

            <Button
              title="Confirmar respostas"
              onPress={confirmarPerguntasSeguranca}
              icon="check-circle"
            />

            <Button
              title="Voltar"
              variant="outline"
              onPress={voltarEtapa1}
              icon="arrow-left"
            />
          </>
        )}

        {recoverStep === 3 && (
          <>
            <Text style={styles.recoverTitle}>Nova senha</Text>
            <Text style={styles.recoverSubtitle}>
              Crie uma nova senha para acessar sua conta.
            </Text>

            <Field
              label="Nova senha"
              value={recoverForm.novaSenha}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, novaSenha: value });
                setRecoverError("");
              }}
              placeholder="Digite a nova senha"
              secureTextEntry
            />

            <Field
              label="Confirmar nova senha"
              value={recoverForm.confirmarSenha}
              onChangeText={(value) => {
                setRecoverForm({ ...recoverForm, confirmarSenha: value });
                setRecoverError("");
              }}
              placeholder="Repita a nova senha"
              secureTextEntry
            />

            <ErrorBox message={recoverError} />

            <Button
              title="Redefinir senha"
              onPress={redefinirSenha}
              icon="refresh-cw"
            />

            <Button
              title="Voltar"
              variant="outline"
              onPress={voltarEtapa2}
              icon="arrow-left"
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Step({ number, active }) {
  return (
    <View style={[styles.recoverStep, active && styles.recoverStepActive]}>
      <Text
        style={[
          styles.recoverStepText,
          active && styles.recoverStepTextActive,
        ]}
      >
        {number}
      </Text>
    </View>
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

  recoverProgress: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },

  recoverStep: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#E2E8F0",
    alignItems: "center",
    justifyContent: "center",
  },

  recoverStepActive: {
    backgroundColor: "#16A34A",
  },

  recoverStepText: {
    color: "#64748B",
    fontWeight: "900",
  },

  recoverStepTextActive: {
    color: "#FFFFFF",
  },

  recoverLine: {
    width: 45,
    height: 3,
    backgroundColor: "#CBD5E1",
    marginHorizontal: 5,
    borderRadius: 99,
  },

  recoverTitle: {
    fontSize: 22,
    fontWeight: "900",
    color: "#064E3B",
    marginBottom: 6,
  },

  recoverSubtitle: {
    color: "#64748B",
    marginBottom: 20,
    lineHeight: 20,
  },

  questionBox: {
    backgroundColor: "#ECFDF5",
    borderWidth: 1,
    borderColor: "#BBF7D0",
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
  },

  questionLabel: {
    color: "#166534",
    fontSize: 12,
    fontWeight: "900",
    marginBottom: 4,
  },

  questionText: {
    color: "#064E3B",
    fontWeight: "800",
    fontSize: 15,
  },
});