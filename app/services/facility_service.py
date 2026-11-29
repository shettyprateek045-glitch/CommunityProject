"""
Agricultural Facilities & Mandi Locator Service
Finds the nearest verified APMC Mandis, Cold Storage facilities, and Government MSP Procurement Centers
relative to the farmer's GPS coordinates using geodesic distance.
"""

import math
from typing import List, Dict, Any

# Verified Directory of APMC Mandis, Cold Storages, and Procurement Centers across Karnataka and major belts
AGRICULTURAL_FACILITIES = [
    {
        "id": "apmc-blr-yesh",
        "name": "Yeshwanthpur APMC Main Market Yard",
        "type": "APMC Mandi",
        "lat": 13.0232,
        "lon": 77.5504,
        "district": "Bengaluru Urban",
        "state": "Karnataka",
        "commodities": ["Maize", "Ragi", "Potato", "Tomato", "Onion", "Pulses"],
        "operating_hours": "04:00 AM - 02:00 PM (Mon-Sat)",
        "contact_phone": "+91 80 2337 1945",
        "facilities": ["Electronic Weighbridge", "e-NAM Trading Terminal", "Assaying Lab", "Farmer Rest House"],
        "storage_capacity_mt": 15000
    },
    {
        "id": "cs-blr-nelamangala",
        "name": "Nelamangala Integrated Agro Cold Chain & Storage",
        "type": "Cold Storage",
        "lat": 13.0984,
        "lon": 77.3882,
        "district": "Bengaluru Rural",
        "state": "Karnataka",
        "commodities": ["Tomato", "Fruits", "Carrot", "Vegetables", "Flowers"],
        "operating_hours": "24 Hours (Round the Clock)",
        "contact_phone": "+91 80 2772 3410",
        "facilities": ["Multi-Chamber Temperature Controlled (0°C to 12°C)", "Humidity Controlled", "Pre-cooling Units"],
        "storage_capacity_mt": 8500
    },
    {
        "id": "msp-blr-doddaballapur",
        "name": "KFCSC Government MSP Paddy & Ragi Procurement Centre",
        "type": "MSP Procurement Center",
        "lat": 13.2928,
        "lon": 77.5385,
        "district": "Bengaluru Rural",
        "state": "Karnataka",
        "commodities": ["Ragi (Finger Millet)", "Paddy", "Maize"],
        "operating_hours": "08:00 AM - 05:00 PM (Weekdays)",
        "contact_phone": "1800 425 2100",
        "facilities": ["Direct DBT Payment", "Moisture Tester", "Grain Cleaning Sieve"],
        "storage_capacity_mt": 5000
    },
    {
        "id": "apmc-mys-bandipalya",
        "name": "Bandipalya APMC Market Yard",
        "type": "APMC Mandi",
        "lat": 12.2785,
        "lon": 76.6712,
        "district": "Mysuru",
        "state": "Karnataka",
        "commodities": ["Paddy", "Jaggery", "Banana", "Turmeric", "Maize"],
        "operating_hours": "05:00 AM - 03:00 PM",
        "contact_phone": "+91 821 248 1022",
        "facilities": ["e-NAM Enabled", "Farmers Dormitory", "Cold Chamber"],
        "storage_capacity_mt": 12000
    },
    {
        "id": "apmc-mya-mandya",
        "name": "Mandya Sub-Yard APMC & Sugar Syndicate",
        "type": "APMC Mandi",
        "lat": 12.5256,
        "lon": 76.8967,
        "district": "Mandya",
        "state": "Karnataka",
        "commodities": ["Sugarcane", "Jaggery", "Paddy", "Tomato"],
        "operating_hours": "06:00 AM - 02:00 PM",
        "contact_phone": "+91 8232 224 511",
        "facilities": ["Jaggery Auction Hall", "Weighbridge", "Soil Testing Desk"],
        "storage_capacity_mt": 9000
    },
    {
        "id": "apmc-dwd-amargol",
        "name": "Hubballi-Dharwad Amargol Central APMC Yard",
        "type": "APMC Mandi",
        "lat": 15.3942,
        "lon": 75.1054,
        "district": "Dharwad",
        "state": "Karnataka",
        "commodities": ["Cotton", "Chilli (Byadgi)", "Soybean", "Bengal Gram", "Maize"],
        "operating_hours": "06:00 AM - 04:00 PM",
        "contact_phone": "+91 836 222 1845",
        "facilities": ["Asia's Largest Chilli Yard", "Cotton Grading Center", "e-Auction Halls"],
        "storage_capacity_mt": 25000
    },
    {
        "id": "cs-dwd-belur",
        "name": "Belur Industrial Agro Refrigeration & Logistics Park",
        "type": "Cold Storage",
        "lat": 15.4678,
        "lon": 75.0210,
        "district": "Dharwad",
        "state": "Karnataka",
        "commodities": ["Chilli", "Onion", "Potato", "Pomegranate"],
        "operating_hours": "24/7 Operations",
        "contact_phone": "+91 836 248 6700",
        "facilities": ["Controlled Atmosphere (CA) Rooms", "Pallet Racking", "Reefer Van Fleet"],
        "storage_capacity_mt": 10000
    },
    {
        "id": "apmc-blg-khasbag",
        "name": "Belagavi Khasbag APMC Market",
        "type": "APMC Mandi",
        "lat": 15.8497,
        "lon": 74.5089,
        "district": "Belagavi",
        "state": "Karnataka",
        "commodities": ["Soybean", "Maize", "Groundnut", "Vegetables", "Jaggery"],
        "operating_hours": "05:00 AM - 03:00 PM",
        "contact_phone": "+91 831 242 0915",
        "facilities": ["Border Interstate Trade Hub", "Weighbridge", "e-NAM"],
        "storage_capacity_mt": 14000
    },
    {
        "id": "apmc-dvg-davangere",
        "name": "Davangere Cotton & Maize APMC Yard",
        "type": "APMC Mandi",
        "lat": 14.4644,
        "lon": 75.9218,
        "district": "Davangere",
        "state": "Karnataka",
        "commodities": ["Maize", "Cotton", "Arecanut", "Paddy", "Sunflower"],
        "operating_hours": "06:00 AM - 03:00 PM",
        "contact_phone": "+91 8192 230 450",
        "facilities": ["Central Grain Elevator", "e-NAM Trading Terminal", "Warehousing"],
        "storage_capacity_mt": 20000
    },
    {
        "id": "apmc-hsn-channarayapatna",
        "name": "Hassan Potato & Coconut APMC Market Yard",
        "type": "APMC Mandi",
        "lat": 13.0238,
        "lon": 76.3882,
        "district": "Hassan",
        "state": "Karnataka",
        "commodities": ["Potato", "Copra / Coconut", "Coffee", "Ginger", "Ragi"],
        "operating_hours": "05:30 AM - 02:00 PM",
        "contact_phone": "+91 8172 268 312",
        "facilities": ["Potato Grading Sieve", "Copra Dryer", "Cold Storage Wing"],
        "storage_capacity_mt": 11000
    }
]

def calculate_haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Calculates great-circle distance between two GPS coordinates in kilometers."""
    R = 6371.0 # Earth's radius in km
    dlat = math.radians(lat2 - lat1)
    dlon = math.radians(lon2 - lon1)
    a = (
        math.sin(dlat / 2.0) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlon / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return round(R * c, 1)

def get_nearby_facilities(lat: float, lon: float, limit: int = 6) -> List[Dict[str, Any]]:
    """
    Returns facilities sorted by proximity to the specified farm coordinates.
    """
    results = []
    for fac in AGRICULTURAL_FACILITIES:
        dist_km = calculate_haversine_km(lat, lon, fac["lat"], fac["lon"])
        
        # Estimate driving travel time (assuming avg 35 km/h rural road transit)
        est_mins = int((dist_km / 35.0) * 60.0) + 5
        
        entry = dict(fac)
        entry["distance_km"] = dist_km
        entry["estimated_travel_time_mins"] = est_mins
        entry["maps_navigation_url"] = f"https://www.google.com/maps/dir/?api=1&destination={fac['lat']},{fac['lon']}"
        results.append(entry)

    # Sort by nearest distance first
    results.sort(key=lambda x: x["distance_km"])
    return results[:limit]
