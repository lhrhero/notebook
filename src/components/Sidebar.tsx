import { useState, useEffect } from 'react';
import type { Folder, Note } from '../types';
import { FolderTree, FileText, Search, Plus, ChevronDown, Hash, Star, GripVertical } from 'lucide-react';
import { NewMenu } from './NewMenu';
import './Sidebar.css';

interface SidebarProps {
  folders: Folder[];
  notes: Note[];
  filteredNotes: Note[];
  selectedFolderId: string | null;
  selectedTag: string | null;
  selectedNoteId: string | null;
  searchQuery: string;
  onFolderSelect: (folderId: string | null) => void;
  onTagSelect: (tag: string | null) => void;
  onNoteSelect: (noteId: string) => void;
  onNewNote: (template?: any) => void;
  onSearchChange: (query: string) => void;
  onNewFolder: () => void;
  onUpdateNoteFolder: (noteId: string, folderId: string) => void;
  onReorderNotes: (folderId: string, noteIds: string[]) => void;
}

export const Sidebar = ({
  folders,
  notes,
  filteredNotes,
  selectedFolderId,
  selectedTag,
  selectedNoteId,
  searchQuery,
  onFolderSelect,
  onTagSelect,
  onNoteSelect,
  onNewNote,
  onSearchChange,
  onNewFolder,
  onUpdateNoteFolder,
  onReorderNotes,
}: SidebarProps) => {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  const [draggedNote, setDraggedNote] = useState<string | null>(null);
  const [showNewMenu, setShowNewMenu] = useState(false);

  // 当选中笔记时，自动展开对应的文件夹
  useEffect(() => {
    if (selectedNoteId) {
      const selectedNote = notes.find(n => n.id === selectedNoteId);
      if (selectedNote && selectedNote.folderId) {
        // 找到该文件夹的所有父文件夹
        const expandFolderChain = (folderId: string) => {
          const folder = folders.find(f => f.id === folderId);
          if (folder) {
            setExpandedFolders(prev => {
              const newExpanded = new Set(prev);
              newExpanded.add(folderId);
              return newExpanded;
            });
            // 递归展开父文件夹
            if (folder.parentId) {
              expandFolderChain(folder.parentId);
            }
          }
        };
        expandFolderChain(selectedNote.folderId);
      }
    }
  }, [selectedNoteId, notes, folders]);

  // 获取所有唯一标签及其计数
  const allTags = notes.reduce((acc, note) => {
    note.tags.forEach((tag) => {
      acc[tag] = (acc[tag] || 0) + 1;
    });
    return acc;
  }, {} as Record<string, number>);

  const sortedTags = Object.entries(allTags).sort((a, b) => b[1] - a[1]);

  // 按日期排序的笔记（最近编辑的在前）
  const sortedNotes = [...filteredNotes].sort((a, b) => b.updatedAt - a.updatedAt);

  const toggleFolder = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  // 拖拽处理
  const handleNoteDragStart = (e: React.DragEvent, noteId: string) => {
    setDraggedNote(noteId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleNoteDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleNoteDrop = (e: React.DragEvent, targetNoteId: string, folderId: string) => {
    e.preventDefault();
    if (draggedNote && draggedNote !== targetNoteId) {
      // 获取当前文件夹下的所有笔记
      const folderNotes = notes.filter(n => n.folderId === folderId);
      const noteIds = folderNotes.map(n => n.id);

      // 调整顺序
      const draggedIndex = noteIds.indexOf(draggedNote);
      const targetIndex = noteIds.indexOf(targetNoteId);

      if (draggedIndex !== -1 && targetIndex !== -1) {
        noteIds.splice(draggedIndex, 1);
        noteIds.splice(targetIndex, 0, draggedNote);
        onReorderNotes(folderId, noteIds);
      }
    }
    setDraggedNote(null);
  };

  const handleFolderDrop = (e: React.DragEvent, folderId: string) => {
    e.preventDefault();
    if (draggedNote) {
      onUpdateNoteFolder(draggedNote, folderId);
      setDraggedNote(null);
    }
  };

  const renderFolder = (folder: Folder, level: number = 0) => {
    const childFolders = folders.filter((f) => f.parentId === folder.id);
    const folderNotes = notes.filter((n) => n.folderId === folder.id);
    const isSelected = selectedFolderId === folder.id;
    const isExpanded = expandedFolders.has(folder.id);

    return (
      <div key={folder.id} className="folder-item">
        <div
          className={`folder-header ${isSelected ? 'selected' : ''} ${isExpanded ? 'expanded' : ''}`}
          style={{ paddingLeft: `${level * 12 + 10}px` }}
          onClick={() => {
            toggleFolder(folder.id);
            onFolderSelect(folder.id);
          }}
          onDragOver={handleNoteDragOver}
          onDrop={(e) => handleFolderDrop(e, folder.id)}
        >
          {childFolders.length > 0 || folderNotes.length > 0 ? (
            <ChevronDown size={14} className="folder-arrow" />
          ) : (
            <div style={{ width: 14 }} />
          )}
          <FolderTree size={16} className="folder-icon" />
          <span className="folder-name">{folder.name}</span>
          <span className="folder-count">{folderNotes.length}</span>
        </div>
        {isExpanded && (
          <>
            {childFolders.map((f) => renderFolder(f, level + 1))}
            {folderNotes.length > 0 && (
              <div className="folder-notes-list">
                {folderNotes.map((note) => (
                  <div
                    key={note.id}
                    className={`folder-note-item ${selectedNoteId === note.id ? 'selected' : ''}`}
                    draggable
                    onDragStart={(e) => handleNoteDragStart(e, note.id)}
                    onDragOver={handleNoteDragOver}
                    onDrop={(e) => handleNoteDrop(e, note.id, folder.id)}
                    onClick={() => onNoteSelect(note.id)}
                  >
                    <GripVertical size={12} className="note-drag-handle" />
                    <FileText size={14} className="note-icon" />
                    <span className="note-title">{note.title || '无标题'}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <h1 className="app-title">
          <FileText size={20} />
          笔记应用
        </h1>
      </div>

      <div className="search-container">
        <Search size={16} className="search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="搜索笔记..."
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />
      </div>

      <div className="sidebar-nav">
        {/* 全部笔记 */}
        <div className="nav-section">
          <div
            className={`nav-item-wrapper ${selectedFolderId === null && selectedTag === null ? 'selected' : ''}`}
            onClick={() => {
              onFolderSelect(null);
              onTagSelect(null);
            }}
          >
            <FileText size={16} className="nav-item-icon" />
            <span className="nav-item-label">全部笔记</span>
            <span className="nav-item-count">{filteredNotes.length}</span>
            <button
              className="new-button"
              onClick={(e) => {
                e.stopPropagation();
                setShowNewMenu(!showNewMenu);
              }}
              title="新建"
            >
              <Plus size={14} />
            </button>
          </div>
          {showNewMenu && (
            <NewMenu
              onNewNote={onNewNote}
              onNewFolder={onNewFolder}
              onClose={() => setShowNewMenu(false)}
            />
          )}
        </div>

        {/* 收藏 */}
        {notes.filter(n => n.isFavorite).length > 0 && (
          <div className="nav-section">
            <div
              className={`nav-item ${selectedTag === '__favorites__' ? 'selected' : ''}`}
              onClick={() => onTagSelect(selectedTag === '__favorites__' ? null : '__favorites__')}
            >
              <Star size={16} className="nav-item-icon" />
              <span className="nav-item-label">收藏</span>
              <span className="nav-item-count">{notes.filter(n => n.isFavorite).length}</span>
            </div>
          </div>
        )}


        {/* 文件夹 */}
        {folders.length > 0 && (
          <div className="nav-section">
            <div className="nav-section-content">
              {folders.filter(f => f.parentId === null).map((f) => renderFolder(f))}
            </div>
          </div>
        )}

        {/* 标签 */}
        {sortedTags.length > 0 && (
          <div className="nav-section">
            <div className="nav-section-header">
              <span>标签</span>
            </div>
            <div className="nav-section-content">
              {sortedTags.map(([tag, count]) => (
                <div
                  key={tag}
                  className={`tag-item ${selectedTag === tag ? 'selected' : ''}`}
                  onClick={() => onTagSelect(selectedTag === tag ? null : tag)}
                >
                  <Hash size={14} className="tag-icon" />
                  <span className="tag-name">{tag}</span>
                  <span className="tag-count">{count}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 最近编辑 */}
        <div className="nav-section">
          <div className="nav-section-header">
            <span>最近编辑</span>
          </div>
          <div className="notes-list-mini">
            {sortedNotes.slice(0, 8).map((note) => (
              <div
                key={note.id}
                className={`note-item-mini ${selectedNoteId === note.id ? 'selected' : ''}`}
                onClick={() => onNoteSelect(note.id)}
              >
                <FileText size={16} className="note-item-mini-icon" />
                <div className="note-item-mini-content">
                  <span className="note-item-mini-title">{note.title || '无标题'}</span>
                  <span className="note-item-mini-preview">
                    {note.content.replace(/<[^>]*>/g, '').slice(0, 40)}...
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
