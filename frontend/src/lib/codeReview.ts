import { fetchWithAuth } from './auth';

/**
 * Code review request type
 */
export type ReviewType = 'full' | 'quick' | 'refactor_only';

/**
 * Code review request interface
 */
export interface CodeReviewRequest {
  code: string;
  language?: string;
  review_type: ReviewType;
}

/**
 * Code issue found during review
 */
export interface CodeIssue {
  line_number?: number;
  severity: 'high' | 'medium' | 'low';
  category: string;
  description: string;
  suggestion: string;
}

/**
 * Refactoring suggestion
 */
export interface RefactoringSuggestion {
  title: string;
  description: string;
  before_code?: string;
  after_code?: string;
}

/**
 * Code review response
 */
export interface CodeReviewResponse {
  score: number;
  summary: string;
  issues: CodeIssue[];
  refactoring_suggestions: RefactoringSuggestion[];
  reviewed_at: string;
  refactored_code?: string;
}

/**
 * Submit code for AI review
 */
export async function submitCodeReview(
  request: CodeReviewRequest
): Promise<CodeReviewResponse> {
  const response = await fetchWithAuth('/api/code-review', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    if (response.status === 401) {
      throw new Error('Authentication required. Please log in.');
    } else if (response.status === 422) {
      throw new Error(errorData.detail || 'Invalid request data.');
    } else {
      throw new Error(
        errorData.detail || `Code review failed with status ${response.status}`
      );
    }
  }

  return response.json();
}
