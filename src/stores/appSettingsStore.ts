import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppSettings {
  baseWorkspacePath: string | null;
  hasCompletedSetup: boolean;
}

interface AppSettingsStore extends AppSettings {
  setBaseWorkspacePath: (path: string) => void;
  completeSetup: () => void;
  resetSetup: () => void;
}

export const useAppSettingsStore = create<AppSettingsStore>()(
  persist(
    (set) => ({
      baseWorkspacePath: null,
      hasCompletedSetup: false,

      setBaseWorkspacePath: (path) =>
        set({ baseWorkspacePath: path }),

      completeSetup: () =>
        set({ hasCompletedSetup: true }),

      resetSetup: () =>
        set({
          baseWorkspacePath: null,
          hasCompletedSetup: false,
        }),
    }),
    {
      name: "notionmd-app-settings",
    }
  )
);
