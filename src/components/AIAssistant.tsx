import { useState } from 'react';
import { Sparkles, Check, X } from 'lucide-react';
import {
  generateSummary,
  expandContent,
  simplifyContent,
  correctGrammar,
  rephraseTone,
  extractTodos,
  generateTags,
} from '../services/ai-service';
import './AIAssistant.css';

interface AIAssistantProps {
  content: string;
  onClose: () => void;
  onApply: (type: string, content: string) => void;
}

export const AIAssistant = ({ content, onClose, onApply }: AIAssistantProps) => {
  const [loading, setLoading] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, string>>({});

  const handleAction = async (type: string, action: () => Promise<string>) => {
    setLoading(type);
    try {
      const result = await action();
      setResults((prev) => ({ ...prev, [type]: result }));
    } catch (error) {
      console.error(`AI ${type} error:`, error);
      alert('AI 功能出错，请检查 API Key 设置');
    }
    setLoading(null);
  };

  const handleApply = (type: string) => {
    if (results[type]) {
      onApply(type, results[type]);
    }
  };

  const actions = [
    {
      id: 'summary',
      icon: '📝',
      title: '生成摘要',
      desc: '为笔记生成简洁的摘要',
      action: () => generateSummary(content),
    },
    {
      id: 'expand',
      icon: '🔼',
      title: '内容扩写',
      desc: '将内容扩展得更详细',
      action: () => expandContent(content),
    },
    {
      id: 'simplify',
      icon: '🔽',
      title: '简化内容',
      desc: '用更简单语言重写',
      action: () => simplifyContent(content),
    },
    {
      id: 'correct',
      icon: '✓',
      title: '语法纠正',
      desc: '纠正语法和拼写错误',
      action: () => correctGrammar(content),
    },
    {
      id: 'professional',
      icon: '💼',
      title: '专业语气',
      desc: '改写为专业风格',
      action: () => rephraseTone(content, 'professional'),
    },
    {
      id: 'friendly',
      icon: '😊',
      title: '友好语气',
      desc: '改写为友好风格',
      action: () => rephraseTone(content, 'friendly'),
    },
    {
      id: 'todos',
      icon: '✅',
      title: '提取待办',
      desc: '提取笔记中的任务',
      action: () =>
        extractTodos(content).then((todos) => todos.join('\n- ')),
    },
    {
      id: 'tags',
      icon: '🏷️',
      title: '生成标签',
      desc: '为笔记生成推荐标签',
      action: () =>
        generateTags(content).then((tags) => tags.join(', ')),
    },
  ];

  return (
    <div className="ai-assistant">
      <div className="ai-header">
        <div className="ai-title">
          <Sparkles size={20} color="#8b5cf6" />
          <span>AI 助手</span>
        </div>
        <button className="ai-close" onClick={onClose}>
          <X size={18} />
        </button>
      </div>

      <div className="ai-actions">
        {actions.map((item) => (
          <button
            key={item.id}
            className={`ai-action-card ${results[item.id] ? 'has-result' : ''}`}
            onClick={() => handleAction(item.id, item.action)}
            disabled={loading === item.id}
          >
            <span className="ai-action-icon">{item.icon}</span>
            <span className="ai-action-title">{item.title}</span>
            <span className="ai-action-desc">{item.desc}</span>
            {loading === item.id && (
              <span className="ai-loading">...</span>
            )}
            {results[item.id] && (
              <span className="ai-apply-btn" onClick={(e) => {
                e.stopPropagation();
                handleApply(item.id);
              }}>
                <Check size={14} />
                应用
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};
