"""
Model Card & Benchmark Test Cases Router:
Exposes /api/model-card and /api/test-cases/run without altering existing pages.
"""

from fastapi import APIRouter
from app.services.model_card_service import get_full_model_card
from app.services.test_cases_service import BENCHMARK_SCENARIOS, run_benchmark_test_cases

router = APIRouter(prefix="/api", tags=["Model Evaluation & Benchmarks"])


@router.get("/model-card")
async def api_get_model_card(refresh: bool = False):
    """Returns genuine computed evaluation metrics and 'not computed' for unmeasured fields."""
    return get_full_model_card(force_recompute=refresh)


@router.get("/test-cases/scenarios")
async def api_list_test_cases():
    """Returns the 10 realistic agronomic benchmark scenario definitions."""
    return {"status": "success", "scenarios": BENCHMARK_SCENARIOS}


@router.post("/test-cases/run")
@router.get("/test-cases/run")
async def api_run_test_cases():
    """Executes all 10 scenarios live through the decision engine and returns pass/fail matrix."""
    return run_benchmark_test_cases()
