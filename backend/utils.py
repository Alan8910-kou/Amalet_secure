# backend/utils.py
import random

def get_coords(pays: str) -> dict:
    """
    Retourne des coordonnées fictives pour un pays donné.
    En production, tu pourrais utiliser une vraie API de géolocalisation.
    """
    coords_map = {
        "FR": {"lat": 48.8566, "lon": 2.3522},   # Paris
        "US": {"lat": 40.7128, "lon": -74.0060}, # New York
        "GA": {"lat": 0.4162, "lon": 9.4673},    # Libreville
    }
    return coords_map.get(pays.upper(), {"lat": random.uniform(-90, 90), "lon": random.uniform(-180, 180)})
