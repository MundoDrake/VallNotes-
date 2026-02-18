import { invoke } from '@tauri-apps/api/core';

export interface QuickLink {
  id: string;
  title: string;
  url: string;
  icon?: string;
  color?: string;
  order_index: number;
  created_at: number;
  updated_at: number;
}

export interface CreateQuickLinkDto {
  title: string;
  url: string;
  icon?: string;
  color?: string;
}

export interface UpdateQuickLinkDto {
  title?: string;
  url?: string;
  icon?: string;
  color?: string;
  order_index?: number;
}

// Get current user name
export async function getUserName(): Promise<string> {
  return await invoke<string>('get_user_name');
}

// Quick Links API
export async function getQuickLinks(): Promise<QuickLink[]> {
  return await invoke<QuickLink[]>('get_quick_links');
}

export async function createQuickLink(dto: CreateQuickLinkDto): Promise<QuickLink> {
  return await invoke<QuickLink>('create_quick_link', { dto });
}

export async function updateQuickLink(id: string, updates: UpdateQuickLinkDto): Promise<void> {
  return await invoke('update_quick_link', { id, updates });
}

export async function deleteQuickLink(id: string): Promise<void> {
  return await invoke('delete_quick_link', { id });
}

export async function reorderQuickLinks(orders: [string, number][]): Promise<void> {
  return await invoke('reorder_quick_links', { orders });
}