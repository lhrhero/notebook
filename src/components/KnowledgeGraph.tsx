import { useMemo } from 'react';
import type { Note } from '../types';
import './KnowledgeGraph.css';

interface KnowledgeGraphProps {
  notes: Note[];
  onNoteClick: (noteId: string) => void;
}

export const KnowledgeGraph = ({ notes, onNoteClick }: KnowledgeGraphProps) => {
  // 构建节点和边
  const { nodes, edges, nodePositions } = useMemo(() => {
    const nodes = notes.map((note) => ({
      id: note.id,
      title: note.title || '无标题',
      x: 0,
      y: 0,
    }));

    // 构建边（双向链接关系）
    const edges: { source: string; target: string }[] = [];
    notes.forEach((note) => {
      const links = extractWikiLinks(note.content);
      links.forEach((linkId) => {
        if (notes.find((n) => n.id === linkId)) {
          // 避免重复的边
          const existingEdge = edges.find(
            (e) => (e.source === note.id && e.target === linkId) ||
                   (e.source === linkId && e.target === note.id)
          );
          if (!existingEdge) {
            edges.push({ source: note.id, target: linkId });
          }
        }
      });
    });

    // 简单的力导向布局模拟
    const nodeMap = new Map(nodes.map((n) => [n.id, { ...n, vx: 0, vy: 0 }]));
    const width = 800;
    const height = 600;

    // 初始化随机位置
    nodes.forEach((node) => {
      const nodeData = nodeMap.get(node.id)!;
      nodeData.x = Math.random() * width;
      nodeData.y = Math.random() * height;
    });

    // 模拟力导向布局
    for (let iter = 0; iter < 100; iter++) {
      // 斥力（节点之间）
      nodes.forEach((node1) => {
        const data1 = nodeMap.get(node1.id)!;
        nodes.forEach((node2) => {
          if (node1.id === node2.id) return;
          const data2 = nodeMap.get(node2.id)!;
          const dx = data1.x - data2.x;
          const dy = data1.y - data2.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          const force = 200 / (dist * dist);
          data1.vx += (dx / dist) * force;
          data1.vy += (dy / dist) * force;
        });
      });

      // 引力（有连接的节点之间）
      edges.forEach((edge) => {
        const source = nodeMap.get(edge.source)!;
        const target = nodeMap.get(edge.target)!;
        const dx = target.x - source.x;
        const dy = target.y - source.y;
        const dist = Math.sqrt(dx * dx + dy * dy) || 1;
        const force = (dist - 120) * 0.02;
        source.vx += (dx / dist) * force;
        source.vy += (dy / dist) * force;
        target.vx -= (dx / dist) * force;
        target.vy -= (dy / dist) * force;
      });

      // 中心引力
      nodes.forEach((node) => {
        const data = nodeMap.get(node.id)!;
        data.vx -= (data.x - width / 2) * 0.002;
        data.vy -= (data.y - height / 2) * 0.002;
      });

      // 更新位置
      nodes.forEach((node) => {
        const data = nodeMap.get(node.id)!;
        data.x += data.vx;
        data.y += data.vy;
        data.vx *= 0.85;
        data.vy *= 0.85;

        // 边界限制
        data.x = Math.max(60, Math.min(width - 60, data.x));
        data.y = Math.max(60, Math.min(height - 60, data.y));
      });
    }

    return { nodes, edges, nodePositions: nodeMap };
  }, [notes]);

  return (
    <div className="knowledge-graph">
      <div className="graph-header">
        <h3>知识图谱</h3>
        <span className="graph-stats">
          {nodes.length} 笔记 · {edges.length} 链接
        </span>
      </div>
      <div className="graph-svg-container">
        <svg className="graph-svg" viewBox="0 0 800 600">
          {/* 绘制边 */}
          {edges.map((edge, i) => {
            const source = nodePositions.get(edge.source)!;
            const target = nodePositions.get(edge.target)!;
            return (
              <line
                key={i}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke="var(--border-color)"
                strokeWidth="1.5"
                opacity="0.6"
              />
            );
          })}
          {/* 绘制节点 */}
          {nodes.map((node) => {
            const data = nodePositions.get(node.id)!;
            const degree = edges.filter((e) => e.source === node.id || e.target === node.id).length;
            const radius = 10 + Math.min(15, degree * 3);
            return (
              <g
                key={node.id}
                className="graph-node"
                onClick={() => onNoteClick(node.id)}
              >
                <circle
                  className="graph-node-circle"
                  cx={data.x}
                  cy={data.y}
                  r={radius}
                  fill="var(--accent-color)"
                  opacity="0.85"
                />
                <text
                  x={data.x}
                  y={data.y + radius + 14}
                  textAnchor="middle"
                  className="graph-node-label"
                  fontSize="12"
                  fontWeight="500"
                >
                  {node.title.length > 20 ? node.title.slice(0, 20) + '...' : node.title}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

// 从内容中提取双向链接
function extractWikiLinks(content: string): string[] {
  const links: string[] = [];
  const matches = content.matchAll(/data-id="([^"]+)"/g);
  for (const match of matches) {
    links.push(match[1]);
  }
  return links;
}
