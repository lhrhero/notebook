import type { Note } from '../types';
import { Download, FileText, Clipboard } from 'lucide-react';
import './ExportModal.css';

interface ExportModalProps {
  note: Note;
  onClose: () => void;
}

export const ExportModal = ({ note, onClose }: ExportModalProps) => {
  const getMarkdownContent = () => {
    let html = note.content;

    // 简单的 HTML 到 Markdown 转换
    const conversions = [
      [/<h1>(.*?)<\/h1>/g, '# $1\n\n'],
      [/<h2>(.*?)<\/h2>/g, '## $1\n\n'],
      [/<h3>(.*?)<\/h3>/g, '### $1\n\n'],
      [/<strong>(.*?)<\/strong>/g, '**$1**'],
      [/<b>(.*?)<\/b>/g, '**$1**'],
      [/<em>(.*?)<\/em>/g, '*$1*'],
      [/<i>(.*?)<\/i>/g, '*$1*'],
      [/<strike>(.*?)<\/strike>/g, '~~$1~~'],
      [/<blockquote>/g, '> '],
      [/<\/blockquote>/g, '\n'],
      [/<pre><code>([\s\S]*?)<\/code><\/pre>/g, '```\n$1\n```\n\n'],
      [/<code>(.*?)<\/code>/g, '`$1`'],
      [/<ul>/g, ''],
      [/<\/ul>/g, '\n'],
      [/<li>(.*?)<\/li>/g, '- $1\n'],
      [/<ol>/g, ''],
      [/<\/ol>/g, '\n'],
      [/<li>(.*?)<\/li>/g, '1. $1\n'],
      [/<p>(.*?)<\/p>/g, '$1\n\n'],
      [/<br>/g, '\n'],
      [/<[^>]+>/g, ''],
    ] as const;

    conversions.forEach(([pattern, replacement]) => {
      html = html.replace(pattern, replacement as string);
    });

    // 清理多余空行
    html = html.replace(/\n{3,}/g, '\n\n');

    return html.trim();
  };

  const exportAsMarkdown = () => {
    const markdown = `# ${note.title}\n\n${getMarkdownContent()}`;
    const blob = new Blob([markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title || 'note'}.md`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  const copyToClipboard = () => {
    const markdown = `# ${note.title}\n\n${getMarkdownContent()}`;
    navigator.clipboard.writeText(markdown).then(() => {
      alert('已复制到剪贴板！');
    });
  };

  const exportAsText = () => {
    const text = note.content.replace(/<[^>]+>/g, '');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${note.title || 'note'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    onClose();
  };

  return (
    <div className="export-modal-overlay" onClick={onClose}>
      <div className="export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="export-header">
          <h2>导出笔记</h2>
          <button className="export-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="export-note-info">
          <FileText size={20} />
          <span>{note.title || '无标题'}</span>
        </div>

        <div className="export-options">
          <button className="export-option" onClick={exportAsMarkdown}>
            <Download size={20} />
            <div className="export-option-info">
              <span className="export-option-title">Markdown</span>
              <span className="export-option-desc">导出为 .md 文件</span>
            </div>
          </button>

          <button className="export-option" onClick={exportAsText}>
            <Download size={20} />
            <div className="export-option-info">
              <span className="export-option-title">纯文本</span>
              <span className="export-option-desc">导出为 .txt 文件</span>
            </div>
          </button>

          <button className="export-option" onClick={copyToClipboard}>
            <Clipboard size={20} />
            <div className="export-option-info">
              <span className="export-option-title">复制到剪贴板</span>
              <span className="export-option-desc">复制 Markdown 格式</span>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
