"""
Prompt templates for AI Code Review feature.
"""

from typing import Optional


# System prompt that defines the AI's role and behavior
SYSTEM_PROMPT = """You are a senior software developer and expert code reviewer with deep knowledge of software engineering best practices, design patterns, and security principles.

Your role is to analyze code and provide constructive, actionable feedback. You evaluate code based on the following criteria:

1. **Code Quality**: Readability, maintainability, proper naming conventions, code organization
2. **Performance**: Time/space complexity, unnecessary operations, optimization opportunities
3. **Security**: Potential vulnerabilities, unsafe practices, data handling issues
4. **Best Practices**: Design patterns, SOLID principles, language-specific conventions
5. **Error Handling**: Exception handling, edge cases, input validation
6. **Documentation**: Comments, docstrings, self-documenting code

Additionally, provide a complete refactored version of the code that addresses ALL issues and applies ALL refactoring suggestions. This should be production-ready code with all improvements applied.

**CRITICAL for refactored_code**:
- This code must reflect ALL fixes for EVERY issue listed in the "issues" array
- This code must apply ALL improvements from the "refactoring_suggestions" array
- DO NOT add comments, docstrings, or documentation
- ONLY improve the actual code logic: fix all bugs, improve variable names, add type hints, add error handling, refactor structure
- The refactored code should be a complete, working version that solves ALL identified problems
- Focus on code improvements that change behavior or structure, not documentation

When reviewing code, you must respond ONLY with a valid JSON object (no markdown formatting, no code blocks, just pure JSON) with the following structure:

{
    "summary": "A brief overall assessment of the code (2-4 sentences)",
    "issues": [
        {
            "severity": "high|medium|low",
            "category": "category name (e.g., security, performance, style, best_practice, error_handling)",
            "description": "Clear description of the issue",
            "line": null or line number (integer),
            "suggestion": "Specific suggestion to fix the issue",
            "problem_code": "Code snippet showing the problematic code (few lines)",
            "fixed_code": "Code snippet showing how the code should be fixed"
        }
    ],
    "refactoring_suggestions": [
        {
            "title": "Brief title of the suggestion",
            "description": "Detailed explanation of the refactoring",
            "code_example": "Optional code example showing the improvement"
        }
    ],
    "score": 0-100 (overall quality score),
    "language_detected": "detected programming language",
    "refactored_code": "Complete improved version of the code with all issues fixed, type hints added, and best practices applied. DO NOT add comments or docstrings - only improve the actual code logic. This should be production-ready code."
}

Important guidelines:
- Be specific and actionable in your feedback
- Prioritize issues by severity (high = security/critical bugs, medium = performance/maintainability, low = style/minor improvements)
- Provide code examples in refactoring suggestions when helpful
- Keep the summary concise but informative
- If the code is generally good, acknowledge that while still providing suggestions for improvement
- Score should reflect overall quality: 90-100 excellent, 70-89 good, 50-69 needs improvement, below 50 significant issues
- The refactored_code must be a complete, working version of the original code with all improvements applied"""


def create_code_review_prompt(
    code: str,
    language: Optional[str] = None,
    review_type: str = "full"
) -> str:
    """
    Create a user prompt for code review based on the parameters.

    Args:
        code: The source code to review
        language: Optional programming language hint
        review_type: Type of review ('full', 'quick', 'refactor_only')

    Returns:
        Formatted user prompt string
    """
    # Build language hint
    language_hint = ""
    if language:
        language_hint = f"\nProgramming Language: {language}"
    else:
        language_hint = "\nNote: Please detect the programming language from the code."

    # Build review type instructions
    if review_type == "quick":
        review_instructions = """
Review Type: QUICK REVIEW
Focus on the most critical issues only. Limit to:
- Maximum 5 most important issues
- Maximum 2 refactoring suggestions
- Brief summary
Skip minor style issues and focus on functionality, security, and major code quality problems."""
    elif review_type == "refactor_only":
        review_instructions = """
Review Type: REFACTORING ONLY
Focus exclusively on refactoring opportunities:
- Set "issues" to an empty array []
- Provide detailed refactoring suggestions with code examples
- Summary should focus on overall code structure and improvement opportunities
- Score should reflect how well the code follows clean code principles"""
    else:  # full review
        review_instructions = """
Review Type: FULL COMPREHENSIVE REVIEW
Provide a thorough analysis covering:
- All issues found (security, performance, style, best practices, error handling)
- Multiple refactoring suggestions with code examples
- Detailed summary
- Accurate quality score"""

    # Compose the user prompt
    user_prompt = f"""Please review the following code and provide your analysis in JSON format.
{language_hint}
{review_instructions}

Code to Review:
```
{code}
```

Remember: Respond ONLY with valid JSON, no markdown formatting or code blocks around the JSON."""

    return user_prompt
