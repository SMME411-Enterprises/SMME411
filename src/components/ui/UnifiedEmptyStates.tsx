import React from 'react';
import { EmptyState as BaseEmptyState, EmptyStateProps } from './EmptyState';

export function EmptyState(props: EmptyStateProps) {
  return <BaseEmptyState {...props} />;
}

export default EmptyState;

