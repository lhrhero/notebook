// AI 配置
export interface AIConfig {
  apiKey: string;
  model?: string;
  baseUrl?: string;
}

export const defaultAIConfig: AIConfig = {
  apiKey: '', // 用户需要自己设置
  model: 'claude-3-haiku-20240307',
  baseUrl: 'https://api.anthropic.com',
};

// 获取 API Key 从环境变量或本地存储
export const getAPIKey = (): string => {
  return localStorage.getItem('anthropic_api_key') || '';
};

// 保存 API Key
export const saveAPIKey = (apiKey: string): void => {
  localStorage.setItem('anthropic_api_key', apiKey);
};

// 清除 API Key
export const clearAPIKey = (): void => {
  localStorage.removeItem('anthropic_api_key');
};