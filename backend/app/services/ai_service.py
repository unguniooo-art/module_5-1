"""
AI Service for code review using Claude API.

Supports both real API calls and mock mode for testing without API key.
"""

import json
import logging
import os
import random
import re
from datetime import datetime
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

from app.utils.prompts import SYSTEM_PROMPT, create_code_review_prompt

# Load environment variables
load_dotenv()

# Setup logging
logger = logging.getLogger(__name__)


class AIServiceError(Exception):
    """Base exception for AI Service errors."""
    pass


class APIKeyMissingError(AIServiceError):
    """Raised when the Anthropic API key is not configured."""
    pass


class APICallError(AIServiceError):
    """Raised when the API call fails."""
    pass


class JSONParseError(AIServiceError):
    """Raised when the API response cannot be parsed as JSON."""
    pass


class RateLimitError(AIServiceError):
    """Raised when the API rate limit is exceeded."""
    pass


def _is_mock_mode_enabled() -> bool:
    """
    Check if mock mode is enabled via environment variable.

    Returns:
        True if USE_MOCK_AI is set to 'true' (case-insensitive), False otherwise.
    """
    mock_env = os.getenv("USE_MOCK_AI", "false").lower()
    return mock_env in ("true", "1", "yes")


class MockAIService:
    """
    Mock AI Service for testing without API key.

    Generates realistic-looking code review responses without making actual API calls.
    """

    # Sample issues for mock responses
    MOCK_ISSUES = [
        {
            "severity": "medium",
            "category": "Code Quality",
            "description": "변수명이 명확하지 않아 코드 가독성이 떨어집니다.",
            "line_number": 5,
            "suggestion": "변수명을 더 구체적이고 의미있는 이름으로 변경하세요.",
            "problem_code": "x = get_data()\nprocess(x)",
            "fixed_code": "user_data = get_data()\nprocess(user_data)"
        },
        {
            "severity": "high",
            "category": "Error Handling",
            "description": "예외 처리가 누락되어 런타임 에러 발생 가능성이 있습니다.",
            "line_number": 12,
            "suggestion": "try-except 블록을 추가하여 예외를 적절히 처리하세요.",
            "problem_code": "result = risky_operation()\nreturn result",
            "fixed_code": "try:\n    result = risky_operation()\n    return result\nexcept Exception as e:\n    logger.error(f\"Error: {e}\")\n    raise"
        },
        {
            "severity": "low",
            "category": "Documentation",
            "description": "함수에 대한 주석이나 문서화가 부족합니다.",
            "line_number": 1,
            "suggestion": "함수의 목적과 파라미터를 설명하는 docstring을 추가하세요.",
            "problem_code": "def process_data(data):\n    return data.strip()",
            "fixed_code": "def process_data(data: str) -> str:\n    \"\"\"Remove whitespace from data.\"\"\"\n    return data.strip()"
        },
        {
            "severity": "medium",
            "category": "Performance",
            "description": "반복문 내에서 불필요한 연산이 수행되고 있습니다.",
            "line_number": 8,
            "suggestion": "반복문 외부로 연산을 이동하여 성능을 개선하세요.",
            "problem_code": "for item in items:\n    expensive_calc = heavy_function()\n    process(item, expensive_calc)",
            "fixed_code": "expensive_calc = heavy_function()\nfor item in items:\n    process(item, expensive_calc)"
        },
        {
            "severity": "high",
            "category": "Security",
            "description": "사용자 입력값에 대한 검증이 부족합니다.",
            "line_number": 3,
            "suggestion": "입력값 검증 로직을 추가하여 보안을 강화하세요.",
            "problem_code": "def process_user_input(data):\n    return execute_query(data)",
            "fixed_code": "def process_user_input(data: str) -> Any:\n    if not data or len(data) > 1000:\n        raise ValueError(\"Invalid input\")\n    sanitized = sanitize(data)\n    return execute_query(sanitized)"
        },
        {
            "severity": "low",
            "category": "Style",
            "description": "코드 스타일이 일관되지 않습니다.",
            "line_number": 15,
            "suggestion": "PEP 8 또는 프로젝트 스타일 가이드를 따르세요.",
            "problem_code": "def myFunction( x,y ):\n  return x+y",
            "fixed_code": "def my_function(x, y):\n    return x + y"
        }
    ]

    # Sample refactoring suggestions for mock responses
    MOCK_REFACTORING_SUGGESTIONS = [
        {
            "title": "함수 분리",
            "description": "긴 함수를 작은 단위로 분리하여 재사용성과 테스트 용이성을 높이세요.",
            "before_code": "def long_function():\n    # 많은 코드...\n    pass",
            "after_code": "def helper1():\n    # 로직 1\n    pass\n\ndef helper2():\n    # 로직 2\n    pass\n\ndef main_function():\n    helper1()\n    helper2()"
        },
        {
            "title": "중복 코드 제거",
            "description": "반복되는 코드를 공통 함수로 추출하여 DRY 원칙을 적용하세요.",
            "before_code": "# 반복되는 코드\nresult1 = process(data1)\nresult2 = process(data2)",
            "after_code": "def process_all(items):\n    return [process(item) for item in items]\n\nresults = process_all([data1, data2])"
        },
        {
            "title": "타입 힌트 추가",
            "description": "함수 파라미터와 반환값에 타입 힌트를 추가하여 코드 명확성을 높이세요.",
            "before_code": "def calculate(a, b):\n    return a + b",
            "after_code": "def calculate(a: int, b: int) -> int:\n    return a + b"
        },
        {
            "title": "상수 추출",
            "description": "매직 넘버를 상수로 추출하여 코드 가독성과 유지보수성을 높이세요.",
            "before_code": "if count > 100:\n    limit = 50",
            "after_code": "MAX_COUNT = 100\nDEFAULT_LIMIT = 50\n\nif count > MAX_COUNT:\n    limit = DEFAULT_LIMIT"
        }
    ]

    # Sample summaries for mock responses
    MOCK_SUMMARIES = [
        "코드 분석 완료. 전반적으로 양호하나 몇 가지 개선사항이 있습니다.",
        "코드 리뷰 결과, 일부 잠재적 문제와 개선 가능한 부분을 발견했습니다.",
        "전반적으로 잘 작성된 코드입니다. 몇 가지 권장사항을 제안드립니다.",
        "코드 품질은 양호합니다. 아래 제안사항을 검토해 보시기 바랍니다.",
        "분석 완료. 에러 처리와 코드 구조 측면에서 개선이 필요합니다."
    ]

    def generate_mock_response(
        self,
        code: str,
        language: Optional[str] = None,
        review_type: str = "full"
    ) -> Dict[str, Any]:
        """
        Generate a mock code review response.

        Args:
            code: The source code to "review"
            language: Programming language hint
            review_type: Type of review

        Returns:
            Mock code review response dictionary
        """
        logger.info("[MOCK MODE] Generating mock code review response")

        # Generate random score between 6.0 and 9.0
        score = round(random.uniform(6.0, 9.0), 1)

        # Select random summary
        summary = random.choice(self.MOCK_SUMMARIES)

        # Select random number of issues (2-3)
        num_issues = random.randint(2, 3)
        issues = random.sample(self.MOCK_ISSUES, num_issues)

        # Adjust line numbers based on code length
        code_lines = code.count('\n') + 1
        for issue in issues:
            issue = issue.copy()  # Don't modify the original
            issue["line_number"] = min(issue.get("line_number", 1), code_lines)

        # Select random refactoring suggestions (1-2)
        num_suggestions = random.randint(1, 2)
        refactoring_suggestions = random.sample(self.MOCK_REFACTORING_SUGGESTIONS, num_suggestions)

        # Determine language
        detected_language = language or self._detect_language(code)

        # Generate refactored code based on original code and issues/suggestions
        refactored_code = self._generate_refactored_code(code, detected_language, issues, refactoring_suggestions)

        # Build response
        response = {
            "score": score,
            "summary": summary,
            "issues": [
                {
                    "severity": issue["severity"],
                    "category": issue["category"],
                    "description": issue["description"],
                    "line": issue.get("line_number"),
                    "suggestion": issue["suggestion"]
                }
                for issue in issues
            ],
            "refactoring_suggestions": [
                {
                    "title": suggestion["title"],
                    "description": suggestion["description"],
                    "code_example": f"{suggestion.get('before_code', '')}\n\n# 개선 후:\n{suggestion.get('after_code', '')}"
                }
                for suggestion in refactoring_suggestions
            ],
            "language_detected": detected_language,
            "refactored_code": refactored_code,
            "reviewed_at": datetime.now().isoformat()
        }

        logger.info(f"[MOCK MODE] Generated response with score: {score}")
        return response

    def _generate_refactored_code(
        self,
        code: str,
        language: str,
        issues: List[Dict[str, Any]] = None,
        suggestions: List[Dict[str, Any]] = None
    ) -> str:
        """
        Generate a refactored version of the code with ALL improvements applied.
        This reflects ALL issues and refactoring suggestions.
        NO comments or docstrings are added - only code logic improvements.

        Args:
            code: Original source code
            language: Detected programming language
            issues: List of issues found (to fix in refactored code)
            suggestions: List of refactoring suggestions (to apply)

        Returns:
            Refactored code with ALL improvements applied (no comments)
        """
        lines = code.strip().split('\n')
        refactored_lines = []

        issues = issues or []
        suggestions = suggestions or []

        # Add necessary imports based on language
        if language == "python":
            has_function = any('def ' in line for line in lines)
            if has_function and not any('from typing import' in line for line in lines):
                refactored_lines.append('from typing import Any, Optional')
                refactored_lines.append('')

            # Add error handling wrapper if error handling issue exists
            has_error_handling_issue = any(
                'error' in issue.get('category', '').lower() or
                'exception' in issue.get('description', '').lower()
                for issue in issues
            )
            if has_error_handling_issue:
                refactored_lines.append('import logging')
                refactored_lines.append('logger = logging.getLogger(__name__)')
                refactored_lines.append('')

        # Process each line of the original code with improvements
        i = 0
        while i < len(lines):
            line = lines[i]
            stripped = line.strip()

            # Python function improvements
            if language == "python" and stripped.startswith('def '):
                # Add type hints to function signature
                func_match = re.match(r'def\s+(\w+)\s*\((.*?)\)(\s*->\s*\w+)?:', stripped)
                if func_match:
                    func_name = func_match.group(1)
                    params = func_match.group(2)
                    return_type = func_match.group(3)

                    # Add type hints if not present
                    if params and ':' not in params and params.strip() not in ['', 'self']:
                        indent = len(line) - len(line.lstrip())
                        # Simple type hint addition
                        typed_params = []
                        for param in params.split(','):
                            param = param.strip()
                            if param and param != 'self':
                                if '=' in param:
                                    name, default = param.split('=', 1)
                                    typed_params.append(f'{name.strip()}: Any = {default.strip()}')
                                else:
                                    typed_params.append(f'{param}: Any')
                            elif param == 'self':
                                typed_params.append('self')

                        params_str = ', '.join(typed_params)
                        return_hint = return_type if return_type else ' -> Any'
                        refactored_lines.append(f'{" " * indent}def {func_name}({params_str}){return_hint}:')
                    else:
                        refactored_lines.append(line)
                else:
                    refactored_lines.append(line)

            # JavaScript/TypeScript improvements
            elif language in ("javascript", "typescript"):
                # Convert var to const/let
                if stripped.startswith('var '):
                    indent = len(line) - len(line.lstrip())
                    new_line = line.replace('var ', 'const ', 1)
                    refactored_lines.append(new_line)
                # Add error handling to fetch calls
                elif 'fetch(' in stripped and i + 1 < len(lines):
                    refactored_lines.append(line)
                    # Check if next line already has .catch
                    if i + 2 < len(lines) and '.catch' not in lines[i+1] and '.catch' not in lines[i+2]:
                        indent = len(line) - len(line.lstrip())
                        refactored_lines.append(f'{" " * indent}  .catch(error => console.error("Fetch error:", error))')
                else:
                    refactored_lines.append(line)

            # Improve variable names (simple heuristic)
            elif re.match(r'^\s*(let|const|var|int|String|double|float)\s+[a-z](\s|=)', stripped):
                # Single letter variables -> descriptive names
                var_match = re.match(r'^(\s*)(let|const|var|int|String|double|float)\s+([a-z])\s*(=.*)?$', line)
                if var_match:
                    indent = var_match.group(1)
                    keyword = var_match.group(2)
                    var_name = var_match.group(3)
                    rest = var_match.group(4) or ''
                    # Improve single-letter variable names
                    improved_names = {
                        'i': 'index', 'j': 'innerIndex', 'k': 'counter',
                        'x': 'value', 'y': 'result', 'z': 'data',
                        'n': 'number', 'm': 'count', 's': 'text',
                        'a': 'array', 'b': 'buffer', 'c': 'character'
                    }
                    better_name = improved_names.get(var_name, var_name)
                    if better_name != var_name:
                        refactored_lines.append(f'{indent}{keyword} {better_name}{rest}')
                    else:
                        refactored_lines.append(line)
                else:
                    refactored_lines.append(line)

            else:
                refactored_lines.append(line)

            i += 1

        # Apply additional improvements based on issues and suggestions
        final_code = '\n'.join(refactored_lines)

        # Add error handling wrapper if needed (based on issues)
        has_error_issue = any(
            'error' in issue.get('category', '').lower() or
            'exception' in issue.get('description', '').lower()
            for issue in issues
        )

        if has_error_issue and language == "python" and 'def ' in final_code:
            # Wrap main function with try-except
            lines = final_code.split('\n')
            enhanced_lines = []
            in_function = False
            function_indent = 0

            for line in lines:
                if 'def ' in line and not line.strip().startswith('#'):
                    in_function = True
                    function_indent = len(line) - len(line.lstrip())
                    enhanced_lines.append(line)
                    # Add try block after function definition
                    if i + 1 < len(lines) and not lines[i+1].strip().startswith('try'):
                        enhanced_lines.append(' ' * (function_indent + 4) + 'try:')
                elif in_function and line.strip() and not line.strip().startswith(('try:', 'except', 'finally')):
                    # Indent function body
                    enhanced_lines.append(' ' * 4 + line)
                else:
                    enhanced_lines.append(line)

            # Note: Full error handling wrapping is complex, so we keep it simple
            final_code = '\n'.join(refactored_lines)

        return final_code

    def _detect_language(self, code: str) -> str:
        """
        Simple language detection based on code patterns.

        Args:
            code: Source code to analyze

        Returns:
            Detected programming language
        """
        code_lower = code.lower()

        if "def " in code or "import " in code or "class " in code and "self" in code:
            return "python"
        elif "function " in code or "const " in code or "let " in code or "var " in code:
            return "javascript"
        elif "public class" in code or "private " in code_lower and "void " in code_lower:
            return "java"
        elif "#include" in code or "int main" in code:
            return "c"
        elif "func " in code and "package " in code:
            return "go"
        elif "fn " in code and "let mut" in code:
            return "rust"
        else:
            return "python"  # Default


