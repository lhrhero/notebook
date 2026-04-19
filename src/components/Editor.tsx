import { useState, useEffect, useRef } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Highlight from '@tiptap/extension-highlight';
import Link from '@tiptap/extension-link';
import Underline from '@tiptap/extension-underline';
import Superscript from '@tiptap/extension-superscript';
import Subscript from '@tiptap/extension-subscript';
import TextAlign from '@tiptap/extension-text-align';
import HorizontalRule from '@tiptap/extension-horizontal-rule';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Image from '@tiptap/extension-image';
import { Node } from '@tiptap/core';
import type { Note } from '../types';
import { Code2, Eye, Image as ImageIcon, ListTodo, AlignLeft, AlignCenter, AlignRight, Minus, Eraser, Undo, Redo } from 'lucide-react';
import './Editor.css';

// 双向链接扩展
interface WikiLinkOptions {
  onLinkClick: (noteId: string) => void;
  notes: Note[];
}

const WikiLink = Node.create<WikiLinkOptions>({
  name: 'wikiLink',
  group: 'inline',
  inline: true,
  selectable: false,
  atom: true,
  addOptions() {
    return { onLinkClick: () => {}, notes: [] };
  },
  addAttributes() {
    return {
      id: {
        default: null,
        parseHTML: (element) => element.getAttribute('data-id'),
        renderHTML: (attributes) => ({ 'data-id': attributes.id }),
      },
      label: {
        default: '',
        parseHTML: (element) => element.getAttribute('data-label'),
        renderHTML: (attributes) => ({ 'data-label': attributes.label }),
      },
    };
  },
  parseHTML() {
    return [{ tag: 'span[data-wiki-link]' }];
  },
  renderHTML({ HTMLAttributes }) {
    const span = document.createElement('span');
    span.setAttribute('data-wiki-link', '');
    span.className = 'wiki-link';
    span.textContent = `[[${HTMLAttributes['data-label'] || HTMLAttributes['data-id']?.slice(0, 8)}]]`;
    span.style.cursor = 'pointer';
    span.style.color = 'var(--accent-color)';
    span.style.textDecoration = 'underline';
    span.onclick = () => {
      if (HTMLAttributes['data-id']) {
        this.options.onLinkClick(HTMLAttributes['data-id']);
      }
    };
    return span;
  },
  addKeyboardShortcuts() {
    return {
      'Mod-k': () => {
        const selection = this.editor.state.selection;
        const text = this.editor.state.doc.textBetween(selection.from, selection.to);
        if (text) {
          const matchedNote = this.options.notes.find((n) =>
            n.title.toLowerCase().includes(text.toLowerCase())
          );
          if (matchedNote) {
            this.editor
              .chain()
              .focus()
              .insertContent(`<span data-wiki-link data-id="${matchedNote.id}" data-label="${matchedNote.title}">[[${matchedNote.title}]]</span>`)
              .run();
            return true;
          }
        }
        return false;
      },
    };
  },
});

interface EditorProps {
  note: Note | null;
  onUpdate: (content: string) => void;
  onTitleChange: (title: string) => void;
  onLinkClick: (noteId: string) => void;
  notes: Note[];
}

