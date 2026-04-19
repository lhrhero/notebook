import { useRef, useEffect } from 'react';
import { FileText, Folder } from 'lucide-react';
import './NewMenu.css';

interface NewMenuProps {
  onNewNote: () => void;
  onNewFolder: () => void;
  onClose: () => void;
}

export const NewMenu = ({ onNewNote, onNewFolder, onClose }: NewMenuProps) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const handleNewNote = () => {
    onNewNote();
    onClose();
  };

  const handleNewFolder = () => {
    onNewFolder();
    onClose();
  };

  return (
    <div className="new-menu" ref={menuRef}>
      <button className="new-menu-item" onClick={handleNewNote}>
        <FileText size={16} />
        <span>新建笔记</span>
      </button>
      <button className="new-menu-item" onClick={handleNewFolder}>
        <Folder size={16} />
        <span>新建文件夹</span>
      </button>
    </div>
  );
};
