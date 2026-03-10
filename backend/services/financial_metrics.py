"""
Financial Metrics Engine

Two paths:
  1. compute_from_llm_extracted()  — for PDF/image documents where the LLM
     already extracted the raw figures (revenue, assets, etc.)
  2. compute()                     — for tabular files (CSV/XLSX/JSON) where
     column names can be mapped to standard financial terms
"""

import logging
import math
from typing import Any, Dict, Optional

import numpy as np
import pandas as pd

logger = logging.getLogger(__name__)


def _safe_div(a, b, default=None):
    try:
        if b and not math.isnan(float(b)) and float(b) != 0:
            return round(float(a) / float(b), 4)
    except Exception:
        pass
    return default


def _n(val) -> Optional[float]:
    """Convert to float, return None on failure."""
    if val is None:
        return None
    try:
        return float(val)
    except (TypeError, ValueError):
        return None


# ── Path 1: LLM-extracted metrics ────────────────────────────────────────────

def compute_from_llm_extracted(llm_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Compute financial ratios from the structured dict returned by
    LLMRouter.extract_financial_metrics().
    All arithmetic is deterministic — the LLM only provides the raw numbers.
    """
    m: Dict[str, Any] = {}

    # ── Pass through raw LLM fields ──────────────────────────────────────────
    for key in [
        "company", "document_type", "period_1_label", "period_2_label",
        "currency", "unit", "revenue", "revenue_prior", "gross_margin",
        "gross_margin_prior", "operating_income", "operating_income_prior",
        "net_income", "net_income_prior", "total_assets", "current_assets",
        "current_liabilities", "total_liabilities", "total_debt", "cash",
        "equity", "eps_basic", "eps_diluted", "operating_expenses",
        "cost_of_goods_sold", "research_and_development",
    ]:
        m[key] = _n(llm_data.get(key))

    # ── Derived ratios ────────────────────────────────────────────────────────
    m["liquidity_ratio"] = _safe_div(m["current_assets"], m["current_liabilities"])
    m["debt_ratio"]      = _safe_div(m["total_debt"], m["total_assets"])

    rev  = m["revenue"]
    revp = m["revenue_prior"]
    if rev is not None and revp is not None and revp != 0:
        m["revenue_growth"] = round((rev - revp) / abs(revp), 4)
    else:
        m["revenue_growth"] = None

    # Gross margin %
    if m["gross_margin"] is not None and rev and rev != 0:
        m["gross_margin_pct"] = round(m["gross_margin"] / rev * 100, 2)
    else:
        m["gross_margin_pct"] = None

    # Net margin %
    ni = m["net_income"]
    if ni is not None and rev and rev != 0:
        m["net_margin_pct"] = round(ni / rev * 100, 2)
    else:
        m["net_margin_pct"] = None

    # ── Stress Score ─────────────────────────────────────────────────────────
    debt_r      = m["debt_ratio"]   or 0.0
    liq_r       = m["liquidity_ratio"] or 1.0
    rev_growth  = m["revenue_growth"] or 0.0
    liq_penalty = max(0.0, 1.0 - min(liq_r, 3.0) / 3.0)
    rev_penalty = max(0.0, -rev_growth)   # penalise revenue decline

    stress = (
        0.3 * min(debt_r, 1.0)
        + 0.25 * liq_penalty
        + 0.25 * min(rev_penalty, 1.0)
        # anomaly_density added later
    )
    m["stress_score"] = round(min(stress, 1.0), 4)

    # ── Compliance Score ─────────────────────────────────────────────────────
    compliance = 100.0
    if m["debt_ratio"] is not None and m["debt_ratio"] > 0.7:
        compliance -= 20
    if m["liquidity_ratio"] is not None and m["liquidity_ratio"] < 1.0:
        compliance -= 20
    if rev_growth < -0.05:
        compliance -= 15
    m["compliance_score"] = max(round(compliance, 1), 0.0)

    return m


# ── Path 2: Column-mapping (CSV / XLSX / JSON) ────────────────────────────────

class FinancialMetricsEngine:
    def compute(self, df: pd.DataFrame, column_mapping: Dict[str, str]) -> Dict[str, Any]:
        cm = column_mapping
        metrics: Dict[str, Any] = {}

        def col(name: str) -> Optional[pd.Series]:
            mapped = cm.get(name)
            if mapped and mapped in df.columns:
                return pd.to_numeric(df[mapped], errors="coerce").dropna()
            return None

        current_assets      = col("assets")
        current_liabilities = col("liabilities")
        if current_assets is not None and current_liabilities is not None:
            metrics["liquidity_ratio"] = _safe_div(current_assets.mean(), current_liabilities.mean())
        else:
            metrics["liquidity_ratio"] = None

        total_debt   = col("debt")
        total_assets = col("assets")
        if total_debt is not None and total_assets is not None:
            metrics["debt_ratio"] = _safe_div(total_debt.mean(), total_assets.mean())
        else:
            metrics["debt_ratio"] = None

        revenue = col("revenue")
        if revenue is not None and len(revenue) >= 2:
            p1 = float(revenue.iloc[0])
            p2 = float(revenue.iloc[-1])
            metrics["revenue_growth"] = _safe_div(p2 - p1, abs(p1)) if p1 != 0 else None
        else:
            metrics["revenue_growth"] = None

        rev_volatility = 0.0
        if revenue is not None and len(revenue) > 1:
            mean_rev = revenue.mean()
            if mean_rev != 0:
                rev_volatility = float(revenue.std() / abs(mean_rev))

        debt_r      = metrics.get("debt_ratio") or 0.0
        liq_r       = metrics.get("liquidity_ratio") or 1.0
        liq_penalty = max(0.0, 1.0 - min(liq_r, 3.0) / 3.0)
        stress = 0.3 * min(rev_volatility, 1.0) + 0.3 * min(debt_r, 1.0) + 0.2 * liq_penalty
        metrics["stress_score"] = round(min(stress, 1.0), 4)

        compliance = 100.0
        if debt_r > 0.7:
            compliance -= 20
        if liq_r is not None and liq_r < 1.0:
            compliance -= 20
        if rev_volatility > 0.5:
            compliance -= 15
        metrics["compliance_score"] = max(round(compliance, 1), 0.0)

        for field in ["revenue", "net_income", "assets", "liabilities", "cash"]:
            s = col(field)
            if s is not None and len(s) > 0:
                metrics[f"avg_{field}"] = round(float(s.mean()), 2)

        return metrics