export const Editor = ({ note, onUpdate, onTitleChange, onLinkClick, notes }: EditorProps) => {
  const [isMarkdownMode, setIsMarkdownMode] = useState(false);
  const [markdownContent, setMarkdownContent] = useState('');
  const [currentLine, setCurrentLine] = useState(1);
  const [richTextLineNumbers, setRichTextLineNumbers] = useState<number[]>([]);

  const lineNumbersContainerRef = useRef<HTMLDivElement>(null);
  const contentContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3] },
        paragraph: { HTMLAttributes: { class: 'editor-paragraph' } },
        blockquote: { HTMLAttributes: { class: 'editor-blockquote' } },
        codeBlock: { HTMLAttributes: { class: 'editor-code' } },
        bulletList: { HTMLAttributes: { class: 'editor-list' } },
        orderedList: { HTMLAttributes: { class: 'editor-list-ordered' } },
      }),
      Placeholder.configure({
        placeholder: '开始记录你的想法... 使用 [[笔记标题]] 创建双向链接',
      }),
      Highlight,
      Link.configure({ openOnClick: false }),
      Underline,
      Superscript,
      Subscript,
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      HorizontalRule,
      TaskList,
      TaskItem.configure({ nested: true }),
      Image.configure({ inline: true, HTMLAttributes: { class: 'editor-image' } }),
      WikiLink.configure({ onLinkClick, notes }),
    ],
    content: note?.content || '',
    onUpdate: ({ editor }) => {
      if (!isMarkdownMode) {
        onUpdate(editor.getHTML());
        const text = editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n');
        const lines = (text.match(/\n/g) || []).length + 1;
        setRichTextLineNumbers(Array.from({ length: lines }, (_, i) => i + 1));
      }
    },
    immediatelyRender: false,
    editable: !isMarkdownMode,
  });

  useEffect(() => {
    if (contentContainerRef.current && lineNumbersContainerRef.current) {
      const handleScroll = () => {
        lineNumbersContainerRef.current!.scrollTop = contentContainerRef.current!.scrollTop;
      };
      contentContainerRef.current.addEventListener('scroll', handleScroll);
      return () => contentContainerRef.current?.removeEventListener('scroll', handleScroll);
    }
  }, []);

  useEffect(() => {
    if (note) {
      if (isMarkdownMode) {
        const md = htmlToMarkdown(note.content);
        setMarkdownContent(md);
        setCurrentLine(countLines(md));
      } else if (editor && markdownContent) {
        const html = markdownToHtml(markdownContent);
        editor.commands.setContent(html);
        onUpdate(html);
      }
    }
  }, [isMarkdownMode, note]);

  useEffect(() => {
    if (!isMarkdownMode && editor && note) {
      const currentHtml = editor.getHTML();
      if (currentHtml !== note.content) {
        editor.commands.setContent(note.content);
        const text = editor.state.doc.textBetween(0, editor.state.doc.content.size, '\n');
        setRichTextLineNumbers(Array.from({ length: countLines(text) }, (_, i) => i + 1));
      }
    }
  }, [note?.content, isMarkdownMode]);

  const handleMarkdownChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newMd = e.target.value;
    setMarkdownContent(newMd);
    const textarea = textareaRef.current;
    if (textarea) {
      const cursorPos = textarea.selectionStart;
      setCurrentLine(countLines(newMd.substring(0, cursorPos)));
    }
    onUpdate(markdownToHtml(newMd));
  };

  const handleTextareaScroll = () => {
    if (lineNumbersContainerRef.current && textareaRef.current) {
      lineNumbersContainerRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const markdownLineCount = countLines(markdownContent);
  const markdownLineNumbers = Array.from({ length: markdownLineCount || 1 }, (_, i) => i + 1);

  if (!editor) return null;

  return (
    <div className="editor-container">
      <div className="editor-toolbar">
        {/* 模式切换 */}
        <button onClick={() => setIsMarkdownMode(!isMarkdownMode)} className={isMarkdownMode ? 'is-active' : ''} title="Markdown 模式">
          {isMarkdownMode ? <Eye size={16} /> : <Code2 size={16} />}
          <span className="btn-label">{isMarkdownMode ? '预览' : 'MD'}</span>
        </button>
        <div className="toolbar-divider" />

        {/* 撤销/重做 */}
        <button onClick={() => editor.chain().focus().undo().run()} className={editor.isActive('undo') ? 'is-active' : ''} title="撤销 (Cmd+Z)">
          <Undo size={16} />
        </button>
        <button onClick={() => editor.chain().focus().redo().run()} className={editor.isActive('redo') ? 'is-active' : ''} title="重做 (Cmd+Shift+Z)">
          <Redo size={16} />
        </button>
        <button onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()} title="清除格式">
          <Eraser size={16} />
        </button>
        <div className="toolbar-divider" />

        {/* 文本格式 */}
        <button onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'is-active' : ''} title="粗体 (Cmd+B)">
          <strong>B</strong>
        </button>
        <button onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'is-active' : ''} title="斜体 (Cmd+I)">
          <em>I</em>
        </button>
        <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive('underline') ? 'is-active' : ''} title="下划线 (Cmd+U)">
          <u>U</u>
        </button>
        <button onClick={() => editor.chain().focus().toggleStrike().run()} className={editor.isActive('strike') ? 'is-active' : ''} title="删除线">
          <s>S</s>
        </button>
        <button onClick={() => editor.chain().focus().toggleSuperscript().run()} className={editor.isActive('superscript') ? 'is-active' : ''} title="上标">
          x²
        </button>
        <button onClick={() => editor.chain().focus().toggleSubscript().run()} className={editor.isActive('subscript') ? 'is-active' : ''} title="下标">
          x₂
        </button>
        <button onClick={() => editor.chain().focus().toggleHighlight().run()} className={editor.isActive('highlight') ? 'is-active' : ''} title="高亮">
          <span style={{ background: 'var(--highlight-color)', padding: '0 4px', borderRadius: '2px' }}>高亮</span>
        </button>
        <div className="toolbar-divider" />

        {/* 标题 */}
        <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={editor.isActive('heading', { level: 1 }) ? 'is-active' : ''} title="标题 1">
          H1
        </button>
        <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive('heading', { level: 2 }) ? 'is-active' : ''} title="标题 2">
          H2
        </button>
        <button onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={editor.isActive('heading', { level: 3 }) ? 'is-active' : ''} title="标题 3">
          H3
        </button>
        <div className="toolbar-divider" />

        {/* 列表 */}
        <button onClick={() => editor.chain().focus().toggleBulletList().run()} className={editor.isActive('bulletList') ? 'is-active' : ''} title="无序列表">
          • 列表
        </button>
        <button onClick={() => editor.chain().focus().toggleOrderedList().run()} className={editor.isActive('orderedList') ? 'is-active' : ''} title="有序列表">
          1. 列表
        </button>
        <button onClick={() => editor.chain().focus().toggleTaskList().run()} className={editor.isActive('taskList') ? 'is-active' : ''} title="任务列表">
          <ListTodo size={16} />
        </button>
        <div className="toolbar-divider" />

        {/* 对齐方式 */}
        <button onClick={() => editor.chain().focus().setTextAlign('left').run()} className={editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''} title="左对齐">
          <AlignLeft size={16} />
        </button>
        <button onClick={() => editor.chain().focus().setTextAlign('center').run()} className={editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''} title="居中">
          <AlignCenter size={16} />
        </button>
        <button onClick={() => editor.chain().focus().setTextAlign('right').run()} className={editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''} title="右对齐">
          <AlignRight size={16} />
        </button>
        <div className="toolbar-divider" />

        {/* 插入元素 */}
        <button onClick={() => editor.chain().focus().setCodeBlock().run()} className={editor.isActive('codeBlock') ? 'is-active' : ''} title="代码块">
          {'</>'}
        </button>
        <button onClick={() => editor.chain().focus().setBlockquote().run()} className={editor.isActive('blockquote') ? 'is-active' : ''} title="引用块">
          ❝ 引用
        </button>
        <button onClick={() => editor.chain().focus().setHorizontalRule().run()} title="分割线">
          <Minus size={16} />
        </button>
        <button onClick={() => {
          const url = prompt('请输入图片 URL:');
          if (url) editor.chain().focus().setImage({ src: url }).run();
        }} title="插入图片">
          <ImageIcon size={16} />
        </button>
        <div className="toolbar-divider" />

        {/* 链接 */}
        <button onClick={() => {
          const url = prompt('请输入链接 URL:');
          if (url) editor.chain().focus().setLink({ href: url }).run();
        }} className={editor.isActive('link') ? 'is-active' : ''} title="插入链接">
          🔗 链接
        </button>
        <button onClick={() => {
          const { from, to } = editor.state.selection;
          editor.chain().focus().insertContentAt({ from, to }, '[[]]').run();
          setTimeout(() => {
            const newSelection = editor.state.selection;
            editor.commands.setTextSelection({ from: newSelection.from + 1, to: newSelection.to - 1 });
          }, 10);
        }} title="双向链接">
          🔖 双向链接
        </button>
      </div>

      {note && (
        <input
          type="text"
          className="note-title-input"
          value={note.title}
          onChange={(e) => onTitleChange(e.target.value)}
          placeholder="输入笔记标题..."
        />
      )}

      {isMarkdownMode ? (
        <div className="markdown-editor-wrapper">
          <div className="markdown-line-numbers" ref={lineNumbersContainerRef}>
            {markdownLineNumbers.map((num) => (
              <div key={num} className={`markdown-line-number ${num === currentLine ? 'active' : ''}`}>{num}</div>
            ))}
          </div>
          <textarea
            ref={textareaRef}
            className="markdown-editor"
            value={markdownContent}
            onChange={handleMarkdownChange}
            onScroll={handleTextareaScroll}
            onKeyDown={(e) => {
              if (e.key === 'Tab') {
                e.preventDefault();
                const textarea = textareaRef.current;
                if (textarea) {
                  const start = textarea.selectionStart;
                  const end = textarea.selectionEnd;
                  const newValue = markdownContent.substring(0, start) + '  ' + markdownContent.substring(end);
                  setMarkdownContent(newValue);
                  setTimeout(() => { textarea.selectionStart = textarea.selectionEnd = start + 2; }, 0);
                }
              }
            }}
            placeholder="使用 Markdown 语法编写内容..."
          />
        </div>
      ) : (
        <div className="editor-content-wrapper">
          <div className="line-numbers" ref={lineNumbersContainerRef}>
            {richTextLineNumbers.map((num) => (
              <div key={num} className="line-number">{num}</div>
            ))}
          </div>
          <div ref={contentContainerRef} className="editor-content">
            <EditorContent editor={editor} />
          </div>
        </div>
      )}

      <div className="editor-help">
        <span>💡 提示：选中文字按 <kbd>Cmd+K</kbd> 或点击 🔖 按钮创建双向链接</span>
        {isMarkdownMode && <span style={{ marginLeft: 16 }}>| 行：{currentLine} / {markdownLineCount}</span>}
      </div>
    </div>
  );
};

