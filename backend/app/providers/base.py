from abc import ABC, abstractmethod

from ..schemas import GenerateRequest, GenerateResult


class AIProvider(ABC):
    """Provider-independent AI interface.

    Production generation uses Groq.
    """

    name: str = "abstract"


    @abstractmethod
    async def generate(self, request: GenerateRequest) -> list[GenerateResult]:
        """Generate all requested variants. May raise; callers handle retries."""
        raise NotImplementedError

    @abstractmethod
    async def generate_one(self, text: str, variant: str, mode: str, custom_instruction: str | None) -> str:
        raise NotImplementedError
