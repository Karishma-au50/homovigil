import { TemplateRef } from '@angular/core';

export type GridSortDirection = 'asc' | 'desc' | null;

export interface GridSortEvent {
  field: string;
  direction: GridSortDirection;
}

export interface GridAction<T = any> {
  icon: string;
  tooltip?: string;
  severity?: 'default' | 'danger' | 'success';
  visible?: (row: T) => boolean;
  onClick: (row: T) => void;
}

export interface GridColumn<T = any> {
  field: string;
  header: string;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
  type?: 'text' | 'date' | 'index' | 'actions' | 'template';
  dateFormat?: string;
  tooltipPosition?: 'left' | 'top' | 'right' | 'bottom';
  showTooltip?: boolean;
  template?: TemplateRef<{ $implicit: T; row: T; column: GridColumn<T>; index: number }>;
  actions?: GridAction<T>[];
  format?: (row: T, index: number) => string;
}
