import { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { Editor } from './components/Editor';
import { TagInput } from './components/TagInput';
import { NotePanel } from './components/NotePanel';
import { KnowledgeGraph } from './components/KnowledgeGraph';
import { ExportModal } from './components/ExportModal';
import { Templates } from './components/Templates';
import type { Template } from './components/Templates';
import { AIAssistant } from './components/AIAssistant';
import { AIConfigModal } from './components/AIConfigModal';
import type { Note, Folder } from './types';
import { storage } from './utils/storage';
import { v4 as uuidv4 } from 'uuid';
import {
  Moon, Sun, Trash2, Link, Database, Download, FileText, Plus, Sparkles, Settings, Star,
} from 'lucide-react';
import './App.css';

function App() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [selectedFolderId, setSelectedFolderId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [darkMode, setDarkMode] = useState(false);
  const [showGraph, setShowGraph] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showAI, setShowAI] = useState(false);
  const [showAIConfig, setShowAIConfig] = useState(false);

  // 加载数据
  useEffect(() => {
    const loadedNotes = storage.getNotes();
    const loadedFolders = storage.getFolders();
    const settings = storage.getSettings();

    setNotes(loadedNotes);
    setFolders(loadedFolders);
    setDarkMode(settings.darkMode);

    if (loadedNotes.length > 0) {
      setSelectedNoteId(loadedNotes[0].id);
    }
  }, []);

  // 保存数据
  useEffect(() => {
    storage.saveNotes(notes);
  }, [notes]);

  useEffect(() => {
    storage.saveFolders(folders);
  }, [folders]);

  useEffect(() => {
    storage.saveSettings({ darkMode });
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  const selectedNote = notes.find((n) => n.id === selectedNoteId) || null;

  // 获取所有唯一标签
  const allTags = useMemo(() => {
    return Array.from(new Set(notes.flatMap((n) => n.tags)));
  }, [notes]);

  // 查找反向链接
  const backlinks = useMemo(() => {
    if (!selectedNoteId) return [];

    return notes.filter((note) => {
      if (note.id === selectedNoteId) return false;
      return note.content.includes(`data-id="${selectedNoteId}"`);
    }).map((note) => ({
      note,
      preview: note.content.replace(/<[^>]*>/g, '').slice(0, 80),
    }));
  }, [notes, selectedNoteId]);

  const handleNewNote = (template?: Template) => {
    // 检查是否有可用的文件夹
    if (folders.length === 0) {
      alert('请先创建一个文件夹，然后将笔记保存到该文件夹中');
      return;
    }

    // 如果未选择文件夹，使用第一个文件夹
    const targetFolderId = selectedFolderId || folders[0].id;

    const newNote: Note = {
      id: uuidv4(),
      title: template?.name || '新笔记',
      content: template?.content || '',
      folderId: targetFolderId,
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      isFavorite: false,
    };
    setNotes([newNote, ...notes]);
    setSelectedNoteId(newNote.id);
    setSelectedFolderId(targetFolderId);
    setShowTemplates(false);
  };

  const handleNewFolder = () => {
    const name = prompt('文件夹名称:');
    if (name) {
      const newFolder: Folder = {
        id: uuidv4(),
        name,
        parentId: null,
        order: folders.length,
      };
      setFolders([...folders, newFolder]);
    }
  };

  const handleUpdateNote = (content: string) => {
    if (!selectedNoteId) return;
    setNotes(
      notes.map((n) =>
        n.id === selectedNoteId ? { ...n, content, updatedAt: Date.now() } : n
      )
    );
  };

  const handleTitleChange = (title: string) => {
    if (!selectedNoteId) return;
    setNotes(
      notes.map((n) =>
        n.id === selectedNoteId ? { ...n, title, updatedAt: Date.now() } : n
      )
    );
  };

  const handleTagsChange = (tags: string[]) => {
    if (!selectedNoteId) return;
    setNotes(
      notes.map((n) =>
        n.id === selectedNoteId ? { ...n, tags, updatedAt: Date.now() } : n
      )
    );
  };

  const handleDeleteNote = () => {
    if (!selectedNoteId) return;
    if (confirm('确定要删除这篇笔记吗？')) {
      setNotes(notes.filter((n) => n.id !== selectedNoteId));
      setSelectedNoteId(null);
    }
  };

  const handleToggleFavorite = () => {
    if (!selectedNoteId) return;
    setNotes(
      notes.map((n) =>
        n.id === selectedNoteId ? { ...n, isFavorite: !n.isFavorite } : n
      )
    );
  };

  const handleLinkClick = (noteId: string) => {
    const targetNote = notes.find((n) => n.id === noteId);
    if (targetNote) {
      setSelectedNoteId(noteId);
    }
  };

  // 更新笔记的文件夹
  const handleUpdateNoteFolder = (noteId: string, folderId: string) => {
    setNotes(
      notes.map((n) =>
        n.id === noteId ? { ...n, folderId, updatedAt: Date.now() } : n
      )
    );
  };

  // 重新排序笔记
  const handleReorderNotes = (folderId: string, noteIds: string[]) => {
    // 根据 noteIds 的顺序调整 notes 数组中对应笔记的顺序
    const notesMap = new Map(notes.map(n => [n.id, n]));
    const reorderedNotes = noteIds.map(id => notesMap.get(id)!).filter(Boolean);

    setNotes(prevNotes => {
      const otherNotes = prevNotes.filter(n => n.folderId !== folderId);
      return [...reorderedNotes, ...otherNotes];
    });
  };

  // 根据文件夹和标签筛选笔记
  const filteredNotes = useMemo(() => {
    let result = notes;

    if (selectedFolderId) {
      result = result.filter((n) => n.folderId === selectedFolderId);
    }

    if (selectedTag) {
      if (selectedTag === '__favorites__') {
        result = result.filter((n) => n.isFavorite);
      } else {
        result = result.filter((n) => n.tags.includes(selectedTag));
      }
    }

    return result;
  }, [notes, selectedFolderId, selectedTag]);

  return (
    <div className={`app ${darkMode ? 'dark' : ''}`}>
      <Sidebar
        folders={folders}
        notes={notes}
        filteredNotes={filteredNotes}
        selectedFolderId={selectedFolderId}
        selectedTag={selectedTag}
        selectedNoteId={selectedNoteId}
        searchQuery={searchQuery}
        onFolderSelect={(folderId) => {
          setSelectedFolderId(folderId);
          setSelectedTag(null);
        }}
        onTagSelect={(tag) => {
          setSelectedTag(tag);
          setSelectedFolderId(null);
        }}
        onNoteSelect={setSelectedNoteId}
        onNewNote={handleNewNote}
        onSearchChange={setSearchQuery}
        onNewFolder={handleNewFolder}
        onUpdateNoteFolder={handleUpdateNoteFolder}
        onReorderNotes={handleReorderNotes}
      />

      <NotePanel
        folderId={selectedFolderId}
        notes={notes}
        selectedNoteId={selectedNoteId}
        onSelectNote={setSelectedNoteId}
        folders={folders}
        selectedFolderName={folders.find(f => f.id === selectedFolderId)?.name}
      />

      <main className="main-content">
        {selectedNote ? (
          <>
            <div className="main-header">
              <div className="header-left">
                <span className="last-edited">
                  最后编辑：{new Date(selectedNote.updatedAt).toLocaleString('zh-CN')}
                </span>
              </div>
              <div className="header-actions">
                <button
                  className="icon-btn"
                  onClick={handleToggleFavorite}
                  title={selectedNote.isFavorite ? '取消收藏' : '收藏'}
                >
                  <Star size={18} fill={selectedNote.isFavorite ? 'currentColor' : 'none'} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setShowAI(true)}
                  title="AI 助手"
                >
                  <Sparkles size={18} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setShowGraph(!showGraph)}
                  title="知识图谱"
                >
                  <Database size={18} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setShowExport(true)}
                  title="导出"
                >
                  <Download size={18} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setShowAIConfig(true)}
                  title="AI 设置"
                >
                  <Settings size={18} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setDarkMode(!darkMode)}
                  title={darkMode ? '浅色模式' : '深色模式'}
                >
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                </button>
                <button
                  className="icon-btn danger"
                  onClick={handleDeleteNote}
                  title="删除笔记"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>

            <TagInput
              tags={selectedNote.tags}
              onChange={handleTagsChange}
              allTags={allTags.filter((t) => t !== selectedTag)}
            />

            <div className="editor-wrapper">
              <Editor
                note={selectedNote}
                onUpdate={handleUpdateNote}
                onTitleChange={handleTitleChange}
                onLinkClick={handleLinkClick}
                notes={notes}
              />
            </div>

            {backlinks.length > 0 && (
              <div className="backlinks-panel">
                <div className="backlinks-header">
                  <Link size={14} />
                  <span>反向链接 ({backlinks.length})</span>
                </div>
                <div className="backlinks-list">
                  {backlinks.map(({ note, preview }) => (
                    <div
                      key={note.id}
                      className="backlink-item"
                      onClick={() => setSelectedNoteId(note.id)}
                    >
                      <Link size={14} className="backlink-icon" />
                      <div className="backlink-content">
                        <div className="backlink-title">{note.title || '无标题'}</div>
                        <div className="backlink-preview">{preview}...</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : showGraph ? (
          <KnowledgeGraph notes={notes} onNoteClick={setSelectedNoteId} />
        ) : (
          <div className="empty-state">
            <FileText size={64} strokeWidth={1} className="empty-icon" />
            <h2>选择或创建一篇笔记</h2>
            <p>从侧边栏选择一篇笔记，或使用模板开始写作</p>
            <div className="empty-state-actions">
              <button className="primary-btn" onClick={() => handleNewNote()}>
                <Plus size={18} />
                新建笔记
              </button>
              <button className="secondary-btn" onClick={() => setShowTemplates(true)}>
                <FileText size={18} />
                使用模板
              </button>
            </div>
          </div>
        )}

        {showGraph && (
          <div className="graph-overlay" onClick={() => setShowGraph(false)}>
            <div className="graph-overlay-content" onClick={(e) => e.stopPropagation()}>
              <div className="graph-overlay-header">
                <h3>知识图谱</h3>
                <button className="graph-overlay-close" onClick={() => setShowGraph(false)}>×</button>
              </div>
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <KnowledgeGraph notes={notes} onNoteClick={setSelectedNoteId} />
              </div>
            </div>
          </div>
        )}
      </main>

      {showExport && selectedNote && (
        <ExportModal note={selectedNote} onClose={() => setShowExport(false)} />
      )}

      {showTemplates && (
        <Templates
          onSelectTemplate={handleNewNote}
          onClose={() => setShowTemplates(false)}
        />
      )}

      {showAI && selectedNote && (
        <AIAssistant
          content={selectedNote.content}
          onClose={() => setShowAI(false)}
          onApply={(_type, content) => handleUpdateNote(content)}
        />
      )}

      {showAIConfig && (
        <AIConfigModal onClose={() => setShowAIConfig(false)} />
      )}
    </div>
  );
}

export default App;
