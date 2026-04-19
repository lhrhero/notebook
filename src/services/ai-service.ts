// AI 服务
import { getAPIKey } from './ai-config';

const API_KEY = getAPIKey();

interface AIMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface AISuggestion {
  type: 'summary' | 'expand' | 'shorten' | 'correct' | 'rephrase' | 'todo';
  content: string;
}

// AI 请求接口
interface AIRequest {
  messages: AIMessage[];
  max_tokens?: number;
  temperature?: number;
}

// AI 响应接口
interface AIResponse {
  content: { text: string }[];
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

// 发送 AI 请求
export const sendAIRequest = async (
  request: AIRequest
): Promise<AIResponse> => {
  if (!API_KEY) {
    throw new Error('请先在设置中输入 Anthropic API Key');
  }

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-haiku-20240307',
        max_tokens: request.max_tokens || 1024,
        temperature: request.temperature || 0.7,
        messages: request.messages,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || 'AI 请求失败');
    }

    const data: AIResponse = await response.json();
    return {
      content: data.content,
      usage: {
        input_tokens: 0,
        output_tokens: 0,
      },
    };
  } catch (error) {
    console.error('AI 请求错误:', error);
    throw error;
  }
};

// AI 功能：生成摘要
export const generateSummary = async (content: string): Promise<string> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请为以下笔记内容生成一个简洁的摘要（100 字以内）：

${content}`,
      },
    ],
    max_tokens: 200,
  });

  return response.content[0]?.text || '';
};

// AI 功能：扩写内容
export const expandContent = async (content: string): Promise<string> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请扩写以下笔记内容，使其更加丰富和详细：

${content}`,
      },
    ],
    max_tokens: 1024,
  });

  return response.content[0]?.text || '';
};

// AI 功能：简化内容
export const simplifyContent = async (content: string): Promise<string> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请用更简单易懂的语言重写以下笔记内容：

${content}`,
      },
    ],
    max_tokens: 1024,
  });

  return response.content[0]?.text || '';
};

// AI 功能：纠正语法
export const correctGrammar = async (content: string): Promise<string> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请纠正以下内容的语法错误，并保持原意不变：

${content}`,
      },
    ],
    max_tokens: 1024,
  });

  return response.content[0]?.text || '';
};

// AI 功能：改写语气
export const rephraseTone = async (
  content: string,
  tone: 'professional' | 'casual' | 'friendly' | 'formal'
): Promise<string> => {
  const toneDescriptions: Record<string, string> = {
    professional: '专业的',
    casual: '随和的',
    friendly: '友好的',
    formal: '正式的',
  };

  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请用${toneDescriptions[tone]}的语气改写以下内容：

${content}`,
      },
    ],
    max_tokens: 1024,
  });

  return response.content[0]?.text || '';
};

// AI 功能：提取待办事项
export const extractTodos = async (content: string): Promise<string[]> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请从以下笔记内容中提取所有待办事项，并以列表形式返回：

${content}`,
      },
    ],
    max_tokens: 512,
  });

  const textContent = response.content[0]?.text || '';
  // 简单解析返回列表
  const todos = textContent
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('-') || line.startsWith('•') || line.match(/^\d+\./));

  return todos.map((todo) => todo.replace(/^[-•\d.]+\s*/, ''));
};

// AI 功能：生成标签
export const generateTags = async (content: string): Promise<string[]> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `请为以下笔记内容生成 3-5 个标签，每个标签不超过 5 个字符，用逗号分隔：

${content}`,
      },
    ],
    max_tokens: 100,
  });

  const textContent = response.content[0]?.text || '';
  return textContent
    .split(',')
    .map((tag) => tag.trim().replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, ''))
    .filter((tag) => tag.length > 0 && tag.length <= 10)
    .slice(0, 5);
};

// AI 功能：智能回答
export const aiAnswer = async (
  question: string,
  context: string
): Promise<string> => {
  const response = await sendAIRequest({
    messages: [
      {
        role: 'user',
        content: `根据以下笔记内容，回答这个问题：

问题：${question}

笔记内容：
${context}`,
      },
    ],
    max_tokens: 512,
  });

  return response.content[0]?.text || '';
};
