import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import queryClient from "@/lib/queryClient";

const AUTH_STORAGE_KEY = "auth";

interface IAuthStore {
    isAuthenticated: boolean;
    token: String | null;
    user: any | null;
    setAuth: (user: any, token: String) => void;
    removeAuth: () => void;
    loadAuth: () => void;
}

const useAuthStore = create<IAuthStore>((set) => ({
    isAuthenticated: false,
    token: null,
    user: null,
    setAuth: async (user: any, token: String) => {
        try {
            if (!user && !token) {
                throw new Error('User and token is required.')
            }

            const data = JSON.stringify({ user, token });

            await AsyncStorage.setItem(AUTH_STORAGE_KEY, data);

            set({
                isAuthenticated: true,
                user,
                token
            })

        } catch (err) {
            throw err;
        }
    },
    removeAuth: async () => {
        try {
            queryClient.clear();

            await AsyncStorage.removeItem(AUTH_STORAGE_KEY);

            set({
                isAuthenticated: false,
                user: null,
                token: null
            })
        } catch (error) {
            throw error;
        }
    },
    loadAuth: async () => {
        try {
            const data = await AsyncStorage.getItem(AUTH_STORAGE_KEY);

            if (!data) throw new Error("Auth data is not found.");

            const authData = JSON.parse(data);

            set({
                isAuthenticated: true,
                user: authData.user,
                token: authData.token
            })
        } catch (error) {
            throw error;
        }
    }
}))

export default useAuthStore;