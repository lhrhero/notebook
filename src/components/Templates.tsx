import { FileText, Calendar, CheckSquare, Lightbulb, Target } from 'lucide-react';
import './Templates.css';

export interface Template {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  content: string;
}

const templates: Template[] = [
  {
    id: 'meeting-notes',
    name: '会议记录',
    description: '记录会议内容和待办事项',
    icon: <FileText size={20} />,
    content: `# 会议记录

## 📅 会议信息
- 日期：
- 时间：
- 参会人员：

## 📝 议程
1.
2.
3.

## 💡 讨论要点


## ✅ 待办事项
- [ ]
- [ ]
- [ ]

## 📌 备注

`,
  },
  {
    id: 'daily-note',
    name: '每日笔记',
    description: '记录每天的工作和生活',
    icon: <Calendar size={20} />,
    content: `# 每日笔记

## 📅 日期
年 月 日 星期

## 🎯 今日重点
1.
2.
3.

## 📝 待办事项
- [ ]
- [ ]
- [ ]

## 📓 笔记


## 🌟 今日总结

`,
  },
  {
    id: 'todo-list',
    name: '待办清单',
    description: '高效管理任务清单',
    icon: <CheckSquare size={20} />,
    content: `# 待办清单

## 🔥 重要且紧急
- [ ]
- [ ]

## 📌 重要不紧急
- [ ]
- [ ]

## ⚡ 紧急不重要
- [ ]
- [ ]

## 🗑️ 不紧急不重要
- [ ]
- [ ]

`,
  },
  {
    id: 'idea-capture',
    name: '创意灵感',
    description: '捕捉灵感和创意',
    icon: <Lightbulb size={20} />,
    content: `# 创意灵感

## 💡 灵感主题


## 🌟 核心想法


## 🔍 背景/问题


## 💭 解决方案


## 🚀 下一步行动
- [ ]
- [ ]

## 📝 补充说明

`,
  },
  {
    id: 'project-plan',
    name: '项目计划',
    description: '规划项目和目标',
    icon: <Target size={20} />,
    content: `# 项目计划

## 🎯 项目目标


## 📋 项目范围
### 包含
-
-

### 不包含
-
-

## 📅 时间线
- 开始日期：
- 里程碑：
- 结束日期：

## 👥 团队成员


## 📦 交付物
1.
2.
3.

## ⚠️ 风险与挑战


## 📊 成功指标

`,
  },
];

interface TemplatesProps {
  onSelectTemplate: (template: Template) => void;
  onClose: () => void;
}

export const Templates = ({ onSelectTemplate, onClose }: TemplatesProps) => {
  return (
    <div className="templates-overlay" onClick={onClose}>
      <div className="templates-modal" onClick={(e) => e.stopPropagation()}>
        <div className="templates-header">
          <h2>选择模板</h2>
          <button className="templates-close" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="templates-grid">
          {templates.map((template) => (
            <div
              key={template.id}
              className="template-card"
              onClick={() => onSelectTemplate(template)}
            >
              <div className="template-icon">{template.icon}</div>
              <h3>{template.name}</h3>
              <p>{template.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export { templates };
