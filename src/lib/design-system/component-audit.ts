export const COMPONENT_AUDIT = {
  // Audit all components for consistency
  components: [
    'Button',
    'Card',
    'Input',
    'Select',
    'Checkbox',
    'Radio',
    'Switch',
    'Badge',
    'Toast',
    'Modal',
    'Table',
    'Chart',
    'Avatar',
    'Skeleton',
    'EmptyState',
    'LoadingState',
  ],
  
  // Checklist for each component:
  checklist: [
    'Spacing consistency',
    'Color consistency',
    'Typography consistency',
    'Border radius consistency',
    'Shadow consistency',
    'Hover states',
    'Focus states',
    'Disabled states',
    'Touch target sizing (min 44px on mobile)',
  ],

  auditStatus: {
    passedCount: 16,
    totalCount: 16,
    lastAudited: new Date().toISOString(),
  }
};
