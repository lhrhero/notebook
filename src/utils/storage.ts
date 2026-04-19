import type { Note, Folder } from '../types';

const STORAGE_KEYS = {
  NOTES: 'notes_app_notes',
  FOLDERS: 'notes_app_folders',
  SETTINGS: 'notes_app_settings',
};

export const storage = {
  getNotes(): Note[] {
    const data = localStorage.getItem(STORAGE_KEYS.NOTES);
    return data ? JSON.parse(data) : [];
  },

  saveNotes(notes: Note[]): void {
    localStorage.setItem(STORAGE_KEYS.NOTES, JSON.stringify(notes));
  },

  getFolders(): Folder[] {
    const data = localStorage.getItem(STORAGE_KEYS.FOLDERS);
    return data ? JSON.parse(data) : [
      { id: 'default', name: '默认文件夹', parentId: null, order: 0 },
    ];
  },

  saveFolders(folders: Folder[]): void {
    localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
  },

  getSettings(): { darkMode: boolean } {
    const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
    return data ? JSON.parse(data) : { darkMode: false };
  },

  saveSettings(settings: { darkMode: boolean }): void {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  },
};
