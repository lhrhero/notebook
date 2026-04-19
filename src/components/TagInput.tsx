import { useState, type KeyboardEvent } from 'react';
import { X, Hash } from 'lucide-react';
import './TagInput.css';

interface TagInputProps {
  tags: string[];
  onChange: (tags: string[]) => void;
  allTags: string[];
}

export const TagInput = ({ tags, onChange, allTags }: TagInputProps) => {
  const [inputValue, setInputValue] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);

  const availableTags = allTags.filter(
    (tag) => !tags.includes(tag) && tag.toLowerCase().includes(inputValue.toLowerCase())
  );

  const addTag = (tag: string) => {
    const normalizedTag = tag.trim().toLowerCase();
    if (normalizedTag && !tags.includes(normalizedTag)) {
      onChange([...tags, normalizedTag]);
    }
    setInputValue('');
    setShowSuggestions(false);
  };

  const removeTag = (tagToRemove: string) => {
    onChange(tags.filter((tag) => tag !== tagToRemove));
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(inputValue);
    } else if (e.key === 'Backspace' && !inputValue && tags.length > 0) {
      removeTag(tags[tags.length - 1]);
    }
  };

  return (
    <div className="tags-input-container">
      {tags.map((tag) => (
        <span key={tag} className="tag-chip">
          <Hash size={12} />
          <span className="tag-chip-text">{tag}</span>
          <button
            type="button"
            className="tag-chip-remove"
            onClick={() => removeTag(tag)}
            tabIndex={-1}
          >
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        type="text"
        className="tag-input-field"
        value={inputValue}
        onChange={(e) => {
          setInputValue(e.target.value);
          setShowSuggestions(true);
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => setShowSuggestions(true)}
        onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
        placeholder={tags.length === 0 ? '添加标签...' : ''}
      />

      {showSuggestions && availableTags.length > 0 && (
        <div className="tag-suggestions-dropdown">
          <span style={{ fontSize: 11, color: 'var(--text-muted)', marginRight: 4 }}>建议：</span>
          {availableTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="tag-suggestion-btn"
              onClick={() => addTag(tag)}
            >
              <Hash size={12} />
              {tag}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
