import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// HashRouter is used instead of BrowserRouter so that routing works correctly
// when the app is loaded via file:// in the packaged Electron build.
// In a browser dev server this is transparent — all routes still work the same way.
import { HashRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Library from "./pages/Library";
import AccountTasks from "./pages/AccountTasks";
import Chat from "./pages/Chat";
import NotFound from "./pages/NotFound";
import { useReminderPoller } from "./hooks/useReminderPoller";

const queryClient = new QueryClient();

const RemindersBoot = () => {
  useReminderPoller();
  return null;
};

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <RemindersBoot />
        <HashRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/account-tasks" element={<AccountTasks />} />
            <Route path="/library" element={<Library />} />
            <Route path="/chat" element={<Chat />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </HashRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
