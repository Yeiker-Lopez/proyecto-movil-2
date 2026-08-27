import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { CategoryPicker } from "@/components/category-picker";
import { EventDateTimeField } from "@/components/event-datetime-field";
import { FormFieldError } from "@/components/form-field-error";
import {
  EventLocationPicker,
  type EventLocationValue,
} from "@/components/event-location-picker";
import { OrganizerHeroHeader } from "@/components/organizer-hero-header";
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useAuth } from "@/src/context/auth-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import { createEvent } from "@/src/services/events-service";
import {
  DEFAULT_EVENT_IMAGE,
  formatDisplayTime,
  formatStorageDate,
} from "@/src/utils/event-helpers";
import {
  type EventFormErrors,
  getFirstErrorMessage,
  hasFormErrors,
  validateEventForm,
} from "@/src/utils/event-form-validation";
import { Fuente } from "@/constants/theme";

export type CreateEventScreenProps = {
  variant?: "client" | "organizador";
};

export function CreateEventScreen({ variant = "organizador" }: CreateEventScreenProps) {
  const router = useRouter();
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = getStyles(colors, effectiveMode);
  const scrollRef = useRef<ScrollView>(null);
  const { user } = useAuth();
  const { showToast } = useToast();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Música");
  const [price, setPrice] = useState("0");
  const [capacity, setCapacity] = useState("100");
  const [city, setCity] = useState("Manta");
  const [address, setAddress] = useState("");
  const [location, setLocation] = useState<EventLocationValue | null>(null);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [eventDate, setEventDate] = useState(new Date());
  const [startTime, setStartTime] = useState(new Date());
  const [endTime, setEndTime] = useState(new Date(Date.now() + 2 * 60 * 60 * 1000));
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [saving, setSaving] = useState(false);

  const clearError = (key: keyof EventFormErrors) => {
    setErrors((current) => {
      if (!current[key]) {
        return current;
      }
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const pickImage = async (source: "library" | "camera") => {
    const permission =
      source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert("Permiso requerido", "Necesitamos acceso para seleccionar imágenes.");
      return;
    }

    const result =
      source === "camera"
        ? await ImagePicker.launchCameraAsync({ quality: 0.8 })
        : await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });

    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const onPublish = async () => {
    if (!user) {
      Alert.alert("Sesión requerida", "Inicia sesión para publicar un evento.");
      return;
    }

    const nextErrors = validateEventForm({
      name,
      description,
      category,
      eventDate,
      startTime,
      endTime,
      location,
      city,
      address,
      price,
      capacity,
    });

    setErrors(nextErrors);

    if (hasFormErrors(nextErrors)) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      Alert.alert(
        "Revisa el formulario",
        getFirstErrorMessage(nextErrors) ??
          "Hay campos pendientes por corregir antes de publicar.",
      );
      return;
    }

    const numericPrice = Number(price) || 0;
    const numericCapacity = Math.max(1, Number(capacity) || 1);

    // Los operadores lógicos se resuelven fuera del `try`: dentro, el
    // compilador de React no puede analizarlos y descarta la pantalla entera.
    const nuevoEvento = {
      title: name.trim(),
      description: description.trim(),
      category: category.trim(),
      date: formatStorageDate(eventDate),
      time: `${formatDisplayTime(startTime)} - ${formatDisplayTime(endTime)}`,
      city: location!.city.trim() || city.trim() || "Manta",
      address: location!.address.trim() || address.trim(),
      latitude: location!.latitude,
      longitude: location!.longitude,
      price: numericPrice,
      capacity: numericCapacity,
      available: numericCapacity,
      image: imageUri ?? DEFAULT_EVENT_IMAGE,
      organizer: user.name,
      createdBy: user.id,
      featured: false,
    };

    setSaving(true);

    try {
      await createEvent(nuevoEvento);
    } catch (error) {
      setSaving(false);
      showToast(
        getValidationMessage(error, "No se pudo publicar el evento."),
        "error",
      );
      return;
    }

    setSaving(false);
    showToast(`"${name.trim()}" ya está visible en la app.`, "success");
    router.replace(variant === "client" ? "/(tabs)" : "/organizer/dashboard");
  };

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        {variant === "client" ? <StackBackHeader title="Publicar evento" /> : null}
        {variant === "organizador" ? (
          <OrganizerHeroHeader
            greeting={`Hola, ${user?.name ?? "Organizador"}`}
            title="Publicar evento"
            description="Completa la información y comparte tu evento con Manta."
          />
        ) : (
          <View style={styles.clientIntro}>
            <Text style={styles.clientIntroText}>
              Completa la información de tu evento. Solo se publican fechas futuras.
            </Text>
          </View>
        )}

        <View style={styles.form}>
          {hasFormErrors(errors) ? (
            <View style={styles.summaryBox}>
              <Text style={styles.summaryTitle}>Hay campos por corregir</Text>
              <Text style={styles.summaryText}>
                Revisa los mensajes en rojo antes de publicar tu evento.
              </Text>
            </View>
          ) : null}

          <Pressable onPress={() => pickImage("library")} style={styles.imageBox}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.previewImage} />
            ) : (
              <>
                <Text style={styles.imageText}>Subir imagen</Text>
                <Text style={styles.imageHint}>Galería o cámara</Text>
              </>
            )}
          </Pressable>

          <View style={styles.imageActions}>
            <Pressable style={styles.smallButton} onPress={() => pickImage("library")}>
              <Text style={styles.smallButtonText}>Galería</Text>
            </Pressable>
            <Pressable style={styles.smallButton} onPress={() => pickImage("camera")}>
              <Text style={styles.smallButtonText}>Cámara</Text>
            </Pressable>
          </View>

          <Text style={styles.label}>Nombre</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError]}
            value={name}
            onChangeText={(text) => {
              setName(text);
              clearError("name");
            }}
            placeholder="Ej. Festival de jazz en la playa"
            placeholderTextColor={colors.secondaryText}
          />
          <FormFieldError message={errors.name} />

          <Text style={styles.label}>Descripción</Text>
          <TextInput
            style={[styles.input, styles.textArea, errors.description && styles.inputError]}
            value={description}
            onChangeText={(text) => {
              setDescription(text);
              clearError("description");
            }}
            multiline
            placeholder="Cuéntanos qué vivirán los asistentes"
            placeholderTextColor={colors.secondaryText}
          />
          <FormFieldError message={errors.description} />

          <CategoryPicker
            value={category}
            onChange={(value) => {
              setCategory(value);
              clearError("category");
            }}
            error={errors.category}
          />

          <View style={[styles.dateSection, errors.schedule && styles.sectionError]}>
            <Text style={styles.sectionLabel}>Fecha y horario</Text>
            <EventDateTimeField
              label="Fecha del evento"
              mode="date"
              value={eventDate}
              onChange={(date) => {
                setEventDate(date);
                clearError("eventDate");
                clearError("schedule");
              }}
              minimumDate={new Date()}
              error={errors.eventDate}
            />
            <View style={styles.row}>
              <View style={styles.half}>
                <EventDateTimeField
                  label="Hora inicio"
                  mode="time"
                  value={startTime}
                  onChange={(date) => {
                    setStartTime(date);
                    clearError("schedule");
                  }}
                />
              </View>
              <View style={styles.half}>
                <EventDateTimeField
                  label="Hora fin"
                  mode="time"
                  value={endTime}
                  onChange={(date) => {
                    setEndTime(date);
                    clearError("schedule");
                  }}
                />
              </View>
            </View>
            <FormFieldError message={errors.schedule} />
          </View>

          <Text style={styles.label}>Ubicación en mapa</Text>
          <View style={[errors.location && styles.sectionError]}>
            <EventLocationPicker
              value={location}
              onChange={(next) => {
                setLocation(next);
                setCity(next.city);
                setAddress(next.address);
                clearError("location");
                clearError("city");
                clearError("address");
              }}
            />
          </View>
          <FormFieldError message={errors.location} />

          <Text style={styles.label}>Ciudad</Text>
          <TextInput
            style={[styles.input, errors.city && styles.inputError]}
            value={city}
            onChangeText={(text) => {
              setCity(text);
              clearError("city");
            }}
          />
          <FormFieldError message={errors.city} />

          <Text style={styles.label}>Dirección</Text>
          <TextInput
            style={[styles.input, errors.address && styles.inputError]}
            value={address}
            onChangeText={(text) => {
              setAddress(text);
              clearError("address");
            }}
          />
          <FormFieldError message={errors.address} />

          <Text style={styles.label}>Precio ($)</Text>
          <TextInput
            style={[styles.input, errors.price && styles.inputError]}
            value={price}
            onChangeText={(text) => {
              setPrice(text);
              clearError("price");
            }}
            keyboardType="numeric"
            placeholder="0 = gratis"
            placeholderTextColor={colors.secondaryText}
          />
          <FormFieldError message={errors.price} />

          <Text style={styles.label}>Capacidad máxima</Text>
          <TextInput
            style={[styles.input, errors.capacity && styles.inputError]}
            value={capacity}
            onChangeText={(text) => {
              setCapacity(text);
              clearError("capacity");
            }}
            keyboardType="numeric"
          />
          <FormFieldError message={errors.capacity} />

          <Pressable style={styles.publishButton} onPress={onPublish} disabled={saving}>
            <Text style={styles.publishText}>
              {saving ? "Publicando..." : "Publicar Evento"}
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
  mode: "light" | "dark",
) =>
  StyleSheet.create({
    container: { flex: 1, backgroundColor: "transparent", },
    content: { paddingBottom: 100 },
    clientIntro: { paddingHorizontal: 20, paddingBottom: 8 },
    clientIntroText: {
      color: colors.secondaryText,
      fontSize: 14,
      lineHeight: 20,
    },
    form: { paddingHorizontal: 20, paddingTop: 8 },
    summaryBox: {
      backgroundColor: colors.dangerSoft,
      borderColor: colors.danger,
      borderWidth: 1,
      borderRadius: 14,
      padding: 14,
      marginBottom: 14,
    },
    summaryTitle: { color: colors.danger, fontWeight: "800", fontFamily: Fuente.extra, fontSize: 14 },
    summaryText: { color: colors.heading, fontSize: 12, marginTop: 4, lineHeight: 18 },
    imageBox: {
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      marginBottom: 10,
      minHeight: 140,
      overflow: "hidden",
    },
    previewImage: { width: "100%", height: 180 },
    imageText: { color: colors.accent, fontSize: 16, fontWeight: "700", fontFamily: Fuente.negrita },
    imageHint: { color: colors.secondaryText, fontSize: 12, marginTop: 4 },
    imageActions: { flexDirection: "row", gap: 10, marginBottom: 16 },
    smallButton: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
    },
    smallButtonText: { color: colors.heading, fontWeight: "600", fontFamily: Fuente.semi },
    label: {
      color: colors.heading,
      fontSize: 14,
      fontWeight: "700", fontFamily: Fuente.negrita,
      marginBottom: 6,
      marginTop: 4,
    },
    sectionLabel: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginBottom: 10,
    },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 12,
      borderWidth: 1,
      marginBottom: 4,
      paddingHorizontal: 14,
      paddingVertical: 12,
      color: colors.text,
    },
    inputError: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerSoft,
    },
    textArea: { minHeight: 100, textAlignVertical: "top" },
    dateSection: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: 16,
      borderWidth: 1,
      marginBottom: 12,
      padding: 12,
    },
    sectionError: {
      borderColor: colors.danger,
    },
    row: { flexDirection: "row", gap: 10 },
    half: { flex: 1 },
    publishButton: {
      alignItems: "center",
      backgroundColor: colors.accent,
      borderRadius: 999,
      marginTop: 18,
      paddingVertical: 14,
    },
    publishText: { color: "#fff", fontSize: 16, fontWeight: "700", fontFamily: Fuente.negrita },
  });
