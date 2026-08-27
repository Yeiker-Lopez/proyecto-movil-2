import * as Location from "expo-location";
import React, { useMemo, useState } from "react";
import { Alert, Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { MANTA_DEFAULT } from "@/src/utils/maps";
import { Fuente } from "@/constants/theme";

type NativeMapComponent = React.ComponentType<any>;

export interface EventLocationValue {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
}

interface EventLocationPickerProps {
  value: EventLocationValue | null;
  onChange: (value: EventLocationValue) => void;
}

export function EventLocationPicker({ value, onChange }: EventLocationPickerProps) {
  const colors = useAppColors();
  const styles = useMemo(() => getStyles(colors), [colors]);
  const [loading, setLoading] = useState(false);
  const [MapViewComponent, setMapViewComponent] = React.useState<NativeMapComponent | null>(null);
  const [MarkerComponent, setMarkerComponent] = React.useState<NativeMapComponent | null>(null);

  React.useEffect(() => {
    if (Platform.OS === "web") {
      setMapViewComponent(null);
      setMarkerComponent(null);
      return;
    }

    let active = true;

    import("react-native-maps")
      .then((module) => {
        if (!active) return;
        setMapViewComponent(() => module.default as NativeMapComponent);
        setMarkerComponent(() => module.Marker as NativeMapComponent);
      })
      .catch(() => {
        if (active) {
          setMapViewComponent(null);
          setMarkerComponent(null);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const region = {
    latitude: value?.latitude ?? MANTA_DEFAULT.latitude,
    longitude: value?.longitude ?? MANTA_DEFAULT.longitude,
    latitudeDelta: MANTA_DEFAULT.latitudeDelta,
    longitudeDelta: MANTA_DEFAULT.longitudeDelta,
  };

  const updateFromCoords = async (latitude: number, longitude: number) => {
    let address = value?.address ?? "";
    let city = value?.city ?? "Manta";
    try {
      const places = await Location.reverseGeocodeAsync({ latitude, longitude });
      const place = places[0];
      if (place) {
        address = [place.street, place.name, place.district]
          .filter(Boolean)
          .join(", ");
        city = place.city ?? place.subregion ?? "Manta";
      }
    } catch {
      address = address || `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    }
    onChange({ latitude, longitude, address, city });
  };

  const useCurrentLocation = async () => {
    setLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permiso requerido", "Activa la ubicación para marcar el evento.");
        return;
      }
      const position = await Location.getCurrentPositionAsync({});
      await updateFromCoords(position.coords.latitude, position.coords.longitude);
    } finally {
      setLoading(false);
    }
  };

  if (Platform.OS === "web" || !MapViewComponent || !MarkerComponent) {
    return (
      <View style={styles.container}>
        <View style={styles.actions}>
          <Pressable style={styles.actionButton} onPress={useCurrentLocation} disabled={loading}>
            <Text style={styles.actionText}>
              {loading ? "Obteniendo..." : "Usar mi ubicación"}
            </Text>
          </Pressable>
        </View>

        <View style={styles.map}>
          <Text style={styles.hint}>
            El mapa se mostrará en la app móvil. En la web puedes usar la ubicación manualmente.
          </Text>
        </View>

        <Text style={styles.hint}>
          Toca el mapa o arrastra el pin para ubicar el evento con precisión.
        </Text>
        {value ? (
          <Text style={styles.address}>
            {value.address} • {value.city}
          </Text>
        ) : null}
      </View>
    );
  }

  const MapView = MapViewComponent;
  const Marker = MarkerComponent;

  return (
    <View style={styles.container}>
      <View style={styles.actions}>
        <Pressable style={styles.actionButton} onPress={useCurrentLocation} disabled={loading}>
          <Text style={styles.actionText}>
            {loading ? "Obteniendo..." : "Usar mi ubicación"}
          </Text>
        </Pressable>
      </View>

      <MapView
        style={styles.map}
        region={region}
        onPress={(event: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) =>
          updateFromCoords(
            event.nativeEvent.coordinate.latitude,
            event.nativeEvent.coordinate.longitude,
          )
        }
      >
        {value ? (
          <Marker
            coordinate={{ latitude: value.latitude, longitude: value.longitude }}
            draggable
            onDragEnd={(event: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) =>
              updateFromCoords(
                event.nativeEvent.coordinate.latitude,
                event.nativeEvent.coordinate.longitude,
              )
            }
          />
        ) : null}
      </MapView>

      <Text style={styles.hint}>
        Toca el mapa o arrastra el pin para ubicar el evento con precisión.
      </Text>
      {value ? (
        <Text style={styles.address}>
          {value.address} • {value.city}
        </Text>
      ) : null}
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { marginBottom: 12 },
    actions: { marginBottom: 10 },
    actionButton: {
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderWidth: 1,
      borderRadius: 12,
      paddingVertical: 12,
      alignItems: "center",
    },
    actionText: { color: colors.accent, fontWeight: "700", fontFamily: Fuente.negrita },
    map: {
      height: 200,
      borderRadius: 16,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    hint: {
      color: colors.secondaryText,
      fontSize: 12,
      marginTop: 8,
      lineHeight: 18,
    },
    address: {
      color: colors.heading,
      fontSize: 13,
      fontWeight: "600", fontFamily: Fuente.semi,
      marginTop: 6,
    },
  });
