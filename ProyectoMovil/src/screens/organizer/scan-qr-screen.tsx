import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useRef, useState } from "react";
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { OrganizerHeroHeader } from "@/components/organizer-hero-header";
import { useAppColors } from "@/src/context/theme-context";
import {
  getScanHistory,
  validateAndScanTicket,
  type ScanHistoryItem,
} from "@/src/services/organizer-service";
import { Fuente } from "@/constants/theme";

type ResultState = {
  status: "valid" | "used" | "not_found" | "forbidden";
  message: string;
  eventTitle?: string;
  holder?: string;
  zone?: string;
} | null;

function getStatusIcon(status: NonNullable<ResultState>["status"]) {
  if (status === "valid") return "✓";
  if (status === "used") return "✗";
  return "!";
}

function getHistoryLabel(item: ScanHistoryItem) {
  if (item.message) {
    return item.message;
  }

  if (item.status === "valid") {
    return "Acceso permitido";
  }

  if (item.status === "used") {
    return "Entrada ya utilizada";
  }

  if (item.status === "forbidden") {
    return "No pertenece a tus eventos";
  }

  return "Código no encontrado";
}

export function ScanQrScreen() {
  const params = useLocalSearchParams();
  const eventTitle = (params.title as string) || "Evento";
  const colors = useAppColors();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [permission, requestPermission] = useCameraPermissions();
  const [result, setResult] = useState<ResultState>(null);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [scanning, setScanning] = useState(true);
  const scanLock = useRef(false);
  // `useState` con inicializador perezoso, no `useRef(...).current`: leer
  // `.current` durante el render deja la pantalla fuera del compilador de
  // React. El valor se crea una sola vez y su identidad no cambia.
  const [scanLine] = useState(() => new Animated.Value(0));

  const loadHistory = useCallback(async () => {
    setHistory(await getScanHistory());
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
      setScanning(true);
      scanLock.current = false;
    }, [loadHistory]),
  );

  useFocusEffect(
    useCallback(() => {
      const animation = Animated.loop(
        Animated.sequence([
          Animated.timing(scanLine, {
            toValue: 1,
            duration: 1600,
            useNativeDriver: true,
          }),
          Animated.timing(scanLine, {
            toValue: 0,
            duration: 1600,
            useNativeDriver: true,
          }),
        ]),
      );
      animation.start();
      return () => animation.stop();
    }, [scanLine]),
  );

  const handleScan = async (code: string) => {
    if (scanLock.current || !code) {
      return;
    }
    scanLock.current = true;
    setScanning(false);

    const { status, message, eventTitle, holder, zone } =
      await validateAndScanTicket(code);

    setResult({
      status,
      message,
      eventTitle,
      holder,
      zone,
    });

    if (status === "valid") {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    await loadHistory();

    setTimeout(() => {
      scanLock.current = false;
      setScanning(true);
      setResult(null);
    }, 2500);
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.loadingText}>Cargando cámara...</Text>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.container} edges={["top"]}>
        <OrganizerHeroHeader
          greeting="Validación de entradas"
          title="Escanear QR"
          description={eventTitle}
        />
        <View style={styles.permissionBox}>
          <Text style={styles.permissionText}>
            Necesitamos permiso de cámara para escanear códigos QR.
          </Text>
          <Pressable style={styles.permissionButton} onPress={requestPermission}>
            <Text style={styles.permissionButtonText}>Permitir cámara</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const resultStyles =
    result?.status === "valid"
      ? styles.resultValid
      : result?.status === "used"
        ? styles.resultUsed
        : styles.resultMissing;

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView contentContainerStyle={styles.content}>
        <OrganizerHeroHeader
          greeting="Validación de entradas"
          title="Escanear QR"
          description={eventTitle}
        />

        <Pressable
          style={styles.backToEventsButton}
          onPress={() => router.replace("/(tabs)")}
        >
          <Text style={styles.backToEventsText}>← Volver a explorar eventos</Text>
        </Pressable>

        <View style={styles.cameraWrap}>
          {scanning ? (
            <CameraView
              style={styles.camera}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={
                scanning ? ({ data }) => void handleScan(data) : undefined
              }
            />
          ) : (
            <View style={[styles.camera, styles.cameraPaused]}>
              <Text style={styles.pausedText}>Procesando...</Text>
            </View>
          )}

          <View style={styles.frameOverlay}>
            <Animated.View
              style={[
                styles.scanLine,
                {
                  transform: [
                    {
                      translateY: scanLine.interpolate({
                        inputRange: [0, 1],
                        outputRange: [20, 180],
                      }),
                    },
                  ],
                },
              ]}
            />
          </View>
        </View>

        {result && (
          <View style={[styles.resultBox, resultStyles]}>
            <Text style={styles.resultTitle}>
              {getStatusIcon(result.status)} {result.message}
            </Text>
            {result.eventTitle ? (
              <Text style={styles.resultMeta}>Evento: {result.eventTitle}</Text>
            ) : null}
            {result.holder ? (
              <Text style={styles.resultMeta}>
                Titular: {result.holder}
                {result.zone ? ` • Zona ${result.zone}` : ""}
              </Text>
            ) : null}
          </View>
        )}

        <View style={styles.historyBox}>
          <Text style={styles.historyTitle}>Últimas validaciones</Text>
          {history.length === 0 && (
            <Text style={styles.historyItem}>Sin validaciones recientes.</Text>
          )}
          {history.map((item) => (
            <Text key={item.id} style={styles.historyItem}>
              {getStatusIcon(item.status)} {item.code}
              {"\n"}
              {getHistoryLabel(item)}
              {item.eventTitle ? ` • ${item.eventTitle}` : ""}
            </Text>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
    content: { paddingBottom: 32 },
  loadingText: { padding: 20, color: colors.heading },
  cameraWrap: {
    borderRadius: 24,
    overflow: "hidden",
    borderWidth: 2,
    borderColor: colors.accent,
    height: 260,
    position: "relative",
    marginHorizontal: 20,
    marginTop: 8,
  },
  camera: { flex: 1 },
  backToEventsButton: {
    alignSelf: "flex-start",
    marginHorizontal: 20,
    marginTop: 8,
    paddingVertical: 6,
  },
  backToEventsText: { color: colors.primaryStrong, fontSize: 14, fontWeight: "700", fontFamily: Fuente.negrita },
  cameraPaused: {
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#111",
  },
  pausedText: { color: "#fff" },
  frameOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 2,
    borderColor: "rgba(255,255,255,0.35)",
    margin: 24,
    borderRadius: 18,
  },
  scanLine: {
    height: 2,
    backgroundColor: colors.accent,
    marginHorizontal: 12,
  },
  resultBox: {
    borderRadius: 16,
    marginTop: 16,
    marginHorizontal: 20,
    padding: 16,
  },
  resultValid: { backgroundColor: "#e8f6ee" },
  resultUsed: { backgroundColor: "#fdecea" },
  resultMissing: { backgroundColor: "#fff8e6" },
  resultTitle: { color: colors.heading, fontWeight: "800", fontFamily: Fuente.extra, fontSize: 15 },
  resultMeta: { color: colors.secondaryText, marginTop: 6, fontSize: 13 },
  historyBox: {
    backgroundColor: colors.surface,
    borderRadius: 16,
    marginTop: 18,
    marginHorizontal: 20,
    padding: 16,
  },
  historyTitle: {
    color: colors.heading,
    fontSize: 16,
    fontWeight: "700", fontFamily: Fuente.negrita,
    marginBottom: 8,
  },
  historyItem: { color: colors.secondaryText, fontSize: 13, marginBottom: 6 },
  permissionBox: { padding: 20 },
  permissionText: { color: colors.secondaryText, marginVertical: 16 },
  permissionButton: {
    backgroundColor: colors.accent,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
  },
  permissionButtonText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
  });
