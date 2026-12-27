import type { ContentStatus } from '../types';

export function mapStatus(status?: string): ContentStatus {
  switch (status) {
    case 'draft': return 'draft';
    case 'review': return 'review';
    case 'approved': return 'approved';
    case 'published': return 'published';
    case 'archived': return 'archived';
    default: return 'draft';
  }
}
