import React, { useMemo } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useAppColors } from "@/src/context/theme-context";
import { openInGoogleMaps } from "@/src/utils/maps";
import type { EventItem } from "@/src/types";
import { Fuente } from "@/constants/theme";

interface EventMapPreviewProps {
  event: EventItem;
}

type NativeMapComponent = React.ComponentType<any>;

export function EventMapPreview({ event }: EventMapPreviewProps) {
  const colors = useAppColors();
  const styles = useMemo(() => getStyles(colors), [colors]);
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

  if (event.latitude == null || event.longitude == null) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.infoTitle}>Ubicación</Text>
        <Text style={styles.infoValue}>{event.address}</Text>
        <Pressable
          style={styles.mapsButton}
          onPress={() => openInGoogleMaps(undefined, undefined, event.address)}
        >
          <Text style={styles.mapsButtonText}>Abrir en Google Maps</Text>
        </Pressable>
      </View>
    );
  }

  if (Platform.OS === "web" || !MapViewComponent || !MarkerComponent) {
    return (
      <View style={styles.fallback}>
        <Text style={styles.infoTitle}>Ubicación</Text>
        <Text style={styles.infoValue}>
          {event.address} • {event.city}
        </Text>
        <Pressable
          style={styles.mapsButton}
          onPress={() =>
            openInGoogleMaps(event.latitude, event.longitude, event.address)
          }
        >
          <Text style={styles.mapsButtonText}>Cómo llegar · Google Maps</Text>
        </Pressable>
      </View>
    );
  }

  const MapView = MapViewComponent;
  const Marker = MarkerComponent;

  return (
    <View style={styles.container}>
      <Text style={styles.infoTitle}>Ubicación</Text>
      <Text style={styles.infoValue}>
        {event.address} • {event.city}
      </Text>
      <MapView
        style={styles.map}
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        region={{
          latitude: event.latitude,
          longitude: event.longitude,
          latitudeDelta: 0.01,
          longitudeDelta: 0.01,
        }}
      >
        <Marker
          coordinate={{ latitude: event.latitude, longitude: event.longitude }}
          title={event.title}
          description={event.address}
        />
      </MapView>
      <Pressable
        style={styles.mapsButton}
        onPress={() =>
          openInGoogleMaps(event.latitude, event.longitude, event.address)
        }
      >
        <Text style={styles.mapsButtonText}>Cómo llegar · Google Maps</Text>
      </Pressable>
    </View>
  );
}

const getStyles = (
  colors: typeof import("@/constants/theme").AppThemeColors.light,
) =>
  StyleSheet.create({
    container: { marginTop: 12 },
    fallback: {
      backgroundColor: colors.background,
      borderRadius: 14,
      marginTop: 12,
      padding: 14,
    },
    infoTitle: { color: colors.heading, fontSize: 14, fontWeight: "700", fontFamily: Fuente.negrita },
    infoValue: { color: colors.secondaryText, fontSize: 13, marginTop: 4 },
    map: {
      height: 160,
      borderRadius: 14,
      marginTop: 10,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    mapsButton: {
      marginTop: 10,
      backgroundColor: colors.accent,
      borderRadius: 999,
      paddingVertical: 12,
      alignItems: "center",
    },
    mapsButtonText: { color: "#fff", fontWeight: "800", fontFamily: Fuente.extra, fontSize: 14 },
  });