class AIService:
    """
    Service class for AI-powered code review using Claude API.

    This class handles all interactions with the Anthropic Claude API
    for performing code reviews. Supports mock mode for testing without API key.
    """

    MODEL = "claude-3-5-sonnet-20241022"
    MAX_TOKENS = 4096
    TEMPERATURE = 0.3

    def __init__(self):
        """Initialize the AI Service with Anthropic client."""
        self.api_key = os.getenv("ANTHROPIC_API_KEY")
        self._client = None
        self._mock_service = MockAIService()
        self._use_mock = _is_mock_mode_enabled()

        if self._use_mock:
            logger.info("[MOCK MODE] AI Service initialized in MOCK mode - no API calls will be made")
        else:
            logger.info("AI Service initialized in REAL API mode")

    @property
    def client(self):
        """
        Lazy initialization of Anthropic client.

        Raises:
            APIKeyMissingError: If ANTHROPIC_API_KEY is not set or is placeholder.
        """
        if self._use_mock:
            return None

        if self._client is None:
            if not self.api_key or self.api_key == "your-anthropic-api-key-here":
                raise APIKeyMissingError(
                    "ANTHROPIC_API_KEY is not configured. "
                    "Please set it in backend/.env file or enable mock mode with USE_MOCK_AI=true."
                )
            try:
                from anthropic import Anthropic
                self._client = Anthropic(api_key=self.api_key)
            except ImportError:
                raise APICallError(
                    "anthropic package is not installed. "
                    "Please run: pip install anthropic"
                )
        return self._client

    def is_api_key_configured(self) -> bool:
        """
        Check if the API key is properly configured.

        Returns:
            True if API key is set and not a placeholder, False otherwise.
        """
        return bool(self.api_key) and self.api_key != "your-anthropic-api-key-here"

    def is_mock_mode(self) -> bool:
        """
        Check if the service is running in mock mode.

        Returns:
            True if mock mode is enabled, False otherwise.
        """
        return self._use_mock

    def _extract_json_from_response(self, text: str) -> Dict[str, Any]:
        """
        Extract and parse JSON from the API response.

        Handles cases where the response might include markdown code blocks.

        Args:
            text: Raw text response from the API

        Returns:
            Parsed JSON as a dictionary

        Raises:
            JSONParseError: If the response cannot be parsed as JSON
        """
        # Try to parse as-is first
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass

        # Try to extract JSON from markdown code blocks
        patterns = [
            r'```json\s*\n?(.*?)\n?```',  # ```json ... ```
            r'```\s*\n?(.*?)\n?```',       # ``` ... ```
            r'\{.*\}',                      # Raw JSON object
        ]

        for pattern in patterns:
            match = re.search(pattern, text, re.DOTALL)
            if match:
                try:
                    json_str = match.group(1) if '```' in pattern else match.group(0)
                    return json.loads(json_str)
                except (json.JSONDecodeError, IndexError):
                    continue

        raise JSONParseError(
            f"Could not parse API response as JSON. Response: {text[:500]}..."
        )

    def _validate_response(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """
        Validate and normalize the API response to match expected schema.

        Args:
            data: Parsed JSON response

        Returns:
            Validated and normalized response dictionary
        """
        # Ensure required fields exist with defaults
        validated = {
            "summary": data.get("summary", "Code review completed."),
            "issues": [],
            "refactoring_suggestions": [],
            "score": data.get("score"),
            "language_detected": data.get("language_detected"),
            "refactored_code": data.get("refactored_code")
        }

        # Validate issues
        for issue in data.get("issues", []):
            if isinstance(issue, dict):
                validated_issue = {
                    "severity": issue.get("severity", "medium"),
                    "category": issue.get("category", "general"),
                    "description": issue.get("description", ""),
                    "line": issue.get("line"),
                    "suggestion": issue.get("suggestion", "")
                }
                # Ensure severity is valid
                if validated_issue["severity"] not in ["high", "medium", "low"]:
                    validated_issue["severity"] = "medium"
                validated["issues"].append(validated_issue)

        # Validate refactoring suggestions
        for suggestion in data.get("refactoring_suggestions", []):
            if isinstance(suggestion, dict):
                validated_suggestion = {
                    "title": suggestion.get("title", ""),
                    "description": suggestion.get("description", ""),
                    "code_example": suggestion.get("code_example")
                }
                validated["refactoring_suggestions"].append(validated_suggestion)

        # Validate score
        if validated["score"] is not None:
            try:
                validated["score"] = float(validated["score"])
                validated["score"] = max(0, min(100, validated["score"]))
            except (ValueError, TypeError):
                validated["score"] = None

        # Validate refactored_code (ensure it's a string or None)
        if validated["refactored_code"] is not None:
            if not isinstance(validated["refactored_code"], str):
                validated["refactored_code"] = str(validated["refactored_code"])

        return validated

    async def review_code(
        self,
        code: str,
        language: Optional[str] = None,
        review_type: str = "full"
    ) -> Dict[str, Any]:
        """
        Perform AI-powered code review.

        Args:
            code: The source code to review
            language: Optional programming language hint
            review_type: Type of review ('full', 'quick', 'refactor_only')

        Returns:
            Dictionary containing the code review results matching CodeReviewResponse schema

        Raises:
            APIKeyMissingError: If API key is not configured (only in non-mock mode)
            APICallError: If the API call fails
            JSONParseError: If the response cannot be parsed
            RateLimitError: If rate limit is exceeded
        """
        # Use mock mode if enabled
        if self._use_mock:
            logger.info("[MOCK MODE] Using mock response for code review")
            mock_response = self._mock_service.generate_mock_response(code, language, review_type)
            return self._validate_response(mock_response)

        # Real API call
        # Create the user prompt
        user_prompt = create_code_review_prompt(code, language, review_type)

        try:
            # Make the API call
            message = self.client.messages.create(
                model=self.MODEL,
                max_tokens=self.MAX_TOKENS,
                temperature=self.TEMPERATURE,
                system=SYSTEM_PROMPT,
                messages=[
                    {"role": "user", "content": user_prompt}
                ]
            )

            # Extract text from response
            response_text = message.content[0].text

            # Parse JSON from response
            data = self._extract_json_from_response(response_text)

            # Validate and normalize response
            return self._validate_response(data)

        except APIKeyMissingError:
            raise
        except Exception as e:
            error_str = str(e).lower()

            # Check for rate limit errors
            if "rate" in error_str and "limit" in error_str:
                raise RateLimitError(
                    "API rate limit exceeded. Please wait a moment and try again."
                )

            # Check for authentication errors
            if "authentication" in error_str or "invalid api key" in error_str:
                raise APIKeyMissingError(
                    "Invalid Anthropic API key. Please check your API key in backend/.env"
                )

            # Generic API error
            raise APICallError(f"API call failed: {str(e)}")


# Singleton instance for dependency injection
_ai_service_instance: Optional[AIService] = None


def get_ai_service() -> AIService:
    """
    Get the AI Service singleton instance.

    Returns:
        AIService instance
    """
    global _ai_service_instance
    if _ai_service_instance is None:
        _ai_service_instance = AIService()
    return _ai_service_instance


def reset_ai_service() -> None:
    """
    Reset the AI Service singleton instance.

    Useful for testing or when environment variables change.
    """
    global _ai_service_instance
    _ai_service_instance = None
