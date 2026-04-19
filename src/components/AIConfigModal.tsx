import { useState, useEffect } from 'react';
import { Check, X } from 'lucide-react';
import './AIConfig.css';

interface AIConfigProps {
  onClose: () => void;
}

export const AIConfigModal = ({ onClose }: AIConfigProps) => {
  const [apiKey, setApiKey] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem('anthropic_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    }
  }, []);

  const handleSave = () => {
    localStorage.setItem('anthropic_api_key', apiKey);
    setSaved(true);
    setTimeout(() => {
      setSaved(false);
      onClose();
    }, 1500);
  };

  const handleCancel = () => {
    onClose();
  };

  return (
    <div className="config-modal-overlay" onClick={onClose}>
      <div className="config-modal" onClick={(e) => e.stopPropagation()}>
        <div className="config-header">
          <h2>AI 设置</h2>
          <p>请输入你的 Anthropic API Key 以使用 AI 功能</p>
        </div>

        <div className="config-input-group">
          <label>API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="输入你的 API Key..."
          />
          <div className="config-hint">
            🔑 你的 API Key 仅存储在本地浏览器中，不会上传到任何服务器
          </div>
        </div>

        <div className="config-actions">
          {apiKey && (
            <button className="config-btn secondary" onClick={handleCancel}>
              <X size={16} />
              取消
            </button>
          )}
          <button
            className={`config-btn primary ${saved ? 'saved' : ''}`}
            onClick={handleSave}
            disabled={!apiKey.trim()}
          >
            {saved ? <Check size={16} /> : '保存'}
          </button>
        </div>
      </div>
    </div>
  );
};
