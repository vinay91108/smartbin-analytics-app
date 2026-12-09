"""
SmartBin Analytics — Predictive Waste Collection Model Training Script
=====================================================================
Trains and benchmarks regression models on 12 months of campus/municipal
waste telemetry using cyclical sin/cos time features, lag averages,
footfall factors, and surge indicators.

Dependencies:
    pip install pandas numpy scikit-learn
"""

from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split


ZONE_CATEGORIES = {
    "Campus Canteen / Wholesale Markets": 1.35,
    "Student Hostels / F&B Hubs": 1.20,
    "Main Academic / Transit Corridor": 1.00,
    "Administrative / Industrial Tech": 0.85,
    "Central Library / Residential Wards": 0.70,
}


def generate_12_month_dataset(seed: int = 42) -> pd.DataFrame:
    """Generate a realistic 12-month hourly waste accumulation dataset."""
    rng = np.random.default_rng(seed)
    timestamps = pd.date_range(
        start="2025-12-01 00:00:00",
        end="2026-11-30 23:00:00",
        freq="h",
    )

    records = []
    zone_names = list(ZONE_CATEGORIES.keys())

    for zone_idx, zone_name in enumerate(zone_names):
        zone_multiplier = ZONE_CATEGORIES[zone_name]
        hours = timestamps.hour.to_numpy()
        day_of_week = timestamps.dayofweek.to_numpy()
        is_weekend = (day_of_week >= 5).astype(int)

        # Simulate campus/city surge days (e.g., fests / market peak days)
        surge_event = (rng.random(len(timestamps)) < 0.06).astype(int)
        weekend_or_surge = np.maximum(is_weekend, surge_event)

        # Footfall / urban activity factor (0.55 to 1.85)
        base_footfall = np.where(is_weekend == 1, 0.92, 1.08) + 0.35 * surge_event
        footfall_factor = np.clip(
            base_footfall + rng.normal(0.0, 0.14, len(timestamps)),
            0.50,
            2.00,
        )

        # Non-linear diurnal accumulation pattern (lunch/evening surges)
        diurnal_wave = (
            32.0
            + 20.0 * np.sin(2.0 * np.pi * (hours - 7) / 24.0)
            + 10.0 * np.cos(4.0 * np.pi * (hours - 13) / 24.0)
        )

        # 3-day rolling lag baseline (%)
        rolling_3d_lag_pct = np.clip(
            diurnal_wave * zone_multiplier * 0.68
            + rng.normal(0.0, 4.5, len(timestamps)),
            8.0,
            92.0,
        )

        # Target: next-shift predicted fill percentage (0 - 100%)
        target_fill_pct = np.clip(
            0.46 * rolling_3d_lag_pct
            + 26.0 * (footfall_factor - 0.5)
            + 11.5 * weekend_or_surge * (1.0 if zone_idx in (0, 1) else 0.4)
            + 14.0 * np.sin(2.0 * np.pi * hours / 24.0)
            + 8.5 * zone_multiplier
            + rng.normal(0.0, 3.2, len(timestamps)),
            5.0,
            100.0,
        )

        zone_df = pd.DataFrame(
            {
                "timestamp": timestamps,
                "hour": hours,
                "day_of_week": day_of_week,
                "zone_category": zone_name,
                "zone_category_code": zone_idx,
                "footfall_factor": np.round(footfall_factor, 3),
                "weekend_surge_indicator": weekend_or_surge,
                "rolling_3d_lag_avg": np.round(rolling_3d_lag_pct, 2),
                "fill_pct": np.round(target_fill_pct, 2),
            }
        )
        records.append(zone_df)

    return pd.concat(records, ignore_index=True)


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    """Create cyclical sin/cos time encodings and select model predictors."""
    features = pd.DataFrame(index=df.index)
    features["footfall_factor"] = df["footfall_factor"]
    features["hour_sin"] = np.sin(2.0 * np.pi * df["hour"] / 24.0)
    features["hour_cos"] = np.cos(2.0 * np.pi * df["hour"] / 24.0)
    features["weekend_surge_indicator"] = df["weekend_surge_indicator"]
    features["rolling_3d_lag_avg"] = df["rolling_3d_lag_avg"]
    features["zone_category_code"] = df["zone_category_code"]
    return features


def classify_priority(fill_pct: float) -> str:
    """Map predicted fill percentage to operational dispatch tier."""
    if fill_pct >= 80.0:
        return "High (Dispatch Required)"
    if fill_pct >= 50.0:
        return "Medium (Monitor for Next Shift)"
    return "Low (Defer / Skip Collection)"


def train_and_evaluate() -> None:
    print("Loading 12-month historical waste collection telemetry...")
    df = generate_12_month_dataset()
    X = engineer_features(df)
    y = df["fill_pct"]

    # 80/20 train-test split
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.20, random_state=42
    )
    print(f"Dataset size: {len(df):,} rows | Train: {len(X_train):,} | Test: {len(X_test):,}")

    models = {
        "Random Forest Regressor": RandomForestRegressor(
            n_estimators=100,
            max_depth=12,
            random_state=42,
            n_jobs=-1,
        ),
        "Gradient Boosting Regressor": GradientBoostingRegressor(
            n_estimators=100,
            max_depth=5,
            learning_rate=0.08,
            random_state=42,
        ),
        "Linear Regression (Baseline)": LinearRegression(),
    }

    print("\n--- Model Benchmark Results (80/20 Split) ---")
    print(f"{'Model':<32} | {'R^2':>7} | {'MAE (%)':>8} | {'RMSE (%)':>9}")
    print("-" * 66)

    rf_model = None
    for name, model in models.items():
        model.fit(X_train, y_train)
        preds = np.clip(model.predict(X_test), 0.0, 100.0)
        r2 = r2_score(y_test, preds)
        mae = mean_absolute_error(y_test, preds)
        rmse = float(np.sqrt(mean_squared_error(y_test, preds)))
        print(f"{name:<32} | {r2:>7.3f} | {mae:>7.2f}% | {rmse:>8.2f}%")
        if name == "Random Forest Regressor":
            rf_model = model

    if rf_model is not None:
        print("\n--- Random Forest Feature Importances ---")
        for col, imp in zip(X.columns, rf_model.feature_importances_):
            print(f"  {col:<26}: {imp * 100:5.1f}%")

        sample_pred = float(np.clip(rf_model.predict(X_test.iloc[[0]])[0], 0.0, 100.0))
        print(
            f"\nSample Test Prediction: {sample_pred:.1f}% -> {classify_priority(sample_pred)}"
        )


if __name__ == "__main__":
    train_and_evaluate()
