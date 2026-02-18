import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { 
  getUserName, 
  getQuickLinks, 
  createQuickLink, 
  updateQuickLink, 
  deleteQuickLink,
  reorderQuickLinks,
  type QuickLink,
  type CreateQuickLinkDto,
  type UpdateQuickLinkDto
} from '../services/userInfo';

interface HomeState {
  // User info
  userName: string;
  isLoadingUserName: boolean;
  
  // Quick links
  quickLinks: QuickLink[];
  isLoadingQuickLinks: boolean;
  
  // Current view
  currentView: 'home' | 'project' | 'explorer' | 'editor';
  
  // Actions
  initializeHome: () => Promise<void>;
  loadUserName: () => Promise<void>;
  loadQuickLinks: () => Promise<void>;
  addQuickLink: (dto: CreateQuickLinkDto) => Promise<void>;
  editQuickLink: (id: string, updates: UpdateQuickLinkDto) => Promise<void>;
  removeQuickLink: (id: string) => Promise<void>;
  reorderLinks: (orders: [string, number][]) => Promise<void>;
  setCurrentView: (view: 'home' | 'project' | 'explorer' | 'editor') => void;
  navigateToHome: () => void;
}

export const useHomeStore = create<HomeState>()(
  persist(
    (set, get) => ({
      // Initial state
      userName: '',
      isLoadingUserName: false,
      quickLinks: [],
      isLoadingQuickLinks: false,
      currentView: 'home',
      
      // Initialize home data
      initializeHome: async () => {
        await Promise.all([
          get().loadUserName(),
          get().loadQuickLinks(),
        ]);
      },
      
      // Load user name from OS
      loadUserName: async () => {
        set({ isLoadingUserName: true });
        try {
          const name = await getUserName();
          // Get only the first name
          const firstName = name.split(' ')[0];
          set({ userName: firstName, isLoadingUserName: false });
        } catch (error) {
          console.error('Error loading user name:', error);
          set({ userName: 'Usuário', isLoadingUserName: false });
        }
      },
      
      // Load quick links from backend
      loadQuickLinks: async () => {
        set({ isLoadingQuickLinks: true });
        try {
          const links = await getQuickLinks();
          set({ quickLinks: links, isLoadingQuickLinks: false });
        } catch (error) {
          console.error('Error loading quick links:', error);
          set({ isLoadingQuickLinks: false });
        }
      },
      
      // Add new quick link
      addQuickLink: async (dto) => {
        try {
          const newLink = await createQuickLink(dto);
          set((state) => ({
            quickLinks: [...state.quickLinks, newLink],
          }));
        } catch (error) {
          console.error('Error creating quick link:', error);
          throw error;
        }
      },
      
      // Edit quick link
      editQuickLink: async (id, updates) => {
        try {
          await updateQuickLink(id, updates);
          set((state) => ({
            quickLinks: state.quickLinks.map((link) =>
              link.id === id ? { ...link, ...updates, updated_at: Date.now() } : link
            ),
          }));
        } catch (error) {
          console.error('Error updating quick link:', error);
          throw error;
        }
      },
      
      // Remove quick link
      removeQuickLink: async (id) => {
        try {
          await deleteQuickLink(id);
          set((state) => ({
            quickLinks: state.quickLinks.filter((link) => link.id !== id),
          }));
        } catch (error) {
          console.error('Error deleting quick link:', error);
          throw error;
        }
      },
      
      // Reorder quick links
      reorderLinks: async (orders) => {
        try {
          await reorderQuickLinks(orders);
          // Reload to get the correct order from backend
          await get().loadQuickLinks();
        } catch (error) {
          console.error('Error reordering quick links:', error);
          throw error;
        }
      },
      
      // Set current view
      setCurrentView: (view) => {
        set({ currentView: view });
      },
      
      // Navigate to home
      navigateToHome: () => {
        set({ currentView: 'home' });
      },
    }),
    {
      name: 'notionmd-home',
      partialize: (state) => ({
        // Persist only current view
        currentView: state.currentView,
      }),
    }
  )
);