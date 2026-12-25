import { useEffect, useState } from "react";
import { Alert, Image, Pressable, FlatList, SafeAreaView, StyleSheet, Text, TextInput, View } from "react-native";
import { randomUUID } from "expo-crypto";
import { useAccountTasks } from "./shared/useAccountTasks";

function Action({ title, disabled, onPress }: { title: string; disabled?: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => [s.action, { opacity: disabled ? 0.45 : pressed ? 0.7 : 1 }]}>
    <Text style={s.actionText}>{title}</Text>
  </Pressable>;
}

export default function App() {
  const account = useAccountTasks(process.env.EXPO_PUBLIC_SUPABASE_URL ?? "", process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "", randomUUID);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  useEffect(() => {
    if (!account.signedIn) setTitle("");
  }, [account.signedIn]);
  return <SafeAreaView style={s.frame}><View style={s.body}>
    <View style={{flexDirection:"row",alignItems:"center",gap:8}}><Image source={require("./assets/icon.png")} style={{width:38,height:38,borderRadius:9}} /><Text style={s.heading}>ENMA</Text></View><Text accessibilityRole="header" style={s.title}>Account tasks</Text>
    {account.error ? <Text accessibilityRole="alert" style={s.error}>{account.error}</Text> : null}
    {account.signedIn ? <>
      <TextInput editable={!account.busy} accessibilityLabel="Task title" placeholder="Task title" placeholderTextColor="#999" style={s.input} value={title} onChangeText={setTitle} />
      <Action title="Add task" disabled={account.busy || !title.trim()} onPress={async () => { if (await account.add(title)) setTitle(""); }} />
      <FlatList data={account.tasks} keyExtractor={item => item.id} onRefresh={account.refresh} refreshing={account.busy} renderItem={({ item }) =>
        <View style={{ gap: 4, marginBottom: 12 }}><Action disabled={account.busy} title={(item.payload.done ? "✓ " : "○ ") + item.payload.title} onPress={() => account.toggle(item)} />
          <Action disabled={account.busy} title="Delete" onPress={() => Alert.alert("Delete task on all devices?", item.payload.title, [
            { text: "Cancel", style: "cancel" },
            { text: "Delete", style: "destructive", onPress: () => { void account.remove(item); } },
          ])} />
        </View>} />
      <Action title="Refresh" disabled={account.busy} onPress={account.refresh} />
      <Action title="Sign out" disabled={account.busy} onPress={account.signOut} />
    </> : <>
      <TextInput editable={!account.busy} accessibilityLabel="Email" placeholder="Email" placeholderTextColor="#999" style={s.input} value={email} keyboardType="email-address" autoCapitalize="none" onChangeText={setEmail} />
      <TextInput editable={!account.busy} accessibilityLabel="Password" placeholder="Password" placeholderTextColor="#999" style={s.input} value={password} secureTextEntry onChangeText={setPassword} />
      <Action title="Sign in" disabled={account.busy || !email || !password} onPress={async () => { await account.signIn(email,password); setPassword(""); }} />
    </>}
  </View></SafeAreaView>;
}
const s = StyleSheet.create({
  frame: { flex: 1, backgroundColor: "#080808" }, body: { flex: 1, margin: 14, padding: 20, gap: 14, backgroundColor: "rgba(255,255,255,0.065)", borderWidth: 1, borderColor: "#393939", borderRadius: 24 },
  heading: { color: "white", fontSize: 15, fontWeight: "800", letterSpacing: 3 }, text: { color: "#ddd", fontSize: 18 },
  error: { color: "#ebebeb", borderLeftWidth: 2, borderColor: "#b97775", paddingLeft: 10, fontSize: 16 },
  title: { color: "#f5f5f5", fontWeight: "500", fontSize: 38, letterSpacing: -2 },
  action: { minHeight: 46, justifyContent: "center", borderWidth: 1, borderColor: "#414141", borderRadius: 14, backgroundColor: "#232323", paddingHorizontal: 16 },
  actionText: { color: "#ebebeb", fontSize: 16, fontWeight: "500" },
  input: { color: "white", borderColor: "#555", borderWidth: 1, borderRadius: 12, padding: 12 },
});
