from fastapi import APIRouter, HTTPException, Query
from datetime import datetime
from pydantic import BaseModel
from typing import Optional
from services.personal_wealth import PersonalWealthForecaster

router = APIRouter()

class WealthRequest(BaseModel):
    birth_date: str  # YYYY-MM-DD
    birth_time: str = "12:00"  # HH:MM
    latitude: float = 0.0
    longitude: float = 0.0
    forecast_days: int = 90

@router.post("/wealth/forecast")
async def personal_wealth_forecast(request: WealthRequest):
    """Get personalized wealth forecast based on natal chart + transits + economic signals."""
    try:
        forecaster = PersonalWealthForecaster()
        birth_dt = datetime.strptime(request.birth_date, '%Y-%m-%d')
        result = forecaster.personal_wealth_forecast(
            birth_dt,
            request.birth_time,
            request.latitude,
            request.longitude,
            request.forecast_days
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/wealth/health")
async def wealth_health():
    return {"status": "operational", "module": "Personal Wealth Forecaster"}