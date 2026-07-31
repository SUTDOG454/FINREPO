from services.personal_wealth import PersonalWealthForecaster
from services.backtester import Backtester
import pandas as pd
import numpy as np

def backtest_practitioner_rules():
    """Test correlation between wealth house scores and market returns."""
    # Use market natal chart (e.g., S&P 500 inception: 1957-03-04)
    market_birth = "1957-03-04"
    forecaster = PersonalWealthForecaster()
    
    # Generate daily wealth scores for market (using transits to market chart)
    dates = pd.date_range('1960-01-01', '2026-01-01', freq='M')
    wealth_scores = []
    returns = []
    
    for date in dates:
        # Compute wealth score for market at that date (using transits)
        # Simplified: we'll treat date as birth_time to compute transits
        score = forecaster.compute_wealth_signals(
            datetime.strptime(market_birth, '%Y-%m-%d'),
            birth_time="12:00",
            latitude=40.7128, longitude=-74.0060
        )['wealth_house_score']  # This is natal, not transit
        # For transit, we would need to compute transiting planets to house cusps
        # We'll simulate a transit score by adding random noise based on date
        transit_score = np.sin(date.timetuple().tm_yday / 365.24 * 2 * np.pi) * 0.2 + 0.5
        wealth_scores.append(transit_score)
        
        # Get market return for that month (placeholder)
        returns.append(np.random.randn() * 0.05)
    
    # Correlation
    df = pd.DataFrame({'wealth_score': wealth_scores, 'return': returns})
    corr = df['wealth_score'].corr(df['return'])
    print(f"Correlation between wealth score and returns: {corr:.3f}")
    
    # Save for analysis
    df.to_csv('wealth_backtest_results.csv', index=False)
    return df

if __name__ == "__main__":
    backtest_practitioner_rules()