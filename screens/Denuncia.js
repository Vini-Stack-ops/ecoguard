import React, { useState } from "react";
import {
  Alert,
  Image,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Location from "expo-location";
import * as ImagePicker from "expo-image-picker";
import { Button, Field, Header } from "../components/UI";

export default function Denuncia({ currentUser, reports, saveReports, voltar }) {
  const [reportForm, setReportForm] = useState({
    tipo: "",
    descricao: "",
    imagem: null,
    latitude: null,
    longitude: null,
  });

  async function getLocation() {
    const { status } = await Location.requestForegroundPermissionsAsync();

    if (status !== "granted") {
      Alert.alert("Permissão negada", "Não foi possível capturar localização.");
      return;
    }

    const location = await Location.getCurrentPositionAsync({});

    setReportForm({
      ...reportForm,
      latitude: location.coords.latitude,
      longitude: location.coords.longitude,
    });

    Alert.alert("Sucesso", "Localização capturada.");
  }

  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setReportForm({
        ...reportForm,
        imagem: result.assets[0].uri,
      });
    }
  }

  function createReport() {
    if (!reportForm.tipo || !reportForm.descricao) {
      Alert.alert("Atenção", "Informe o tipo e a descrição da denúncia.");
      return;
    }

    const newReport = {
      id: `rep-${Date.now()}`,
      userId: currentUser.id,
      userName: currentUser.nome,
      tipo: reportForm.tipo,
      descricao: reportForm.descricao,
      status: "Pendente",
      data: new Date().toLocaleDateString("pt-BR"),
      latitude: reportForm.latitude,
      longitude: reportForm.longitude,
      imagem: reportForm.imagem,
      likes: 0,
      likedBy: [],
      shareCode: "",
    };

    saveReports([newReport, ...reports]);

    Alert.alert("Sucesso", "Denúncia cadastrada.");
    voltar();
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#064E3B" />

      <Header
        title="Nova denúncia"
        subtitle="Registre uma ocorrência ambiental"
        back={voltar}
      />

      <ScrollView contentContainerStyle={styles.page}>
        <Field
          label="Tipo de crime ambiental"
          value={reportForm.tipo}
          onChangeText={(value) => setReportForm({ ...reportForm, tipo: value })}
          placeholder="Ex: Queimada, desmatamento, poluição"
        />

        <Field
          label="Descrição"
          value={reportForm.descricao}
          onChangeText={(value) =>
            setReportForm({ ...reportForm, descricao: value })
          }
          placeholder="Descreva o ocorrido com detalhes"
          multiline
        />

        <View style={styles.reportTools}>
          <TouchableOpacity style={styles.toolCard} onPress={getLocation}>
            <Feather name="map-pin" size={24} color="#166534" />
            <Text style={styles.toolTitle}>Localização</Text>

            <Text style={styles.toolText}>
              {reportForm.latitude ? "Local capturado" : "Capturar GPS"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.toolCard} onPress={pickImage}>
            <Feather name="image" size={24} color="#166534" />
            <Text style={styles.toolTitle}>Imagem</Text>

            <Text style={styles.toolText}>
              {reportForm.imagem ? "Imagem anexada" : "Selecionar foto"}
            </Text>
          </TouchableOpacity>
        </View>

        {reportForm.imagem && (
          <Image source={{ uri: reportForm.imagem }} style={styles.previewImage} />
        )}

        {reportForm.latitude && (
          <View style={styles.locationPreview}>
            <Feather name="map-pin" size={16} color="#166534" />

            <Text style={styles.locationPreviewText}>
              {reportForm.latitude.toFixed(5)}, {reportForm.longitude.toFixed(5)}
            </Text>
          </View>
        )}

        <Button title="Enviar denúncia" onPress={createReport} icon="send" />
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

  reportTools: {
    flexDirection: "row",
    gap: 12,
    marginTop: 8,
    marginBottom: 14,
  },

  toolCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 20,
    padding: 16,
  },

  toolTitle: {
    color: "#064E3B",
    fontWeight: "900",
    marginTop: 10,
  },

  toolText: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 3,
  },

  previewImage: {
    width: "100%",
    height: 210,
    borderRadius: 22,
    marginBottom: 14,
  },

  locationPreview: {
    backgroundColor: "#DCFCE7",
    borderRadius: 16,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginBottom: 10,
  },

  locationPreviewText: {
    color: "#166534",
    fontWeight: "800",
  },
});