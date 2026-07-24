import { Redirect } from "expo-router";

import { useAuth } from "@/src/context/auth-context";
import { CreateEventScreen } from "@/src/screens/organizer/create-event-screen";

export default function CreateEventRoute() {
  const { user } = useAuth();

  if (!user) {
    return <Redirect href="/login" />;
  }

  return <CreateEventScreen variant="client" />;
}
