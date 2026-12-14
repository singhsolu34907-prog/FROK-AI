"""Local mock AI provider — deterministic, rule-based, runs fully offline.

Clearly labelled Demo Mode. Mirrors extension/src/lib/demo.ts so the
extension and the backend produce comparable demo output.
"""

import re
from typing import Optional

from app.schemas import GenerateRequest, GenerateResult
from app.providers.base import AIProvider

DEVANAGARI = re.compile(r"[\u0900-\u097F]")
LATIN = re.compile(r"[A-Za-z]")
HINGLISH = re.compile(
    r"\b(kaise|kaisa|kaisi|aap|aapko|tum|tumhe|hai|hain|ho|kya|kyu|nahi|nahin|sab|theek|"
    r"achha|acha|bhai|didi|main|mera|meri|tera|apna|kyunki|lekin|phir|abhi|kal|aaj|"
    r"shukriya|dhanyavaad|bilkul|matlab)\b",
    re.IGNORECASE,
)

CASUAL_TO_FORMAL = [
    (r"\bhey\b", "Hello", re.I),
    (r"\bhi there\b", "Hello", re.I),
    (r"\bpls\b|\bplz\b", "please", re.I),
    (r"\bthx\b", "thank you", re.I),
    (r"\bu\b", "you", re.I),
    (r"\br\b", "are", re.I),
    (r"\bcant\b", "cannot", re.I),
    (r"\bdont\b", "do not", re.I),
    (r"\bdidnt\b", "did not", re.I),
    (r"\bwont\b", "will not", re.I),
    (r"\bmsg\b", "message", re.I),
    (r"\basap\b", "as soon as possible", re.I),
    (r"\bbtw\b", "by the way", re.I),
    (r"\btell me\b", "let me know", re.I),
]

TYPO_FIXES = [
    (r"\bdont\b", "don't", re.I),
    (r"\bdidnt\b", "didn't", re.I),
    (r"\bwont\b", "won't", re.I),
    (r"\bcant\b", "can't", re.I),
    (r"\bi\b", "I", 0),
    (r"\bim\b", "I'm", re.I),
]

FILLERS = re.compile(r"\b(just|really|very|actually|basically|literally|kind of|sort of|like)\b,?\s*", re.I)
HEDGES = [re.compile(p, re.I) for p in (r"\bI think\b", r"\bmaybe\b", r"\bperhaps\b", r"\bsort of\b", r"\bkind of\b")]
IMPORTANT = re.compile(r"\d|@|https?://|www\.|[A-Z][a-z]+")


def _apply(text: str, rules) -> str:
    for pattern, rep, *flags in rules:
        f = flags[0] if flags else 0
        text = re.sub(pattern, rep, text, flags=f)
    return text


def _clean(text: str) -> str:
    t = re.sub(r"[ \t]+", " ", text)
    t = re.sub(r"\s+\n", "\n", t).strip()
    t = re.sub(r"\s+([,.!?;:])", r"\1", t)
    # Never break URLs / domains / emails / decimals: only space before an uppercase letter or quote.
    t = re.sub(r"([,.!?;:])(?=[A-Z\"'“(])", r"\1 ", t)
    if t and t[0].islower():
        t = t[0].upper() + t[1:]
    if t and not re.search(r"[.!?\u0964]$", t):
        t += "."
    return t


def _sentences(text: str) -> list[str]:
    return [s.strip() for s in re.split(r"(?<=[.!?\u0964])\s+", text) if s.strip()]


def _words(text: str) -> int:
    return len(re.findall(r"\S+", text.strip()))


def _professional(t: str) -> str:
    out = _apply(t, CASUAL_TO_FORMAL)
    out = FILLERS.sub("", out)
    out = _clean(out)
    if not t.rstrip().endswith("?") and _words(out) > 3 and not re.search(r"thank|regards|sincerely", out, re.I):
        out = re.sub(r"\.$", ", thank you.", out)
    return out


def _friendly(t: str) -> str:
    out = _clean(_apply(t, TYPO_FIXES))
    m = re.match(r"^(hey|hi|hello|hi there|hey there)\b[!,. ]*", out, re.I)
    if m:
        g = m.group(0).lower()
        out = ("Hey! " if g.startswith("hey") else "Hi! ") + out[len(m.group(0)):]
    else:
        out = "Hey! " + out
    return out


def _concise(t: str) -> str:
    sents = _sentences(t)
    if len(sents) <= 1:
        c = _clean(t)
        words = c.split()
        if len(words) > 25:
            keep = words[:8]
            for w in words[8:]:
                if re.search(r"(\d|@|https?://|www\.)", w, re.I) and w not in keep:
                    keep.append(w)
            return " ".join(keep) + " …"
        return c
    kept = [sents[0]] + [s for s in sents[1:] if IMPORTANT.search(s)]
    out = " ".join(kept)
    if len(out) > max(40, len(t) * 0.6):
        out = sents[0]
    return _clean(out)


def _grammar(t: str) -> str:
    return _clean(_apply(t, TYPO_FIXES))


