import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { User } from "../types/content";
import { supabaseService } from "../services/supabaseService";
import { supabase, isBackendConfigured } from "../lib/supabaseClient";
interface AuthContextValue {
  user: User | null;
  users: User[];
  loading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  updateUser: (user: User) => Promise<void>;
}
const AuthContext = createContext<AuthContextValue | undefined>(undefined);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function refresh() {
      try {
        const profile = await supabaseService.getSession();
        if (!active) return;
        setUser(profile);
        setUsers(
          profile?.role === "admin" ? await supabaseService.getAllUsers() : [],
        );
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoading(false);
      }
    }
    refresh();
    const { data } = supabase.auth.onAuthStateChange(() => {
      setTimeout(refresh, 0);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);
  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      users,
      loading,
      async login(email, password) {
        const profile = await supabaseService.login(email, password);
        setUser(profile);
        if (profile?.role === "admin")
          setUsers(await supabaseService.getAllUsers());
        return !!profile;
      },
      async register(name, email, password) {
        const profile = await supabaseService.register(name, email, password);
        setUser(profile);
        return !!profile;
      },
      async logout() {
        await supabaseService.logout();
        setUser(null);
        setUsers([]);
      },
      async updateUser(next) {
        const profile = await supabaseService.updateUser(next);
        setUser(profile);
      },
    }),
    [user, users, loading],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const c = useContext(AuthContext);
  if (!c) throw new Error("useAuth richiede AuthProvider");
  return c;
}
