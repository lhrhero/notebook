import { useState } from 'react';
import type { Note, Folder } from '../types';
import { FileText } from 'lucide-react';
import './NotePanel.css';

interface NotePanelProps {
  folderId: string | null;
  notes: Note[];
  selectedNoteId: string | null;
  onSelectNote: (noteId: string) => void;
  folders: Folder[];
  selectedFolderName?: string;
}

export const NotePanel = ({
  folderId,
  notes,
  selectedNoteId,
  onSelectNote,
  folders,
  selectedFolderName,
}: NotePanelProps) => {
  const [searchQuery, setSearchQuery] = useState('');

  // 如果没有选中文件夹，不显示 NotePanel
  if (!folderId) {
    return null;
  }

  const folderNotes = notes.filter((n) => n.folderId === folderId);

  // 按修改时间排序
  const sortedNotes = [...folderNotes].sort((a, b) => b.updatedAt - a.updatedAt);

  // 根据搜索关键词筛选
  const filteredNotes = sortedNotes.filter((note) => {
    const searchLower = searchQuery.toLowerCase();
    return (
      note.title.toLowerCase().includes(searchLower) ||
      note.content.toLowerCase().includes(searchLower)
    );
  });

  // 提取文本内容
  const extractText = (html: string): string => {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    return tempDiv.textContent || tempDiv.innerText || '';
  };

  // 获取预览文本
  const getPreview = (content: string): string => {
    const text = extractText(content);
    return text.length > 100 ? text.slice(0, 100) + '...' : text;
  };

  return (
    <div className="note-panel">
      <div className="note-panel-header">
        <h3 className="note-panel-title">{selectedFolderName || '文件夹'}</h3>
        <div className="note-panel-search">
          <input
            type="text"
            className="note-panel-search-input"
            placeholder="搜索笔记..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>
      {folderNotes.length === 0 ? (
        <div className="note-panel-empty">
          <FileText size={48} className="note-panel-empty-icon" />
          <p>该文件夹下暂无笔记</p>
        </div>
      ) : (
        <div className="note-panel-list">
          {filteredNotes.map((note) => (
            <div
              key={note.id}
              className={`note-card ${selectedNoteId === note.id ? 'selected' : ''}`}
              onClick={() => onSelectNote(note.id)}
            >
              <FileText size={16} className="note-card-icon" />
              <div className="note-card-content">
                <h4 className="note-card-title">{note.title || '无标题'}</h4>
                <p className="note-card-preview">
                  {getPreview(note.content) || '暂无内容'}
                </p>
                <div className="note-card-footer">
                  <span className="note-card-date">
                    更新：{new Date(note.updatedAt).toLocaleDateString('zh-CN')}
                  </span>
                  <span className="note-card-word-count">
                    {extractText(note.content).length}字
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
