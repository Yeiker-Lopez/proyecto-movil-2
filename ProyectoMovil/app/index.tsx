import { Redirect } from "expo-router";

export default function IndexRoute() {
  // Open the app at the public home tabs by default
  return <Redirect href="/(tabs)" />;
}
