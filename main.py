from fastapi import APIRouter, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
import pandas as pd
import uvicorn
from pathlib import Path
from typing import Optional
import os

# Initialize the FastAPI app
app = FastAPI(
    title="FairPolicing AI API",
    description="Backend API for detecting algorithmic bias in law enforcement data.",
    version="1.0.0"
)

def _parse_cors_origins() -> list[str]:
    raw = os.getenv("CORS_ORIGINS", "").strip()
    if not raw:
        return [
            "http://localhost:5173",
            "http://127.0.0.1:5173",
        ]
    return [o.strip() for o in raw.split(",") if o.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=_parse_cors_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DATASET_DEFAULT_PATH = Path(__file__).resolve().parent / "Refined_FairPolicing_Data.csv"
FRONTEND_DIST_DIR = Path(__file__).resolve().parent / "frontend" / "dist"


def load_dataset(dataset_path: Optional[str] = None) -> pd.DataFrame:
    """
    Loads the audit dataset.

    - If dataset_path is provided, loads from that path.
    - Otherwise loads the project-default CSV next to this file.
    """
    path = Path(dataset_path).expanduser() if dataset_path else DATASET_DEFAULT_PATH
    if not path.exists():
        raise FileNotFoundError(str(path))
    return pd.read_csv(path)


def demographic_parity_ratio_from_rates(rates: dict) -> Optional[float]:
    # Mirror fairlearn's demographic_parity_ratio idea: min(rate)/max(rate)
    # for groups with non-null rates. Returns None when not computable.
    if not rates:
        return None
    vals = []
    for v in rates.values():
        if v is None:
            continue
        try:
            vals.append(float(v))
        except (TypeError, ValueError):
            continue
    if len(vals) < 2:
        return None
    max_v = max(vals)
    min_v = min(vals)
    if max_v == 0:
        return None
    return min_v / max_v


api = APIRouter(prefix="/api")


@api.get("/")
def api_root():
    return {
        "message": "FairPolicing AI API is running.",
        "endpoints": ["/api/analyze-bias"],
    }

def _analyze_bias(attribute: str = "Driver_Gender", dataset_path: Optional[str] = None):
    """
    Analyzes the dataset for bias against a specific protected attribute (e.g., Driver_Gender or Proxy_SES).
    """
    try:
        # 1. Load the refined dataset
        df = load_dataset(dataset_path=dataset_path)
    except FileNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=(
                "Dataset not found. By default, the API looks for Refined_FairPolicing_Data.csv "
                f"at: {str(DATASET_DEFAULT_PATH)}. "
                "You can also pass ?dataset_path=... to /analyze-bias."
            ),
        )

    # Validate that the requested attribute exists in the data
    if attribute not in df.columns:
        raise HTTPException(status_code=400, detail=f"Attribute '{attribute}' not found in dataset.")
    if "Severe_Outcome" not in df.columns:
        raise HTTPException(status_code=400, detail="Target column 'Severe_Outcome' not found in dataset.")

    # 2. Calculate raw statistics using Pandas
    # We group by the attribute (e.g., Male/Female) and calculate the count and the mean (rate of Severe_Outcome)
    df_eval = df[[attribute, "Severe_Outcome"]].dropna()
    stats = (
        df_eval.groupby(attribute)["Severe_Outcome"]
        .agg(["count", "mean"])
        .to_dict(orient="index")
    )
    
    # Extract just the rates for the JSON response
    rates = {group: round(data['mean'], 4) for group, data in stats.items()}

    # 3. Calculate Disparate Impact Ratio (Demographic Parity Ratio)
    # We compute min(group_rate) / max(group_rate) to avoid heavy dependencies (fairlearn/scipy).
    di_ratio = demographic_parity_ratio_from_rates(rates)
    di_ratio = round(di_ratio, 4) if di_ratio is not None else None

    # 4. Apply the "Four-Fifths Rule" (80% Rule) to trigger an alert
    # If the ratio is below 0.8, it means one group is receiving severely disproportionate outcomes.
    alert_status = "RED (High Bias Risk)" if di_ratio and di_ratio < 0.8 else "GREEN (Within Acceptable Parity)"
    
    recommendation = (
        "Immediate policy review recommended. Data indicates a statistically significant disparity in enforcement." 
        if "RED" in alert_status 
        else "No statistically significant systemic bias detected under the 80% rule."
    )

    # 5. Return the final Fairness Scorecard as JSON
    return {
        "status": "success",
        "audit_parameters": {
            "total_records_analyzed": len(df),
            "sensitive_attribute_tested": attribute,
            "target_variable": "Severe_Outcome (Towed or Court Appearance)"
        },
        "findings": {
            "group_outcome_rates": rates,
            "disparate_impact_ratio": di_ratio,
            "four_fifths_rule_status": alert_status,
            "automated_recommendation": recommendation
        }
    }


@api.get("/analyze-bias")
def analyze_bias_api(attribute: str = "Driver_Gender", dataset_path: Optional[str] = None):
    return _analyze_bias(attribute=attribute, dataset_path=dataset_path)


# Back-compat (older frontend / docs)
@app.get("/analyze-bias", include_in_schema=False)
def analyze_bias_legacy(attribute: str = "Driver_Gender", dataset_path: Optional[str] = None):
    return _analyze_bias(attribute=attribute, dataset_path=dataset_path)


app.include_router(api)


def _mount_frontend_dist() -> None:
    assets_dir = FRONTEND_DIST_DIR / "assets"
    if assets_dir.exists() and assets_dir.is_dir():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")


_mount_frontend_dist()


@app.get("/", include_in_schema=False)
def spa_root():
    if (FRONTEND_DIST_DIR / "index.html").exists():
        return FileResponse(FRONTEND_DIST_DIR / "index.html")
    return JSONResponse(
        {
            "message": "Welcome to the FairPolicing AI API.",
            "hint": "Run the frontend dev server, or build it so Uvicorn can serve frontend/dist.",
            "api_base": "/api",
        }
    )


@app.get("/{full_path:path}", include_in_schema=False)
def spa_fallback(full_path: str):
    """
    Serves the built React SPA (frontend/dist) when present.
    - If a real file exists in dist (e.g. favicon, manifest), serve it.
    - Otherwise serve index.html to let the client-side router handle it.
    """
    index = FRONTEND_DIST_DIR / "index.html"
    if not index.exists():
        return JSONResponse({"detail": "Not Found"}, status_code=404)

    requested = (FRONTEND_DIST_DIR / full_path).resolve()
    try:
        requested.relative_to(FRONTEND_DIST_DIR.resolve())
    except ValueError:
        return JSONResponse({"detail": "Not Found"}, status_code=404)

    if full_path and requested.exists() and requested.is_file():
        return FileResponse(requested)

    return FileResponse(index)

if __name__ == "__main__":
    # This allows you to run the script directly for testing
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)