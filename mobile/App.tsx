import { useState } from "react";
import { Button, FlatList, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useAccountTasks } from "./shared/useAccountTasks";

export default function App() {
  const account = useAccountTasks(process.env.EXPO_PUBLIC_SUPABASE_URL ?? "", process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "", randomUUID);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  return <SafeAreaView style={s.frame}><View style={s.body}>
    <Text style={s.heading}>ENMA</Text><Text style={s.text}>Account tasks</Text>
    {account.error ? <Text accessibilityRole="alert" style={s.text}>{account.error}</Text> : null}
    {account.signedIn ? <>
      <TextInput accessibilityLabel="Task title" placeholder="Task title" placeholderTextColor="#999" style={s.input} value={title} onChangeText={setTitle} />
      <Button title="Add task" disabled={account.busy || !title.trim()} onPress={async () => { if (await account.add(title)) setTitle(""); }} />
      <FlatList data={account.tasks} keyExtractor={item => item.id} onRefresh={account.refresh} refreshing={account.busy} renderItem={({ item }) =>
        <Button disabled={account.busy} title={(item.payload.done ? "✓ " : "○ ") + item.payload.title} onPress={() => account.toggle(item)} />} />
      <Button title="Refresh" disabled={account.busy} onPress={account.refresh} />
      <Button title="Sign out" disabled={account.busy} onPress={account.signOut} />
    </> : <>
      <TextInput accessibilityLabel="Email" placeholder="Email" placeholderTextColor="#999" style={s.input} value={email} keyboardType="email-address" autoCapitalize="none" onChangeText={setEmail} />
      <TextInput accessibilityLabel="Password" placeholder="Password" placeholderTextColor="#999" style={s.input} value={password} secureTextEntry onChangeText={setPassword} />
      <Button title="Sign in" disabled={account.busy || !email || !password} onPress={async () => { await account.signIn(email,password); setPassword(""); }} />
    </>}
  </View></SafeAreaView>;
}
const s = StyleSheet.create({
  frame: { flex: 1, backgroundColor: "#121212" }, body: { flex: 1, padding: 24, gap: 14 },
  heading: { color: "white", fontSize: 36, fontWeight: "600" }, text: { color: "#ddd", fontSize: 18 },
  input: { color: "white", borderColor: "#555", borderWidth: 1, borderRadius: 12, padding: 12 },
});
