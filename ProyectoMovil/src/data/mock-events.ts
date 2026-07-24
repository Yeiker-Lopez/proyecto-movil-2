import type { EventItem } from "@/src/types";

export type { EventItem };

export const mockEvents: EventItem[] = [
  {
    id: "1",
    title: "Festival de Jazz en la Playa",
    category: "Música",
    date: "2026-07-18",
    time: "19:00 - 23:00",
    city: "Manta",
    address: "Malecón de Manta",
    latitude: -0.9496,
    longitude: -80.7297,
    price: 12,
    capacity: 300,
    available: 145,
    image:
      "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?auto=format&fit=crop&w=900&q=80",
    organizer: "Manta Music Lab",
    description:
      "Una noche de jazz, gastronomía y música en vivo frente al mar.",
    featured: true,
  },
  {
    id: "2",
    title: "Expo Arte Urbano",
    category: "Arte",
    date: "2026-07-22",
    time: "16:00 - 20:00",
    city: "Manta",
    address: "Centro Cultural",
    latitude: -0.953,
    longitude: -80.724,
    price: 0,
    capacity: 200,
    available: 88,
    image:
      "https://images.unsplash.com/photo-1517048676732-d65bc937f952?auto=format&fit=crop&w=900&q=80",
    organizer: "Cultura Manta",
    description: "Exposición de arte urbano, muralismo y talleres creativos.",
    featured: true,
  },
  {
    id: "3",
    title: "Torneo de Beach Volley",
    category: "Deporte",
    date: "2026-07-25",
    time: "09:00 - 14:00",
    city: "Manta",
    address: "Playas de Tarqui",
    latitude: -0.978,
    longitude: -80.683,
    price: 5,
    capacity: 120,
    available: 42,
    image:
      "https://images.unsplash.com/photo-1517649763962-0c623066013b?auto=format&fit=crop&w=900&q=80",
    organizer: "Sport Manta",
    description: "Competencia abierta para equipos locales y visitantes.",
  },
  {
    id: "4",
    title: "Feria Gastronómica Local",
    category: "Gastronomía",
    date: "2026-08-02",
    time: "12:00 - 21:00",
    city: "Manta",
    address: "Parque Central",
    latitude: -0.96212,
    longitude: -80.71289,
    price: 3,
    capacity: 250,
    available: 120,
    image:
      "https://images.unsplash.com/photo-1559339352-11d035aa65de?auto=format&fit=crop&w=900&q=80",
    organizer: "Sabor Manta",
    description: "Degustación de platos típicos y cocina internacional.",
  },
  {
    id: "5",
    title: "Taller de Emprendimiento",
    category: "Educación",
    date: "2026-08-10",
    time: "10:00 - 13:00",
    city: "Manta",
    address: "Universidad Laica",
    latitude: -0.967,
    longitude: -80.708,
    price: 0,
    capacity: 80,
    available: 20,
    image:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80",
    organizer: "EduManta",
    description: "Taller para impulsar ideas de negocio y networking.",
  },
];
