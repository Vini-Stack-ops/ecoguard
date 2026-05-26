import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Image,
  Linking,
  Modal,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { Button, Field, Header, StatCard } from "../components/UI";
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

export default function TelaInicial({
  currentUser,
  updateCurrentUser,
  users,
  reports,
  saveReports,
  myReports,
  abrirDenuncia,
  logout,
}) {
  const [search, setSearch] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [profileModal, setProfileModal] = useState(false);
  const [editProfileModal, setEditProfileModal] = useState(false);
  const [shareModal, setShareModal] = useState(false);
  const [shareSearch, setShareSearch] = useState("");
  const [solutionModal, setSolutionModal] = useState(false);
  const [solutionReport, setSolutionReport] = useState(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteReportTarget, setDeleteReportTarget] = useState(null);

  const [profileForm, setProfileForm] = useState({
    nome: currentUser?.nome || "",
    email: currentUser?.email || "",
    telefone: currentUser?.telefone || "",
    cep: currentUser?.cep || "",
    endereco: currentUser?.endereco || "",
    cidade: currentUser?.cidade || "",
    bio: currentUser?.bio || "",
    fotoPerfil: currentUser?.fotoPerfil || "",
  });

  const [solutionForm, setSolutionForm] = useState({
    descricao: "",
    imagem: "",
  });

  const filteredReports = useMemo(() => {
    if (!search.trim()) return reports;

    return reports.filter(
      (report) =>
        report.tipo.toLowerCase().includes(search.toLowerCase()) ||
        report.descricao.toLowerCase().includes(search.toLowerCase()) ||
        report.status.toLowerCase().includes(search.toLowerCase()) ||
        report.userName.toLowerCase().includes(search.toLowerCase()) ||
        String(report.shareCode).toLowerCase().includes(search.toLowerCase())
    );
  }, [search, reports]);

  const resolvedReports = reports.filter((r) => r.status === "Resolvido");
  const pendingReports = reports.filter((r) => r.status !== "Resolvido");

  const myResolvedReports = myReports.filter((r) => r.status === "Resolvido");
  const myPendingReports = myReports.filter((r) => r.status !== "Resolvido");
  const myLikes = myReports.reduce((total, report) => total + report.likes, 0);


async function gerarRelatorio() {
    if (reports.length === 0) {
      Alert.alert("Aviso", "Sem denúncias para o relatório.");
      return;
    }

    let htmlContent = `
      <html>
      <head>
        <style>
          body { font-family: sans-serif; padding: 20px; color: #333; }
          h1 { color: #064E3B; text-align: center; border-bottom: 2px solid #064E3B; }
          .summary { background-color: #ECFDF5; padding: 15px; border-radius: 8px; margin-bottom: 20px; }
          .report-item { border-bottom: 1px solid #CBD5E1; padding-bottom: 10px; margin-bottom: 10px; }
          .status { font-weight: bold; color: #15803D; }
          .label { font-weight: bold; color: #475569; }
        </style>
      </head>
      <body>
        <h1>Relatório EcoGuard</h1>
        <div class="summary">
          <p><span class="label">Total:</span> ${reports.length}</p>
          <p><span class="label">Resolvidos:</span> ${resolvedReports.length}</p>
          <p><span class="label">Pendentes:</span> ${pendingReports.length}</p>
        </div>
    `;

    reports.forEach((r, idx) => {
      let lat = r.latitude ? r.latitude.toFixed(4) : "N/A";
      let lon = r.longitude ? r.longitude.toFixed(4) : "N/A";
      let statusUpper = r.status ? r.status.toUpperCase() : "N/A";
      
      htmlContent += `
        <div class="report-item">
          <p><span class="status">[#${idx + 1}] Status: ${statusUpper}</span></p>
          <p><span class="label">Crime:</span> ${r.tipo}</p>
          <p><span class="label">Data:</span> ${r.data}</p>
          <p><span class="label">Autor:</span> ${r.userName}</p>
          <p><span class="label">Lat/Lon:</span> ${lat}, ${lon}</p>
        </div>
      `;
    });

    htmlContent += '</body></html>';

    try {
      const { uri } = await Print.printToFileAsync({ html: htmlContent });
      await Sharing.shareAsync(uri, { UTI: '.pdf', mimeType: 'application/pdf' });
    } catch (error) {
      Alert.alert("Erro", "Falha ao gerar o PDF.");
    }
  }

  function getReportByCode(code) {
    return reports.find(
      (report) =>
        String(report.shareCode).toLowerCase() === code.trim().toLowerCase()
    );
  }

  function openReportByCode() {
    if (!shareSearch.trim()) {
      Alert.alert("Atenção", "Digite um código de compartilhamento.");
      return;
    }

    const foundReport = getReportByCode(shareSearch);

    if (!foundReport) {
      Alert.alert(
        "Código não encontrado",
        "Nenhuma denúncia foi encontrada com esse código."
      );
      return;
    }

    setShareModal(false);
    setShareSearch("");
    setSelectedReport(foundReport);
  }

  function likeReport(reportId) {
    const updated = reports.map((report) => {
      if (report.id !== reportId) return report;

      const liked = report.likedBy.includes(currentUser.id);

      return {
        ...report,
        likes: liked ? report.likes - 1 : report.likes + 1,
        likedBy: liked
          ? report.likedBy.filter((id) => id !== currentUser.id)
          : [...report.likedBy, currentUser.id],
      };
    });

    saveReports(updated);

    if (selectedReport?.id === reportId) {
      setSelectedReport(updated.find((r) => r.id === reportId));
    }
  }

  function generateReadableCode(report) {
    if (report.shareCode) return report.shareCode;

    const cleanType = report.tipo
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .toUpperCase()
      .slice(0, 12);

    const shortId = report.id.slice(-5).toUpperCase();

    return `ECO-${cleanType}-${shortId}`;
  }

  async function shareReport(report) {
    const code = generateReadableCode(report);

    const updated = reports.map((r) =>
      r.id === report.id ? { ...r, shareCode: code } : r
    );

    saveReports(updated);

    const updatedReport = updated.find((r) => r.id === report.id);

    if (selectedReport?.id === report.id) {
      setSelectedReport(updatedReport);
    }

    const message =
      `EcoGuard - Denúncia ambiental\n\n` +
      `Código: ${code}\n` +
      `Tipo: ${report.tipo}\n` +
      `Status: ${report.status}\n` +
      `Descrição: ${report.descricao}\n\n` +
      `Para consultar no aplicativo, abra EcoGuard e pesquise pelo código: ${code}`;

    try {
      await Share.share({ message });
    } catch (error) {
      Alert.alert("Código gerado", code);
    }
  }

  function openMaps(report) {
    if (!report.latitude || !report.longitude) {
      Alert.alert("Sem localização", "Essa denúncia não possui coordenadas.");
      return;
    }

    const url = `https://www.google.com/maps/search/?api=1&query=${report.latitude},${report.longitude}`;

    Linking.openURL(url).catch(() => {
      Alert.alert("Erro", "Não foi possível abrir o Maps.");
    });
  }

  function resolveReport(reportId) {
    if (currentUser?.tipo === "admin") {
      const report = reports.find((r) => r.id === reportId);

      setSolutionReport(report);

      setSolutionForm({
        descricao: report?.solution?.descricao || "",
        imagem: report?.solution?.imagem || "",
      });

      setSelectedReport(null);

      setTimeout(() => {
        setSolutionModal(true);
      }, 300);

      return;
    }

    const updated = reports.map((r) =>
      r.id === reportId ? { ...r, status: "Resolvido" } : r
    );

    saveReports(updated);

    if (selectedReport?.id === reportId) {
      setSelectedReport({ ...selectedReport, status: "Resolvido" });
    }

    Alert.alert("Sucesso", "Denúncia marcada como resolvida.");
  }

  async function pickProfileImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setProfileForm({
        ...profileForm,
        fotoPerfil: result.assets[0].uri,
      });
    }
  }

  async function pickSolutionImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });

    if (!result.canceled) {
      setSolutionForm({
        ...solutionForm,
        imagem: result.assets[0].uri,
      });
    }
  }

  function saveProfileChanges() {
    if (!profileForm.nome || !profileForm.email) {
      Alert.alert("Atenção", "Nome e e-mail são obrigatórios.");
      return;
    }

    const updatedUser = {
      ...currentUser,
      nome: profileForm.nome,
      email: profileForm.email,
      telefone: profileForm.telefone,
      cep: profileForm.cep,
      endereco: profileForm.endereco,
      cidade: profileForm.cidade,
      bio: profileForm.bio,
      fotoPerfil: profileForm.fotoPerfil,
    };

    updateCurrentUser(updatedUser);
    setEditProfileModal(false);
    Alert.alert("Sucesso", "Perfil atualizado.");
  }

  function saveSolution() {
    if (!solutionReport) {
      Alert.alert("Erro", "Nenhuma denúncia foi selecionada.");
      return;
    }

    if (!solutionForm.descricao.trim()) {
      Alert.alert("Atenção", "Descreva o que foi resolvido.");
      return;
    }

    const updated = reports.map((report) =>
      report.id === solutionReport.id
        ? {
            ...report,
            status: "Resolvido",
            solution: {
              descricao: solutionForm.descricao,
              imagem: solutionForm.imagem,
              adminId: currentUser.id,
              adminName: currentUser.nome,
              dataResolucao: new Date().toLocaleDateString("pt-BR"),
            },
          }
        : report
    );

    saveReports(updated);

    const updatedReport = updated.find((r) => r.id === solutionReport.id);

    setSelectedReport(updatedReport);
    setSolutionReport(null);
    setSolutionModal(false);

    setSolutionForm({
      descricao: "",
      imagem: "",
    });

    Alert.alert("Sucesso", "Solução registrada e denúncia resolvida.");
  }

  function closeSolutionModal() {
    setSolutionModal(false);
    setSolutionReport(null);
    setSolutionForm({
      descricao: "",
      imagem: "",
    });
  }

  function requestDeleteReport(report) {
    setDeleteReportTarget(report);
    setDeleteModal(true);
  }

  function cancelDeleteReport() {
    setDeleteReportTarget(null);
    setDeleteModal(false);
  }

  function confirmDeleteReport() {
    if (!deleteReportTarget) return;

    const updated = reports.filter((report) => report.id !== deleteReportTarget.id);

    saveReports(updated);

    if (selectedReport?.id === deleteReportTarget.id) {
      setSelectedReport(null);
    }

    if (solutionReport?.id === deleteReportTarget.id) {
      setSolutionReport(null);
      setSolutionModal(false);
    }

    setDeleteReportTarget(null);
    setDeleteModal(false);

    Alert.alert("Pronto", "Denúncia excluída com sucesso.");
  }

  function ReportCard({ report }) {
    const liked = currentUser && report.likedBy.includes(currentUser.id);
    const isOwner = currentUser && report.userId === currentUser.id;
    const canManage = currentUser?.tipo === "admin" || isOwner;

    return (
      <View style={styles.reportCard}>
        {report.imagem ? (
          <Image source={{ uri: report.imagem }} style={styles.reportImage} />
        ) : (
          <View style={styles.emptyImage}>
            <Feather name="image" size={34} color="#64748B" />
          </View>
        )}

        <View style={styles.reportContent}>
          <View style={styles.reportTop}>
            <Text style={styles.reportTitle}>{report.tipo}</Text>

            <View
              style={[
                styles.statusBadge,
                report.status === "Resolvido" && styles.statusResolved,
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  report.status === "Resolvido" && styles.statusResolvedText,
                ]}
              >
                {report.status}
              </Text>
            </View>
          </View>

          <Text style={styles.reportDescription}>{report.descricao}</Text>

          <View style={styles.metaRow}>
            <Feather name="user" size={13} color="#64748B" />
            <Text style={styles.metaText}>{report.userName}</Text>
          </View>

          <View style={styles.metaRow}>
            <Feather name="calendar" size={13} color="#64748B" />
            <Text style={styles.metaText}>{report.data}</Text>
          </View>

          {report.shareCode ? (
            <View style={styles.codePreview}>
              <Feather name="hash" size={14} color="#166534" />
              <Text style={styles.shareCode}>{report.shareCode}</Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.smallAction}
              onPress={() => likeReport(report.id)}
            >
              <Feather
                name="heart"
                size={16}
                color={liked ? "#DC2626" : "#475569"}
              />

              <Text
                style={[
                  styles.smallActionText,
                  liked && { color: "#DC2626", fontWeight: "800" },
                ]}
              >
                {report.likes}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallAction}
              onPress={() => shareReport(report)}
            >
              <Feather name="share-2" size={16} color="#475569" />
              <Text style={styles.smallActionText}>Compartilhar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.smallAction}
              onPress={() => openMaps(report)}
            >
              <Feather name="map-pin" size={16} color="#166534" />
              <Text style={[styles.smallActionText, { color: "#166534" }]}>
                Maps
              </Text>
            </TouchableOpacity>
          </View>

          <Button
            title="Ver detalhes"
            variant="soft"
            icon="eye"
            onPress={() => setSelectedReport(report)}
          />

          {canManage && (
            <View style={styles.manageRow}>
              {report.status !== "Resolvido" && (
                <TouchableOpacity
                  style={styles.manageButton}
                  onPress={() => resolveReport(report.id)}
                >
                  <Text style={styles.manageButtonText}>
                    {currentUser?.tipo === "admin" ? "Solucionar" : "Resolver"}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                style={[styles.manageButton, styles.manageDanger]}
                onPress={() => requestDeleteReport(report)}
              >
                <Text style={[styles.manageButtonText, { color: "#991B1B" }]}>
                  Excluir
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    );
  }

  function ReportDetailsModal({ report, close }) {
    if (!report) return null;

    const isOwner = currentUser && report.userId === currentUser.id;
    const canManage = currentUser?.tipo === "admin" || isOwner;
    const liked = currentUser && report.likedBy.includes(currentUser.id);

    return (
      <Modal visible={!!report} animationType="slide">
        <SafeAreaView style={styles.screen}>
          <StatusBar barStyle="light-content" backgroundColor="#064E3B" />

          <Header title="Detalhes" subtitle={report.tipo} back={close} />

          <ScrollView contentContainerStyle={styles.page}>
            {report.imagem ? (
              <Image source={{ uri: report.imagem }} style={styles.detailImage} />
            ) : (
              <View style={styles.detailEmptyImage}>
                <Feather name="image" size={40} color="#64748B" />
              </View>
            )}

            <View style={styles.detailCard}>
              <View style={styles.reportTop}>
                <Text style={styles.detailTitle}>{report.tipo}</Text>

                <View
                  style={[
                    styles.statusBadge,
                    report.status === "Resolvido" && styles.statusResolved,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      report.status === "Resolvido" &&
                        styles.statusResolvedText,
                    ]}
                  >
                    {report.status}
                  </Text>
                </View>
              </View>

              <Text style={styles.detailDescription}>{report.descricao}</Text>

              <Text style={styles.infoText}>Usuário: {report.userName}</Text>
              <Text style={styles.infoText}>Data: {report.data}</Text>
              <Text style={styles.infoText}>Curtidas: {report.likes}</Text>

              {report.shareCode ? (
                <View style={styles.codeBox}>
                  <Text style={styles.codeLabel}>
                    Código de compartilhamento
                  </Text>
                  <Text style={styles.codeValue}>{report.shareCode}</Text>
                  <Text style={styles.codeHelp}>
                    Esse código pode ser pesquisado na tela inicial para abrir esta denúncia.
                  </Text>
                </View>
              ) : null}

              {report.solution ? (
                <View style={styles.solutionBox}>
                  <Text style={styles.solutionTitle}>Solução registrada</Text>
                  <Text style={styles.solutionText}>
                    {report.solution.descricao}
                  </Text>

                  <Text style={styles.solutionMeta}>
                    Resolvido por: {report.solution.adminName}
                  </Text>

                  <Text style={styles.solutionMeta}>
                    Data: {report.solution.dataResolucao}
                  </Text>

                  {report.solution.imagem ? (
                    <Image
                      source={{ uri: report.solution.imagem }}
                      style={styles.solutionImage}
                    />
                  ) : null}
                </View>
              ) : null}
            </View>

            <Button
              title={liked ? "Remover curtida" : "Curtir denúncia"}
              onPress={() => likeReport(report.id)}
              icon="heart"
            />

            <Button
              title="Compartilhar denúncia"
              variant="outline"
              onPress={() => shareReport(report)}
              icon="share-2"
            />

            <Button
              title="Abrir localização no Maps"
              variant="outline"
              onPress={() => openMaps(report)}
              icon="map-pin"
            />

            {canManage && report.status !== "Resolvido" && (
              <Button
                title={
                  currentUser?.tipo === "admin"
                    ? "Solucionar caso"
                    : "Marcar como resolvido"
                }
                onPress={() => resolveReport(report.id)}
                icon="check-circle"
              />
            )}

            {canManage && (
              <Button
                title="Excluir denúncia"
                variant="danger"
                onPress={() => requestDeleteReport(report)}
                icon="trash-2"
              />
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    );
  }

  return (
    <SafeAreaView style={styles.screen}>
      <StatusBar barStyle="light-content" backgroundColor="#064E3B" />

     <Header
    title={currentUser?.tipo === "admin" ? "Painel administrativo" : "EcoGuard"}
    subtitle={`Olá, ${currentUser?.nome}`}
    onLogout={logout}
  />

  
  {currentUser?.tipo === "admin" && (
    <View style={styles.profileBar}>
      <TouchableOpacity style={styles.profileButton} onPress={() => setShareModal(true)}>
        <Feather name="hash" size={18} color="#166534" />
        <Text style={styles.profileButtonText}>Buscar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.profileButton} onPress={() => setSearch("")}>
        <Feather name="refresh-cw" size={18} color="#166534" />
        <Text style={styles.profileButtonText}>Atualizar</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.profileButton} onPress={gerarRelatorio}>
        <Feather name="file-text" size={18} color="#166534" />
        <Text style={styles.profileButtonText}>Relatório</Text>
      </TouchableOpacity>
    </View>
  )}

  
  <View style={styles.dashboard}>
    {currentUser?.tipo === "admin" ? (
      <>
        <StatCard
          label="Usuários"
          value={users.filter((u) => u.tipo === "usuario").length}
          icon="users"
        />
        <StatCard label="Pendentes" value={pendingReports.length} icon="clock" />
        <StatCard label="Resolvidas" value={resolvedReports.length} icon="check-circle" />
      </>
    ) : (
      <>
        <StatCard label="Total" value={reports.length} icon="activity" />
        <StatCard label="Minhas" value={myReports.length} icon="file-text" />
        <StatCard label="Resolvidas" value={myResolvedReports.length} icon="check-circle" />
      </>
    )}
  </View>

  
  {currentUser?.tipo !== "admin" && (
    <View style={styles.profileBar}>
      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => setProfileModal(true)}
      >
        <Feather name="user" size={18} color="#166534" />
        <Text style={styles.profileButtonText}>Meu perfil</Text>
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.profileButton}
        onPress={() => setShareModal(true)}
      >
        <Feather name="hash" size={18} color="#166534" />
        <Text style={styles.profileButtonText}>Buscar código</Text>
      </TouchableOpacity>
    </View>
  )}
      <View style={styles.searchWrapper}>
        <Feather name="search" size={18} color="#64748B" />

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Buscar por tipo, descrição, status ou código..."
          style={styles.searchInput}
          placeholderTextColor="#94A3B8"
        />
      </View>

      <FlatList
        data={filteredReports}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <ReportCard report={item} />}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <Text style={styles.emptyText}>Nenhuma denúncia encontrada.</Text>
        }
      />

      {currentUser?.tipo !== "admin" && (
        <TouchableOpacity style={styles.fab} onPress={abrirDenuncia}>
          <Feather name="plus" size={30} color="#FFFFFF" />
        </TouchableOpacity>
      )}

      <ReportDetailsModal
        report={selectedReport}
        close={() => setSelectedReport(null)}
      />

      <Modal visible={profileModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.profileModal}>
            <ScrollView>
              <View style={styles.profileAvatar}>
                {currentUser?.fotoPerfil ? (
                  <Image
                    source={{ uri: currentUser.fotoPerfil }}
                    style={styles.profileAvatarImage}
                  />
                ) : (
                  <Feather name="user" size={34} color="#FFFFFF" />
                )}
              </View>

              <Text style={styles.profileName}>{currentUser?.nome}</Text>
              <Text style={styles.profileEmail}>{currentUser?.email}</Text>

              {currentUser?.bio ? (
                <Text style={styles.profileBio}>{currentUser.bio}</Text>
              ) : null}

              <View style={styles.profileReportGrid}>
                <View style={styles.profileReportCard}>
                  <Text style={styles.profileReportNumber}>{myReports.length}</Text>
                  <Text style={styles.profileReportLabel}>Total</Text>
                </View>

                <View style={styles.profileReportCard}>
                  <Text style={styles.profileReportNumber}>
                    {myPendingReports.length}
                  </Text>
                  <Text style={styles.profileReportLabel}>Pendentes</Text>
                </View>

                <View style={styles.profileReportCard}>
                  <Text style={styles.profileReportNumber}>
                    {myResolvedReports.length}
                  </Text>
                  <Text style={styles.profileReportLabel}>Resolvidas</Text>
                </View>

                <View style={styles.profileReportCard}>
                  <Text style={styles.profileReportNumber}>{myLikes}</Text>
                  <Text style={styles.profileReportLabel}>Curtidas</Text>
                </View>
              </View>

              <View style={styles.profileInfoBox}>
                <Text style={styles.profileInfo}>Usuário: {currentUser?.usuario}</Text>
                <Text style={styles.profileInfo}>CPF: {currentUser?.cpf}</Text>
                <Text style={styles.profileInfo}>CEP: {currentUser?.cep}</Text>
                <Text style={styles.profileInfo}>
                  Telefone: {currentUser?.telefone || "Não informado"}
                </Text>
                <Text style={styles.profileInfo}>
                  Endereço: {currentUser?.endereco || "Não informado"}
                </Text>
                <Text style={styles.profileInfo}>
                  Cidade: {currentUser?.cidade || "Não informada"}
                </Text>
              </View>

              <Button
                title="Editar perfil"
                onPress={() => {
                  setProfileModal(false);
                  setEditProfileModal(true);
                }}
                icon="edit-3"
              />

              <Button
                title="Fechar"
                variant="outline"
                onPress={() => setProfileModal(false)}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <Modal visible={editProfileModal} animationType="slide">
        <SafeAreaView style={styles.screen}>
          <Header
            title="Editar perfil"
            subtitle="Dados cadastrais"
            back={() => setEditProfileModal(false)}
          />

          <ScrollView contentContainerStyle={styles.page}>
            <TouchableOpacity
              style={styles.changePhotoBox}
              onPress={pickProfileImage}
            >
              {profileForm.fotoPerfil ? (
                <Image
                  source={{ uri: profileForm.fotoPerfil }}
                  style={styles.changePhotoImage}
                />
              ) : (
                <Feather name="camera" size={34} color="#166534" />
              )}
              <Text style={styles.changePhotoText}>Alterar foto de perfil</Text>
            </TouchableOpacity>

            <Field
              label="Nome"
              value={profileForm.nome}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, nome: value })
              }
              placeholder="Seu nome"
            />

            <Field
              label="E-mail"
              value={profileForm.email}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, email: value })
              }
              placeholder="Seu e-mail"
            />

            <Field
              label="Telefone"
              value={profileForm.telefone}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, telefone: value })
              }
              placeholder="Seu telefone"
              keyboardType="phone-pad"
            />

            <Field
              label="CEP"
              value={profileForm.cep}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, cep: value })
              }
              placeholder="Seu CEP"
              keyboardType="numeric"
            />

            <Field
              label="Endereço"
              value={profileForm.endereco}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, endereco: value })
              }
              placeholder="Rua, número, bairro"
            />

            <Field
              label="Cidade"
              value={profileForm.cidade}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, cidade: value })
              }
              placeholder="Sua cidade"
            />

            <Field
              label="Sobre você"
              value={profileForm.bio}
              onChangeText={(value) =>
                setProfileForm({ ...profileForm, bio: value })
              }
              placeholder="Escreva uma breve descrição"
              multiline
            />

            <Button
              title="Salvar alterações"
              onPress={saveProfileChanges}
              icon="save"
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={shareModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.profileModal}>
            <Text style={styles.profileName}>Buscar denúncia</Text>
            <Text style={styles.profileEmail}>
              Digite o código de compartilhamento da denúncia.
            </Text>

            <Field
              label="Código"
              value={shareSearch}
              onChangeText={setShareSearch}
              placeholder="Ex: ECO-QUEIMADA-12345"
            />

            <Button
              title="Buscar denúncia"
              onPress={openReportByCode}
              icon="search"
            />

            <Button
              title="Fechar"
              variant="outline"
              onPress={() => {
                setShareModal(false);
                setShareSearch("");
              }}
            />
          </View>
        </View>
      </Modal>

      <Modal visible={solutionModal} animationType="slide">
        <SafeAreaView style={styles.screen}>
          <Header
            title="Solucionar caso"
            subtitle="Registrar resolução"
            back={closeSolutionModal}
          />

          <ScrollView contentContainerStyle={styles.page}>
            <Text style={styles.solutionTitle}>Descrição da solução</Text>
            <Text style={styles.solutionText}>
              Explique o que foi feito para resolver essa denúncia.
            </Text>

            <Field
              label="O que foi resolvido?"
              value={solutionForm.descricao}
              onChangeText={(value) =>
                setSolutionForm({ ...solutionForm, descricao: value })
              }
              placeholder="Ex: Equipe enviada ao local, foco controlado, área isolada..."
              multiline
            />

            <TouchableOpacity
              style={styles.changePhotoBox}
              onPress={pickSolutionImage}
            >
              {solutionForm.imagem ? (
                <Image
                  source={{ uri: solutionForm.imagem }}
                  style={styles.changePhotoImage}
                />
              ) : (
                <Feather name="image" size={34} color="#166534" />
              )}

              <Text style={styles.changePhotoText}>
                Anexar imagem da solução
              </Text>
            </TouchableOpacity>

            <Button
              title="Salvar solução e resolver caso"
              onPress={saveSolution}
              icon="check-circle"
            />
          </ScrollView>
        </SafeAreaView>
      </Modal>

      <Modal visible={deleteModal} animationType="fade" transparent>
        <View style={styles.modalOverlayCenter}>
          <View style={styles.confirmDeleteBox}>
            <View style={styles.deleteIconBox}>
              <Feather name="trash-2" size={30} color="#DC2626" />
            </View>

            <Text style={styles.deleteTitle}>Excluir denúncia?</Text>

            <Text style={styles.deleteText}>
              Essa ação apagará a denúncia permanentemente do aplicativo.
            </Text>

            {deleteReportTarget ? (
              <View style={styles.deleteReportPreview}>
                <Text style={styles.deleteReportTitle}>
                  {deleteReportTarget.tipo}
                </Text>
                <Text style={styles.deleteReportDescription}>
                  {deleteReportTarget.descricao}
                </Text>
              </View>
            ) : null}

            <Button
              title="Confirmar exclusão"
              variant="danger"
              onPress={confirmDeleteReport}
              icon="trash-2"
            />

            <Button
              title="Cancelar"
              variant="outline"
              onPress={cancelDeleteReport}
            />
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: "#F1F5F3",
  },

  dashboard: {
    flexDirection: "row",
    gap: 10,
    padding: 16,
  },

  profileBar: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 16,
    marginBottom: 12,
  },

  profileButton: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  profileButtonText: {
    color: "#166534",
    fontWeight: "800",
  },

  searchWrapper: {
    marginHorizontal: 16,
    marginBottom: 12,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 5,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  searchInput: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 10,
    color: "#0F172A",
  },

  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
  },

  reportCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 24,
    overflow: "hidden",
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  reportImage: {
    width: "100%",
    height: 165,
  },

  emptyImage: {
    height: 145,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
  },

  reportContent: {
    padding: 16,
  },

  reportTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },

  reportTitle: {
    fontSize: 19,
    fontWeight: "900",
    color: "#0F172A",
    flex: 1,
  },

  statusBadge: {
    backgroundColor: "#FEF3C7",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },

  statusText: {
    fontSize: 11,
    color: "#92400E",
    fontWeight: "900",
  },

  statusResolved: {
    backgroundColor: "#DCFCE7",
  },

  statusResolvedText: {
    color: "#166534",
  },

  reportDescription: {
    color: "#334155",
    marginTop: 8,
    lineHeight: 20,
  },

  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
  },

  metaText: {
    color: "#64748B",
    fontSize: 12,
  },

  codePreview: {
    backgroundColor: "#ECFDF5",
    borderRadius: 12,
    padding: 9,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 10,
  },

  shareCode: {
    color: "#166534",
    fontWeight: "900",
    fontSize: 12,
  },

  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 14,
  },

  smallAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },

  smallActionText: {
    color: "#475569",
    fontWeight: "800",
    fontSize: 13,
  },

  manageRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
  },

  manageButton: {
    flex: 1,
    backgroundColor: "#DCFCE7",
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: "center",
  },

  manageDanger: {
    backgroundColor: "#FEE2E2",
  },

  manageButtonText: {
    color: "#166534",
    fontWeight: "900",
  },

  fab: {
    position: "absolute",
    right: 22,
    bottom: 24,
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#16A34A",
    justifyContent: "center",
    alignItems: "center",
  },

  page: {
    padding: 20,
    paddingBottom: 40,
  },

  detailImage: {
    width: "100%",
    height: 230,
    borderRadius: 24,
    marginBottom: 16,
  },

  detailEmptyImage: {
    width: "100%",
    height: 210,
    borderRadius: 24,
    backgroundColor: "#E2E8F0",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
  },

  detailCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 22,
    padding: 18,
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  detailTitle: {
    fontSize: 24,
    fontWeight: "900",
    color: "#0F172A",
    flex: 1,
  },

  detailDescription: {
    color: "#334155",
    lineHeight: 22,
    marginTop: 12,
    marginBottom: 10,
  },

  infoText: {
    color: "#64748B",
    marginTop: 6,
  },

  codeBox: {
    backgroundColor: "#ECFDF5",
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
  },

  codeLabel: {
    color: "#64748B",
    fontSize: 12,
    fontWeight: "700",
  },

  codeValue: {
    color: "#166534",
    fontWeight: "900",
    fontSize: 17,
    marginTop: 3,
  },

  codeHelp: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 5,
    lineHeight: 18,
  },

  solutionBox: {
    backgroundColor: "#F0FDF4",
    borderRadius: 16,
    padding: 14,
    marginTop: 14,
    borderWidth: 1,
    borderColor: "#BBF7D0",
  },

  solutionTitle: {
    color: "#064E3B",
    fontSize: 18,
    fontWeight: "900",
    marginBottom: 6,
  },

  solutionText: {
    color: "#334155",
    lineHeight: 20,
    marginBottom: 10,
  },

  solutionMeta: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 4,
  },

  solutionImage: {
    width: "100%",
    height: 170,
    borderRadius: 16,
    marginTop: 12,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "flex-end",
  },

  modalOverlayCenter: {
    flex: 1,
    backgroundColor: "rgba(15, 23, 42, 0.55)",
    justifyContent: "center",
    padding: 22,
  },

  profileModal: {
    backgroundColor: "#FFFFFF",
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    maxHeight: "92%",
  },

  profileAvatar: {
    width: 86,
    height: 86,
    borderRadius: 28,
    backgroundColor: "#16A34A",
    justifyContent: "center",
    alignItems: "center",
    alignSelf: "center",
    marginBottom: 14,
    overflow: "hidden",
  },

  profileAvatarImage: {
    width: "100%",
    height: "100%",
  },

  profileName: {
    textAlign: "center",
    color: "#064E3B",
    fontSize: 22,
    fontWeight: "900",
  },

  profileEmail: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 4,
    marginBottom: 10,
  },

  profileBio: {
    color: "#334155",
    textAlign: "center",
    lineHeight: 20,
    marginBottom: 16,
  },

  profileReportGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginVertical: 14,
  },

  profileReportCard: {
    width: "47.5%",
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E2E8F0",
  },

  profileReportNumber: {
    fontSize: 22,
    fontWeight: "900",
    color: "#166534",
  },

  profileReportLabel: {
    color: "#64748B",
    fontSize: 12,
    marginTop: 2,
  },

  profileInfoBox: {
    backgroundColor: "#F8FAFC",
    borderRadius: 18,
    padding: 15,
    marginBottom: 12,
  },

  profileInfo: {
    color: "#334155",
    marginBottom: 6,
  },

  changePhotoBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#BBF7D0",
    padding: 18,
    alignItems: "center",
    marginBottom: 16,
  },

  changePhotoImage: {
    width: 110,
    height: 110,
    borderRadius: 24,
    marginBottom: 10,
  },

  changePhotoText: {
    color: "#166534",
    fontWeight: "900",
    marginTop: 8,
  },

  confirmDeleteBox: {
    backgroundColor: "#FFFFFF",
    borderRadius: 26,
    padding: 22,
  },

  deleteIconBox: {
    width: 64,
    height: 64,
    borderRadius: 22,
    backgroundColor: "#FEE2E2",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 14,
  },

  deleteTitle: {
    textAlign: "center",
    fontSize: 22,
    fontWeight: "900",
    color: "#991B1B",
    marginBottom: 8,
  },

  deleteText: {
    textAlign: "center",
    color: "#64748B",
    lineHeight: 20,
    marginBottom: 16,
  },

  deleteReportPreview: {
    backgroundColor: "#F8FAFC",
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    marginBottom: 12,
  },

  deleteReportTitle: {
    color: "#0F172A",
    fontWeight: "900",
    fontSize: 16,
    marginBottom: 5,
  },

  deleteReportDescription: {
    color: "#64748B",
    lineHeight: 19,
  },

  emptyText: {
    textAlign: "center",
    color: "#64748B",
    marginTop: 40,
    fontWeight: "700",
  },
});