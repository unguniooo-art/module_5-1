"""
API Router for AI Code Review endpoints.
"""

from fastapi import APIRouter, Depends, HTTPException, status

from app.models.user import User
from app.schemas.code_review import (
    CodeReviewRequest,
    CodeReviewResponse,
    CodeReviewHealthResponse,
)
from app.services.ai_service import (
    AIService,
    get_ai_service,
    APIKeyMissingError,
    APICallError,
    JSONParseError,
    RateLimitError,
)
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/api/code-review", tags=["code-review"])


@router.post("", response_model=CodeReviewResponse)
async def review_code(
    request: CodeReviewRequest,
    current_user: User = Depends(get_current_user),
    ai_service: AIService = Depends(get_ai_service),
):
    """
    Perform AI-powered code review.

    This endpoint accepts source code and returns a comprehensive review
    including issues found, refactoring suggestions, and an overall quality score.

    **Authentication Required**: Bearer token in Authorization header.

    **Request Body**:
    - `code`: Source code to review (1-50000 characters)
    - `language`: Optional programming language hint
    - `review_type`: Type of review
        - `full`: Comprehensive review (default)
        - `quick`: Brief review focusing on critical issues
        - `refactor_only`: Focus only on refactoring suggestions

    **Response**:
    - `summary`: Overall assessment of the code
    - `issues`: List of issues found with severity, category, and suggestions
    - `refactoring_suggestions`: List of refactoring recommendations
    - `score`: Quality score (0-100)
    - `language_detected`: Detected programming language
    """
    try:
        result = await ai_service.review_code(
            code=request.code,
            language=request.language,
            review_type=request.review_type,
        )

        return CodeReviewResponse(**result)

    except APIKeyMissingError as e:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(e),
        )
    except RateLimitError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=str(e),
        )
    except JSONParseError as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to parse AI response: {str(e)}",
        )
    except APICallError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI service error: {str(e)}",
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Unexpected error: {str(e)}",
        )


@router.get("/health", response_model=CodeReviewHealthResponse)
async def health_check(
    current_user: User = Depends(get_current_user),
    ai_service: AIService = Depends(get_ai_service),
):
    """
    Check the health status of the code review service.

    **Authentication Required**: Bearer token in Authorization header.

    Returns the service status and whether the API key is properly configured.
    """
    api_key_configured = ai_service.is_api_key_configured()

    if api_key_configured:
        return CodeReviewHealthResponse(
            status="healthy",
            api_key_configured=True,
            message="Code review service is ready.",
        )
    else:
        return CodeReviewHealthResponse(
            status="degraded",
            api_key_configured=False,
            message="ANTHROPIC_API_KEY is not configured. Please set it in backend/.env file.",
        )