def _clarity(t: str) -> str:
    out = FILLERS.sub("", _apply(t, TYPO_FIXES))
    out = re.sub(r"\butilize\b", "use", out, flags=re.I)
    out = re.sub(r"\bdue to the fact that\b", "because", out, flags=re.I)
    return _clean(out)


def _structure(t: str) -> str:
    sents = _sentences(_apply(t, TYPO_FIXES))
    if len(sents) <= 2:
        return _clean(" ".join(sents))
    return "\n".join(f"{i + 1}. {s}" for i, s in enumerate(sents))


def _bold(t: str) -> str:
    out = _clean(_apply(t, TYPO_FIXES))
    out = re.sub(r"\bgood\b", "great", out, flags=re.I)
    out = re.sub(r"\bokay\b|\bok\b", "solid", out, flags=re.I)
    out = re.sub(r"\bimportant\b", "critical", out, flags=re.I)
    if "!" not in out:
        out = re.sub(r"\.$", "!", out)
    return out


def _persuasive(t: str) -> str:
    out = _clean(_apply(t, TYPO_FIXES))
    if not re.match(r"^\s*(imagine|here's)", out, re.I):
        out = "Here's why this matters: " + out[0].lower() + out[1:]
    return out


def _storytelling(t: str) -> str:
    out = _clean(_apply(t, TYPO_FIXES))
    if not re.match(r"^\s*(picture|imagine|once)", out, re.I):
        out = "Picture this — " + out[0].lower() + out[1:]
    return out


def _reply(kind: str, original: str) -> str:
    ref = (_sentences(original) or [original])[0]
    short = ref[:60].strip() + "…" if len(ref) > 60 else ref
    if kind == "accept":
        return f'Sounds good — thanks for the note on "{short}". I\'ll go ahead and confirm.'
    if kind == "decline":
        return f'Thanks for thinking of me regarding "{short}", but I won\'t be able to make it this time. Hope it goes well!'
    return f'Thanks for the message about "{short}". Could you share a bit more detail so I can give you a proper answer?'


def _confident(t: str) -> str:
    out = _apply(t, TYPO_FIXES)
    for h in HEDGES:
        out = h.sub("", out)
    out = _clean(re.sub(r"\s{2,}", " ", out))
    if not re.search(r"I'm confident|I'm sure|This will", out, re.I) and _words(out) > 6:
        out = re.sub(r"\.$", ". I'm confident we can make this work.", out)
    return out


def _polite(t: str) -> str:
    out = _clean(_apply(t, TYPO_FIXES))
    if not re.search(r"\bplease\b", out, re.I) and out.rstrip().endswith("?"):
        out = re.sub(r"\?\s*$", ", please?", out)
    if not re.search(r"thank|thanks", out, re.I):
        out = re.sub(r"\.$", ". Thank you.", out)
    return out


def _diplomatic(t: str) -> str:
    out = _apply(t, TYPO_FIXES)
    out = re.sub(r"\byou (didn't|did not|never|always)\b", "it seems that", out, flags=re.I)
    out = re.sub(r"\bproblem\b", "situation", out, flags=re.I)
    out = re.sub(r"\byou('re| are) wrong\b", "we may see this differently", out, flags=re.I)
    out = _clean(out)
    if not re.search(r"appreciate|understand", out, re.I):
        out = "I appreciate your perspective. " + out
    return out


BUILDERS = {
    "professional": _professional,
    "friendly": _friendly,
    "concise": _concise,
    "grammar": _grammar,
    "clarity": _clarity,
    "structure": _structure,
    "bold": _bold,
    "persuasive": _persuasive,
    "storytelling": _storytelling,
    "confident": _confident,
    "polite": _polite,
    "diplomatic": _diplomatic,
}


def detect_language(text: str) -> str:
    deva = len(DEVANAGARI.findall(text))
    latin = len(LATIN.findall(text))
    if deva == 0:
        if latin == 0:
            return "auto"
        hits = {m.lower() for m in HINGLISH.findall(text)}
        return "hinglish" if len(hits) >= 2 else "en"
    return "hinglish" if latin > deva else "hi"


def estimate_tokens(text: str) -> int:
    return max(1, (len(text) + 3) // 4)


class MockProvider(AIProvider):
    name = "local-demo-mock"
    is_demo = True

    async def generate_one(self, text: str, variant: str, mode: str, custom_instruction: Optional[str]) -> str:
        if variant in ("accept", "decline", "clarify"):
            return _reply(variant, text)
        builder = BUILDERS.get(variant)
        if builder is None:
            # Custom instructions in demo mode fall back to a rewrite tone so
            # the user still gets distinct possibilities (labelled as demo).
            builder = BUILDERS["professional"]
        return builder(text)

    async def generate(self, request: GenerateRequest) -> list[GenerateResult]:
        results = []
        for v in request.variants:
            text = await self.generate_one(request.text, v, request.mode, request.custom_instruction)
            results.append(GenerateResult(variant=v, text=text))
        return results
