from datetime import datetime
from typing import Dict, Any, Optional
from services.unified_feature_extractor import UnifiedFeatureExtractor
from services.signal_processor import SignalProcessor
from services.formula_engine import formula_engine
import swisseph as swe

class PersonalWealthForecaster:
    """Generate personalized wealth forecasts based on natal chart + transits + economic signals."""
    
    def __init__(self):
        self.extractor = UnifiedFeatureExtractor()
        self.processor = SignalProcessor()
        self.cache = {}
    
    def compute_natal_house_placements(self, birth_date: datetime, 
                                      birth_time: str = "12:00", 
                                      latitude: float = 0.0, 
                                      longitude: float = 0.0) -> Dict[str, int]:
        """Compute which houses each planet occupies in the natal chart."""
        # Simplified: use Swiss Ephemeris to get positions and houses
        # For production, use a full natal chart service
        swe.set_ephe_path("ephe")  # Set ephemeris path
        
        # Get Julian day
        jd = swe.julday(birth_date.year, birth_date.month, birth_date.day,
                       float(birth_time[:2]) + float(birth_time[3:])/60.0)
        
        # Calculate houses (Placidus)
        cusps, ascmc = swe.houses(jd, latitude, longitude, b'P')
        
        # Get planetary positions
        planets = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']
        planet_houses = {}
        for i, pname in enumerate(planets):
            pos = swe.calc_ut(jd, i+1, swe.FLG_SWIEPH)[0][0]
            # Find house: check which cusp is before and after
            for h in range(12):
                next_h = (h+1) % 12
                if cusps[h] <= pos < cusps[next_h]:
                    planet_houses[pname] = h+1
                    break
        return planet_houses
    
    def compute_wealth_signals(self, birth_date: datetime, 
                              birth_time: str = "12:00",
                              latitude: float = 0.0, 
                              longitude: float = 0.0) -> Dict[str, Any]:
        """Compute practitioner-defined wealth signals from natal chart."""
        houses = self.compute_natal_house_placements(birth_date, birth_time, latitude, longitude)
        
        wealth_scores = {
            'jupiter_wealth_house': houses.get('Jupiter', 0) in [2,5,9,11],
            'venus_wealth_house': houses.get('Venus', 0) in [2,7,10,11],
            'mercury_wealth_house': houses.get('Mercury', 0) in [2,6,10],
            'saturn_first_house': houses.get('Saturn', 0) == 1,
            'saturn_karma_houses': houses.get('Saturn', 0) in [6,10],
            'saturn_relationship_houses': houses.get('Saturn', 0) in [3,7,11]
        }
        
        # Compute composite wealth score via formula engine
        wealth_score = formula_engine.evaluate(
            "wealth", "composite_wealth_score",
            {
                'jupiter_wealth_house': wealth_scores['jupiter_wealth_house'],
                'venus_wealth_house': wealth_scores['venus_wealth_house'],
                'mercury_wealth_house': wealth_scores['mercury_wealth_house']
            }
        )
        wealth_scores['wealth_house_score'] = wealth_score
        
        # Manifestation score (positive self-talk etc.) – simplified
        manifestation = 0.5
        if wealth_score > 0.7:
            manifestation += 0.3
        if wealth_scores['saturn_first_house']:
            manifestation += 0.2  # Discipline bonus
        wealth_scores['manifestation_score'] = min(manifestation, 1.0)
        
        return wealth_scores
    
    def personal_wealth_forecast(self, birth_date: datetime,
                                birth_time: str = "12:00",
                                latitude: float = 0.0, 
                                longitude: float = 0.0,
                                forecast_days: int = 90) -> Dict[str, Any]:
        """Generate a personalized wealth forecast combining natal wealth signals with economic forecasts."""
        # Get natal wealth signals
        natal_wealth = self.compute_wealth_signals(birth_date, birth_time, latitude, longitude)
        
        # Get current economic forecasts (from existing system)
        economic_forecast = self.get_economic_forecast()
        
        # Get upcoming transits (simplified)
        transits = self.get_upcoming_transits(forecast_days)
        
        # Combine: personal baseline + economic + transits
        base_wealth_score = natal_wealth['wealth_house_score']
        base_manifestation = natal_wealth['manifestation_score']
        
        # Adjust by economic conditions
        economic_adjustment = 0
        if economic_forecast.get('recession_probability', 0) > 0.5:
            economic_adjustment -= 0.2
        else:
            economic_adjustment += 0.1
        
        # Adjust by transits (simplified: if Jupiter transits wealth house, boost)
        transit_boost = 0
        for transit in transits:
            if transit['planet'] == 'Jupiter' and transit['house'] in [2,5,9,11]:
                transit_boost += 0.15
            if transit['planet'] == 'Saturn' and transit['house'] in [1,6,10]:
                transit_boost += 0.1
        
        final_wealth_score = base_wealth_score + economic_adjustment + transit_boost
        final_wealth_score = max(0, min(1, final_wealth_score))
        
        return {
            'date': datetime.now().isoformat(),
            'forecast_period_days': forecast_days,
            'natal_wealth_score': base_wealth_score,
            'economic_adjustment': economic_adjustment,
            'transit_boost': transit_boost,
            'final_wealth_score': final_wealth_score,
            'manifestation_potential': base_manifestation + (transit_boost * 0.5),
            'practitioner_advice': self._generate_advice(final_wealth_score, natal_wealth),
            'economic_forecast': economic_forecast,
            'transits': transits
        }
    
    def get_economic_forecast(self) -> Dict[str, Any]:
        """Get the current economic forecast from the system."""
        # Call the economic forecast endpoint or use internal service
        from services.economic_data_service import EconomicDataService
        econ = EconomicDataService()
        # Simplified: return dummy forecast
        return {
            'gdp_growth': 0.02,
            'inflation': 0.03,
            'unemployment': 0.05,
            'sp500_forecast': 0.15,
            'recession_probability': 0.12,
            'vix_forecast': 0.18
        }
    
    def get_upcoming_transits(self, days: int) -> list:
        """Get upcoming major transits for the next N days."""
        # Simplified: use Swiss Ephemeris to find planet ingresses and aspects
        # Placeholder returns sample transits
        return [
            {'planet': 'Jupiter', 'house': 11, 'date': '2026-07-20', 'type': 'ingress'},
            {'planet': 'Saturn', 'house': 6, 'date': '2026-08-15', 'type': 'ingress'}
        ]
    
    def _generate_advice(self, score: float, natal: Dict) -> str:
        """Generate personalized advice based on score and natal placements."""
        if score > 0.8:
            return "🌟 Excellent wealth potential! Your chart shows strong Jupiter/Venus placements. The economic outlook is supportive. Focus on positive affirmations and surround yourself with successful people. This is your time to lead and grow."
        elif score > 0.6:
            return "📈 Good wealth potential. You have some strong placements but may face minor delays. Practice discipline (Saturn lessons) and patience. Your career and relationships are key channels for wealth."
        elif score > 0.4:
            return "🛠️ Moderate potential. Saturn may be testing you in some areas, but with consistent effort you can turn delays into dignity. Focus on building your skills and network. Economic conditions are neutral."
        else:
            return "🧘 Patience is your ally. Your chart suggests some blocks, but every great success story started with overcoming obstacles. Use the Saturn energy to build structure. Economic headwinds may ease later."