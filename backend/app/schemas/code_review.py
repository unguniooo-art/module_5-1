"""
Pydantic schemas for AI Code Review feature.
"""

from typing import List, Literal, Optional

from pydantic import BaseModel, Field


class CodeReviewRequest(BaseModel):
    """
    Request schema for code review.

    Attributes:
        code: The source code to review (1-50000 characters)
        language: Optional programming language hint
        review_type: Type of review to perform
    """
    code: str = Field(
        ...,
        min_length=1,
        max_length=50000,
        description="Source code to review"
    )
    language: Optional[str] = Field(
        default=None,
        description="Programming language hint (e.g., 'python', 'javascript')"
    )
    review_type: Literal["full", "quick", "refactor_only"] = Field(
        default="full",
        description="Type of review: 'full' (comprehensive), 'quick' (brief), 'refactor_only' (refactoring suggestions only)"
    )


class CodeIssue(BaseModel):
    """
    Represents a single issue found in the code.

    Attributes:
        severity: Issue severity level
        category: Issue category (e.g., 'security', 'performance', 'style')
        description: Detailed description of the issue
        line: Optional line number where the issue occurs
        suggestion: Suggested fix or improvement
        problem_code: Optional code snippet showing the problematic code
        fixed_code: Optional code snippet showing the fixed version
    """
    severity: Literal["high", "medium", "low"] = Field(
        ...,
        description="Issue severity level"
    )
    category: str = Field(
        ...,
        description="Issue category (e.g., 'security', 'performance', 'style', 'best_practice')"
    )
    description: str = Field(
        ...,
        description="Detailed description of the issue"
    )
    line: Optional[int] = Field(
        default=None,
        description="Line number where the issue occurs (1-indexed)"
    )
    suggestion: str = Field(
        ...,
        description="Suggested fix or improvement"
    )
    problem_code: Optional[str] = Field(
        default=None,
        description="Code snippet showing the problematic code"
    )
    fixed_code: Optional[str] = Field(
        default=None,
        description="Code snippet showing how the code should be fixed"
    )


class RefactoringSuggestion(BaseModel):
    """
    Represents a refactoring suggestion for the code.

    Attributes:
        title: Brief title of the refactoring suggestion
        description: Detailed description of what to refactor and why
        code_example: Optional example code showing the refactored version
    """
    title: str = Field(
        ...,
        description="Brief title of the refactoring suggestion"
    )
    description: str = Field(
        ...,
        description="Detailed description of what to refactor and why"
    )
    code_example: Optional[str] = Field(
        default=None,
        description="Example code showing the refactored version"
    )


class CodeReviewResponse(BaseModel):
    """
    Response schema for code review results.

    Attributes:
        summary: Overall summary of the code review
        issues: List of issues found in the code
        refactoring_suggestions: List of refactoring suggestions
        score: Optional quality score (0-100)
        language_detected: Detected programming language
        refactored_code: Complete refactored version of the code with all improvements applied
    """
    summary: str = Field(
        ...,
        description="Overall summary of the code review"
    )
    issues: List[CodeIssue] = Field(
        default_factory=list,
        description="List of issues found in the code"
    )
    refactoring_suggestions: List[RefactoringSuggestion] = Field(
        default_factory=list,
        description="List of refactoring suggestions"
    )
    score: Optional[float] = Field(
        default=None,
        ge=0,
        le=100,
        description="Overall code quality score (0-100)"
    )
    language_detected: Optional[str] = Field(
        default=None,
        description="Detected programming language"
    )
    refactored_code: Optional[str] = Field(
        default=None,
        description="Complete refactored version of the code with all improvements applied"
    )


class CodeReviewHealthResponse(BaseModel):
    """
    Response schema for health check endpoint.
    """
    status: str = Field(..., description="Service status")
    api_key_configured: bool = Field(..., description="Whether API key is configured")
    message: str = Field(..., description="Status message")
