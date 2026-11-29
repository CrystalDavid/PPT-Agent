export const stageLabels = {
  interview: '需求访谈',
  brief: '调研底稿',
  outline: '大纲',
  planning: '策划稿',
  render: 'SVG 预览',
  export: '导出交付',
};

export type WorkflowStage = keyof typeof stageLabels;
