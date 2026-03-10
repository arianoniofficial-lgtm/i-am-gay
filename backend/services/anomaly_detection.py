"""
Anomaly Detection Service — Isolation Forest

Severity rules:
  score < -0.2  → HIGH
  score < -0.1  → MEDIUM
  else          → LOW
"""

import logging
from typing import Any, Dict, List

import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler

logger = logging.getLogger(__name__)

SEVERITY_HIGH = -0.2
SEVERITY_MEDIUM = -0.1


def classify_severity(score: float) -> str:
    if score < SEVERITY_HIGH:
        return "high"
    if score < SEVERITY_MEDIUM:
        return "medium"
    return "low"


class AnomalyDetector:
    def __init__(self, contamination: float = 0.05, random_state: int = 42):
        self.contamination = contamination
        self.random_state = random_state

    def detect(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        """Run Isolation Forest on numeric features and return anomaly list."""
        numeric_df = df.select_dtypes(include=[np.number]).copy()

        # Drop columns with all NaN
        numeric_df = numeric_df.dropna(axis=1, how="all")
        # Fill remaining NaN with column median
        numeric_df = numeric_df.fillna(numeric_df.median(numeric_only=True))

        if numeric_df.empty or numeric_df.shape[1] == 0:
            logger.warning("No numeric columns for anomaly detection.")
            return []

        # Limit to 100k rows for performance
        if len(numeric_df) > 100_000:
            numeric_df = numeric_df.head(100_000)

        # Scale features
        scaler = StandardScaler()
        try:
            X = scaler.fit_transform(numeric_df)
        except Exception as e:
            logger.error(f"Scaling error: {e}")
            return []

        # Train Isolation Forest
        n_estimators = min(100, max(10, len(X) // 10))
        iso = IsolationForest(
            n_estimators=n_estimators,
            contamination=self.contamination,
            random_state=self.random_state,
        )
        try:
            iso.fit(X)
            scores = iso.score_samples(X)  # raw anomaly scores
            predictions = iso.predict(X)   # -1 = anomaly, 1 = normal
        except Exception as e:
            logger.error(f"Isolation Forest error: {e}")
            return []

        anomalies = []
        for i, (pred, score) in enumerate(zip(predictions, scores)):
            if pred == -1:
                row_data = df.iloc[i].fillna("").to_dict()
                # Convert numpy types for JSON serialisation
                clean_data = {}
                for k, v in row_data.items():
                    if isinstance(v, (np.integer,)):
                        clean_data[k] = int(v)
                    elif isinstance(v, (np.floating,)):
                        clean_data[k] = None if np.isnan(v) else float(v)
                    else:
                        clean_data[k] = str(v) if not isinstance(v, (str, int, float, bool, type(None))) else v

                anomalies.append({
                    "row_index": i,
                    "anomaly_score": round(float(score), 6),
                    "severity": classify_severity(float(score)),
                    "data": clean_data,
                })

        anomalies.sort(key=lambda x: x["anomaly_score"])
        logger.info(f"Detected {len(anomalies)} anomalies.")
        return anomalies
