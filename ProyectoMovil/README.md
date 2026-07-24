# EventosManta — App móvil

Cliente React Native (Expo) para la plataforma EventosManta.

Documentación general del proyecto (instalación completa, usuarios de prueba, arquitectura): **[README principal](../README.md)**

---

## Inicio rápido

```bash
npm install
copy .env.example .env
npx expo start -c
```

Configura `EXPO_PUBLIC_API_URL` en `.env` apuntando al backend Laravel.

---

## Estructura relevante

```
app/              # Rutas (Expo Router)
src/screens/      # Pantallas cliente y organizador
src/services/     # Cliente API (events, tickets, auth…)
src/context/      # Auth, tema, toasts
components/       # UI reutilizable
```

---

## Roles en la app

- **Cliente:** inicio, búsqueda, favoritos, compras, entradas QR, reseñas, perfil
- **Organizador:** dashboard, crear/editar eventos, escaneo QR, estadísticas

---

## Requisitos

Backend en ejecución → ver [`EventosManta-API`](../EventosManta-API/README.md)