// 辅助函数
const countLines = (text: string): number => (!text ? 1 : (text.match(/\n/g) || []).length + 1);

const markdownToHtml = (markdown: string): string => {
  let html = markdown
    .replace(/```(\w*)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/^### (.*$)/gim, '<h3>$1</h3>')
    .replace(/^## (.*$)/gim, '<h2>$1</h2>')
    .replace(/^# (.*$)/gim, '<h1>$1</h1>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/~~(.*?)~~/g, '<s>$1</s>')
    .replace(/^> (.*$)/gim, '<blockquote>$1</blockquote>')
    .replace(/^[-*] (.*$)/gim, '<li>$1</li>')
    .replace(/^\d+\. (.*$)/gim, '<li>$1</li>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\[\[([^\]]+)\]\]/g, '<span data-wiki-link data-id="$1" data-label="$1">[[$1]]</span>')
    .replace(/\n/g, '<br>')
    .replace(/(<br>){2,}/g, '<br>')
    .replace(/^<br>|<br>$/g, '');
  return html;
};

const htmlToMarkdown = (html: string): string => {
  let markdown = html
    .replace(/^<br>|<br>$/g, '')
    .replace(/<pre><code[^>]*>([\s\S]*?)<\/code><\/pre>/g, '```\n$1\n```')
    .replace(/<code>([^<]+)<\/code>/g, '`$1`')
    .replace(/<h1>(.*?)<\/h1>/g, '# $1')
    .replace(/<h2>(.*?)<\/h2>/g, '## $1')
    .replace(/<h3>(.*?)<\/h3>/g, '### $1')
    .replace(/<strong>(.*?)<\/strong>/g, '**$1**')
    .replace(/<em>(.*?)<\/em>/g, '*$1*')
    .replace(/<s>(.*?)<\/s>/g, '~~$1~~')
    .replace(/<blockquote>(.*?)<\/blockquote>/g, '> $1')
    .replace(/<li>(.*?)<\/li>/g, '- $1')
    .replace(/<a href="([^"]+)">([^<]+)<\/a>/g, '[$2]($1)')
    .replace(/<span[^>]*data-wiki-link[^>]*>\[\[([^\]]+)\]\]<\/span>/g, '[[$1]]')
    .replace(/<\/?(h[1-3]|ul|ol|li|blockquote|pre|br)[^>]*>/g, '')
    .replace(/\n{3,}/g, '\n\n');
  return markdown.trim();
};