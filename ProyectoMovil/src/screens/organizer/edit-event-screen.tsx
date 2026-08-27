import * as ImagePicker from "expo-image-picker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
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
import { StackBackHeader } from "@/components/stack-back-header";
import { useAppColors, useAppTheme } from "@/src/context/theme-context";
import { useToast } from "@/src/context/toast-context";
import { getValidationMessage } from "@/src/services/api-client";
import { getEventById, updateEvent } from "@/src/services/events-service";
import type { EventItem } from "@/src/types";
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

function parseDate(value: string) {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function parseTimePart(timeRange: string, index: 0 | 1) {
  const part = timeRange.split("-")[index]?.trim() ?? "19:00";
  const [hours, minutes] = part.split(":").map(Number);
  const date = new Date();
  date.setHours(hours || 19, minutes || 0, 0, 0);
  return date;
}

export function EditEventScreen() {
  const router = useRouter();
  const colors = useAppColors();
  const { effectiveMode } = useAppTheme();
  const styles = getStyles(colors, effectiveMode);
  const scrollRef = useRef<ScrollView>(null);
  const { showToast } = useToast();
  const params = useLocalSearchParams();
  const id = (params.id as string) ?? "1";
  const [event, setEvent] = useState<EventItem | null>(null);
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
  const [endTime, setEndTime] = useState(new Date());
  const [errors, setErrors] = useState<EventFormErrors>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getEventById(id).then((found) => {
      if (found) {
        setEvent(found);
        setName(found.title);
        setDescription(found.description);
        setCategory(found.category);
        setPrice(String(found.price ?? 0));
        setCapacity(String(found.capacity));
        setCity(found.city);
        setAddress(found.address);
        if (found.latitude != null && found.longitude != null) {
          setLocation({
            latitude: found.latitude,
            longitude: found.longitude,
            address: found.address,
            city: found.city,
          });
        }
        setImageUri(found.image);
        setEventDate(parseDate(found.date));
        setStartTime(parseTimePart(found.time, 0));
        setEndTime(parseTimePart(found.time, 1));
      }
      setLoading(false);
    });
  }, [id]);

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

  const pickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (!result.canceled) {
      setImageUri(result.assets[0].uri);
    }
  };

  const onSave = async () => {
    if (!event) {
      return;
    }

    const sold = event.capacity - event.available;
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
      minCapacity: sold,
    });

    setErrors(nextErrors);

    if (hasFormErrors(nextErrors)) {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
      Alert.alert(
        "Revisa el formulario",
        getFirstErrorMessage(nextErrors) ??
          "Hay campos pendientes por corregir antes de guardar.",
      );
      return;
    }

    const numericPrice = Number(price) || 0;
    const numericCapacity = Math.max(1, Number(capacity) || 1);
    const nextAvailable = Math.max(0, numericCapacity - sold);

    // El encadenamiento opcional se resuelve fuera del `try`: dentro, el
    // compilador de React no puede analizarlo y descarta la pantalla entera.
    const payload = {
      title: name.trim(),
      description: description.trim(),
      category: category.trim(),
      date: formatStorageDate(eventDate),
      time: `${formatDisplayTime(startTime)} - ${formatDisplayTime(endTime)}`,
      city: location?.city.trim() ?? city.trim(),
      address: location?.address.trim() ?? address.trim(),
      latitude: location?.latitude,
      longitude: location?.longitude,
      price: numericPrice,
      capacity: numericCapacity,
      available: nextAvailable,
      image: imageUri ?? DEFAULT_EVENT_IMAGE,
    };

    try {
      await updateEvent(id, payload);
    } catch (error) {
      showToast(
        getValidationMessage(error, "No se pudo guardar el evento."),
        "error",
      );
      return;
    }

    showToast("Cambios guardados correctamente.", "success");
    router.back();
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Cargando...</Text>
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.title}>Evento no encontrado</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
        <StackBackHeader title="Editar evento" />

        {hasFormErrors(errors) ? (
          <View style={styles.summaryBox}>
            <Text style={styles.summaryTitle}>Hay campos por corregir</Text>
            <Text style={styles.summaryText}>
              Revisa los mensajes en rojo antes de guardar los cambios.
            </Text>
          </View>
        ) : null}

        <Pressable onPress={pickImage} style={styles.imageBox}>
          <Image
            source={{ uri: imageUri ?? DEFAULT_EVENT_IMAGE }}
            style={styles.previewImage}
          />
        </Pressable>

        <Text style={styles.label}>Nombre</Text>
        <TextInput
          style={[styles.input, errors.name && styles.inputError]}
          value={name}
          onChangeText={(text) => {
            setName(text);
            clearError("name");
          }}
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
        <View style={errors.location ? styles.sectionError : undefined}>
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

        <Pressable style={styles.saveButton} onPress={onSave}>
          <Text style={styles.saveText}>Guardar cambios</Text>
        </Pressable>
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
    content: { paddingHorizontal: 20, paddingBottom: 32 },
    title: {
      color: colors.heading,
      fontSize: 22,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginBottom: 12,
      padding: 20,
    },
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
      borderRadius: 16,
      overflow: "hidden",
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    previewImage: { width: "100%", height: 160 },
    label: { color: colors.heading, fontWeight: "700", fontFamily: Fuente.negrita, marginBottom: 6 },
    sectionLabel: {
      color: colors.heading,
      fontSize: 15,
      fontWeight: "800", fontFamily: Fuente.extra,
      marginBottom: 10,
    },
    input: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      marginBottom: 4,
      color: colors.text,
    },
    inputError: {
      borderColor: colors.danger,
      backgroundColor: colors.dangerSoft,
    },
    textArea: { minHeight: 120, textAlignVertical: "top" },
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
      borderWidth: 1,
      borderRadius: 16,
      marginBottom: 8,
    },
    row: { flexDirection: "row", gap: 10 },
    half: { flex: 1 },
    saveButton: {
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 14,
      alignItems: "center",
      marginTop: 8,
    },
    saveText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra },
  });
