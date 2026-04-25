"""
Seed script — populates the database with sample brands, vehicle models, and products.
Run: python seed.py
"""

import asyncio
import random
import json
import bcrypt
from sqlmodel import SQLModel, select
from database import engine, async_session
from models import Brand, VehicleModel, Product, ProductVehicleModel, User, Review


# ---------------------------------------------------------------------------
# BRAND & VEHICLE DATA
# ---------------------------------------------------------------------------
SEED_DATA = {
    "Royal Enfield": {
        "logo": "/static/brands/royal-enfield.svg",
        "models": [
            ("Himalayan 450", 2025),
            ("Classic 350", 2024),
            ("Hunter 350", 2024),
            ("Guerrilla 450", 2025),
            ("Meteor 350", 2024),
        ],
    },
    "KTM": {
        "logo": "/static/brands/ktm.svg",
        "models": [
            ("Duke 390 Gen3", 2025),
            ("Duke 200", 2024),
            ("Adventure 390", 2025),
            ("RC 390", 2024),
            ("Duke 250", 2024),
        ],
    },
    "Yamaha": {
        "logo": "/static/brands/yamaha.svg",
        "models": [
            ("MT-15 V2", 2024),
            ("R15 V4", 2024),
            ("FZ-S FI", 2024),
            ("Aerox 155", 2024),
        ],
    },
    "Honda": {
        "logo": "/static/brands/honda.svg",
        "models": [
            ("CB300F", 2024),
            ("Hornet 2.0", 2024),
            ("Highness 350", 2024),
            ("SP125", 2024),
        ],
    },
    "Bajaj": {
        "logo": "/static/brands/bajaj.svg",
        "models": [
            ("Pulsar NS400Z", 2025),
            ("Pulsar NS200", 2024),
            ("Dominar 400", 2024),
            ("Pulsar 220F", 2024),
        ],
    },
    "TVS": {
        "logo": "/static/brands/tvs.svg",
        "models": [
            ("Apache RTR 310", 2025),
            ("Apache RR 310", 2024),
            ("Ronin 225", 2024),
            ("Apache RTR 200", 2024),
        ],
    },
}


# ---------------------------------------------------------------------------
# PRODUCTS — 48 products (4 per category)
# All images use local fallback since external URLs break.
# ---------------------------------------------------------------------------
FALLBACK_IMG = "/static/products/fallback.svg"

PRODUCTS = [
    # --- Crash Guard (4) ---
    {
        "name": "Premium Crash Guard — Stainless Steel",
        "description": "Heavy-duty stainless steel crash guard with complete mounting hardware. Protects engine case and frame in a lowside or tip-over. Precision TIG-welded joints, mirror-polished finish.",
        "price": 3499,
        "category": "Crash Guard",
        "sku": "CG-SS-001",
        "quantity_in_stock": 45,
        "available_colors": json.dumps(["Silver", "Matte Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Crash Guard — Matte Black Mild Steel",
        "description": "Powder-coated mild steel crash guard with rubber buffer pads. Designed for everyday urban riding, easy bolt-on installation in under 20 minutes.",
        "price": 2299,
        "category": "Crash Guard",
        "sku": "CG-MS-002",
        "quantity_in_stock": 62,
        "available_colors": json.dumps(["Matte Black", "Gunmetal Grey"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Crash Guard with Slider — CNC Delrin",
        "description": "Premium crash guard with replaceable CNC-machined Delrin slider pucks. Dual-tube design distributes impact across a wider area, minimizing frame damage.",
        "price": 4999,
        "category": "Crash Guard",
        "sku": "CG-DL-003",
        "quantity_in_stock": 18,
        "available_colors": json.dumps(["Black", "Silver", "Red"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Adventure Crash Guard — Heavy Duty",
        "description": "Triple-tube heavy-duty crash guard engineered for off-road and adventure touring. Includes upper and lower protection bars with skid plate mounting points.",
        "price": 6499,
        "category": "Crash Guard",
        "sku": "CG-HD-004",
        "quantity_in_stock": 12,
        "available_colors": json.dumps(["Matte Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Fog Lights (4) ---
    {
        "name": "LED Fog Light Kit (Pair) — 40W CREE",
        "description": "40W CREE LED fog lights with wiring harness, handlebar switch, and universal clamps. 6000K pure white beam, IP67 waterproof, die-cast aluminum housing.",
        "price": 2799,
        "category": "Fog Lights",
        "sku": "FL-LED-001",
        "quantity_in_stock": 55,
        "available_colors": json.dumps(["White", "Yellow"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Mini Fog Lights — Yellow Lens (Pair)",
        "description": "Compact 20W fog lights with amber yellow lens for superior visibility in rain and fog. 3-inch round housing, stainless steel mounting brackets included.",
        "price": 1599,
        "category": "Fog Lights",
        "sku": "FL-YL-002",
        "quantity_in_stock": 80,
        "available_colors": json.dumps(["Yellow"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Projector Fog Lights — Bi-LED (Pair)",
        "description": "High/low beam bi-LED projector fog lights with razor-sharp cut-off line. 4500 lumens per light, built-in DRL ring, CNC aluminum body.",
        "price": 4299,
        "category": "Fog Lights",
        "sku": "FL-BI-003",
        "quantity_in_stock": 28,
        "available_colors": json.dumps(["White", "Yellow", "Blue"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Auxiliary Light Bar — 120W",
        "description": "20-inch 120W combo beam light bar for extreme off-road visibility. Features 40 Osram LEDs, IP68 rated, includes universal handlebar and crash guard mounts.",
        "price": 5999,
        "category": "Fog Lights",
        "sku": "FL-BAR-004",
        "quantity_in_stock": 8,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Top Box (4) ---
    {
        "name": "Aluminum Top Box 45L — Universal Mount",
        "description": "Waterproof aluminum top box with quick-release universal mounting plate. Internal foam padding, reflective strips, and push-button lock system. Fits one full-face helmet.",
        "price": 8999,
        "category": "Top Box",
        "sku": "TB-AL-001",
        "quantity_in_stock": 22,
        "available_colors": json.dumps(["Silver", "Matte Black"]),
        "available_sizes": json.dumps(["45L"]),
    },
    {
        "name": "Aluminum Top Box 36L — Compact",
        "description": "Compact 36L aluminum top box ideal for daily commuters. Lightweight construction, rust-proof, integrated backrest pad. Holds a half-face helmet plus essentials.",
        "price": 6499,
        "category": "Top Box",
        "sku": "TB-AL-002",
        "quantity_in_stock": 30,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["36L"]),
    },
    {
        "name": "Aluminum Top Box 55L — Touring",
        "description": "Extra-large 55L touring top box for long-distance riders. Dual-compartment design, internal elastic straps, LED brake light strip, premium lock with 2 keys.",
        "price": 12499,
        "category": "Top Box",
        "sku": "TB-AL-003",
        "quantity_in_stock": 10,
        "available_colors": json.dumps(["Silver", "Matte Black"]),
        "available_sizes": json.dumps(["55L"]),
    },
    {
        "name": "ABS Top Box 42L — Gloss Finish",
        "description": "High-impact ABS plastic top box with gloss finish. UV-resistant, colour-matched to popular bike shades, universal mounting plate included.",
        "price": 4999,
        "category": "Top Box",
        "sku": "TB-ABS-004",
        "quantity_in_stock": 40,
        "available_colors": json.dumps(["Gloss Black", "Gloss White", "Gloss Red"]),
        "available_sizes": json.dumps(["42L"]),
    },

    # --- Frame Slider (4) ---
    {
        "name": "Frame Slider Kit — CNC Machined Delrin",
        "description": "CNC machined ultra-high molecular weight Delrin frame sliders with Grade 5 titanium bolts. Absorbs and redistributes impact energy during slides.",
        "price": 1899,
        "category": "Frame Slider",
        "sku": "FS-CNC-001",
        "quantity_in_stock": 70,
        "available_colors": json.dumps(["Black", "Red", "Orange"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },
    {
        "name": "Frame Slider — Carbon Fibre Tips",
        "description": "Lightweight frame sliders with woven carbon fibre tips and aluminum core. Minimalist design that doesn't alter the bike's aesthetics.",
        "price": 2499,
        "category": "Frame Slider",
        "sku": "FS-CF-002",
        "quantity_in_stock": 35,
        "available_colors": json.dumps(["Carbon Black"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },
    {
        "name": "Frame Slider — Cut Style",
        "description": "Cut-style frame sliders with ventilated design for heat dissipation. POM plastic puck with stainless steel mounting hardware.",
        "price": 1299,
        "category": "Frame Slider",
        "sku": "FS-CT-003",
        "quantity_in_stock": 90,
        "available_colors": json.dumps(["Black", "White", "Blue"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },
    {
        "name": "Frame Slider — Racing Edition",
        "description": "Track-spec frame sliders with mushroom-head profile. Designed for knee-down lean angles, replaceable slider puck, anodized aluminum base.",
        "price": 3299,
        "category": "Frame Slider",
        "sku": "FS-RC-004",
        "quantity_in_stock": 15,
        "available_colors": json.dumps(["Red", "Gold", "Black"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },

    # --- Handlebar (4) ---
    {
        "name": "Handle Bar Riser 25mm — CNC Aluminum",
        "description": "CNC aluminum handle bar riser kit for a more upright and comfortable riding position. Reduces wrist strain on long rides. Available in silver and black.",
        "price": 1299,
        "category": "Handlebar",
        "sku": "HB-RSR-001",
        "quantity_in_stock": 50,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["22mm", "28mm"]),
    },
    {
        "name": "Clip-On Handlebar Set — 7/8 inch",
        "description": "Adjustable clip-on sport handlebars in 7/8 inch diameter. 6061-T6 aluminum, 10° angle adjustment, knurled grip area. Race-ready look and feel.",
        "price": 2999,
        "category": "Handlebar",
        "sku": "HB-CL-002",
        "quantity_in_stock": 20,
        "available_colors": json.dumps(["Black", "Gold", "Silver"]),
        "available_sizes": json.dumps(["7/8 inch"]),
    },
    {
        "name": "Handlebar End Weights — Anti-Vibration",
        "description": "CNC aluminum bar-end weights with internal rubber dampener. Reduces handlebar vibration by up to 40% at highway speeds. Sold as a pair.",
        "price": 799,
        "category": "Handlebar",
        "sku": "HB-BW-003",
        "quantity_in_stock": 120,
        "available_colors": json.dumps(["Black", "Red", "Gold", "Blue"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Handlebar Guard — Knuckle Protector",
        "description": "ABS plastic knuckle guards with aluminum reinforcement bar. Protects hands from wind, rain, and flying debris. Universal fitment with included adapters.",
        "price": 1499,
        "category": "Handlebar",
        "sku": "HB-KG-004",
        "quantity_in_stock": 65,
        "available_colors": json.dumps(["Black", "White", "Orange"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Radiator Guard (4) ---
    {
        "name": "Radiator Guard — Stainless Mesh",
        "description": "Precision laser-cut stainless steel radiator guard with hexagonal mesh pattern. Prevents stone chips while maintaining maximum airflow for optimal engine cooling.",
        "price": 999,
        "category": "Radiator Guard",
        "sku": "RG-SS-001",
        "quantity_in_stock": 85,
        "available_colors": json.dumps(["Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Radiator Guard — Oil Cooler Combo",
        "description": "Combined radiator and oil cooler guard in matching stainless steel design. Full-coverage protection with easy-access hinged panel for cleaning.",
        "price": 1699,
        "category": "Radiator Guard",
        "sku": "RG-OC-002",
        "quantity_in_stock": 40,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Radiator Guard — Black Coated Mesh",
        "description": "Powder-coated black stainless steel radiator guard for a stealthy look. Corrosion-resistant, bolt-on installation, no drilling required.",
        "price": 1299,
        "category": "Radiator Guard",
        "sku": "RG-BK-003",
        "quantity_in_stock": 55,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Radiator Guard — Titanium Grade",
        "description": "Premium titanium mesh radiator guard — ultra-lightweight and virtually indestructible. Hand-finished edges, includes stainless mounting brackets.",
        "price": 2499,
        "category": "Radiator Guard",
        "sku": "RG-TI-004",
        "quantity_in_stock": 6,
        "available_colors": json.dumps(["Titanium Grey"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Mounts (4) ---
    {
        "name": "Mobile Mount with QC 3.0 Charger",
        "description": "Vibration-dampened phone mount with Qualcomm Quick Charge 3.0 USB port. Fits phones up to 6.7 inches, anti-shake spring arm, 360° rotation.",
        "price": 1499,
        "category": "Mounts",
        "sku": "MM-QC-001",
        "quantity_in_stock": 100,
        "available_colors": json.dumps(["Black", "Red"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "GPS / Action Camera Mount",
        "description": "Universal mounting arm for GPS, GoPro, or action cameras. Ball-joint head with 3-axis adjustment, anti-vibration rubber isolator.",
        "price": 899,
        "category": "Mounts",
        "sku": "MM-GP-002",
        "quantity_in_stock": 75,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Tank Bag Mount — Magnetic Ring",
        "description": "Magnetic tank bag ring mount compatible with all major tank bag brands. Fits over the fuel cap, no adhesive or permanent modification needed.",
        "price": 699,
        "category": "Mounts",
        "sku": "MM-TB-003",
        "quantity_in_stock": 60,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Auxiliary Horn Mount Bracket",
        "description": "CNC aluminum bracket for mounting auxiliary horns (Denali, Hella, Bosch). Includes stainless hardware and rubber vibration isolators.",
        "price": 499,
        "category": "Mounts",
        "sku": "MM-HN-004",
        "quantity_in_stock": 110,
        "available_colors": json.dumps(["Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Engine Guard (4) ---
    {
        "name": "Engine Guard / Skid Plate — 3mm Aluminum",
        "description": "3mm thick aluminum engine bash/skid plate. Shields the bottom of the engine from rocks, roots, and road debris. CNC-bent with drain hole access.",
        "price": 4299,
        "category": "Engine Guard",
        "sku": "EG-AL-001",
        "quantity_in_stock": 32,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Engine Guard — Full Coverage Steel",
        "description": "Full-coverage mild steel engine guard extending from frame rails to sump. Heavy-duty construction for serious off-road abuse, 4mm thick.",
        "price": 5499,
        "category": "Engine Guard",
        "sku": "EG-ST-002",
        "quantity_in_stock": 18,
        "available_colors": json.dumps(["Matte Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Engine Guard — HDPE Off-Road",
        "description": "High-density polyethylene (HDPE) engine guard — lightweight yet incredibly impact-resistant. Self-healing material, won't dent or crack.",
        "price": 3499,
        "category": "Engine Guard",
        "sku": "EG-HDPE-003",
        "quantity_in_stock": 25,
        "available_colors": json.dumps(["Black", "Orange"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Sump Guard — Compact Urban",
        "description": "Compact aluminum sump guard for urban riders. Protects the oil sump from speed breakers and potholes. Clean mounting, no frame modification.",
        "price": 2299,
        "category": "Engine Guard",
        "sku": "EG-UR-004",
        "quantity_in_stock": 48,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Tail Tidy (4) ---
    {
        "name": "Tail Tidy / Fender Eliminator — SS",
        "description": "Stainless steel tail tidy kit with integrated LED number plate light. Cleans up the rear profile drastically. Compatible with OEM indicators.",
        "price": 899,
        "category": "Tail Tidy",
        "sku": "TT-SS-001",
        "quantity_in_stock": 90,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Tail Tidy — CNC Aluminum",
        "description": "Precision CNC-machined aluminum tail tidy with LED turn signal relocator. Adjustable angle bracket for custom number plate positioning.",
        "price": 1499,
        "category": "Tail Tidy",
        "sku": "TT-CNC-002",
        "quantity_in_stock": 55,
        "available_colors": json.dumps(["Black", "Red", "Gold"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Tail Tidy — Carbon Fibre",
        "description": "Lightweight carbon fibre tail tidy with integrated LED strip. 3K twill-weave finish, UV-clear coated. Weighs 40% less than steel alternatives.",
        "price": 2299,
        "category": "Tail Tidy",
        "sku": "TT-CF-003",
        "quantity_in_stock": 15,
        "available_colors": json.dumps(["Carbon Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Micro Tail Tidy — Minimal Design",
        "description": "Ultra-compact micro tail tidy for the cleanest possible rear look. Laser-cut bracket, micro LED number plate light, brake light compatible.",
        "price": 699,
        "category": "Tail Tidy",
        "sku": "TT-MC-004",
        "quantity_in_stock": 70,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Visor (4) ---
    {
        "name": "Touring Windshield — Adjustable",
        "description": "Smoked acrylic adjustable touring windshield with tool-free height adjustment. Reduces wind buffeting and rider fatigue on highway rides.",
        "price": 2499,
        "category": "Visor",
        "sku": "WS-ADJ-001",
        "quantity_in_stock": 38,
        "available_colors": json.dumps(["Smoked", "Clear", "Dark Tint"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },
    {
        "name": "Touring Windshield — Clear Tall",
        "description": "Extra-tall clear windshield for maximum wind protection. Impact-resistant polycarbonate, includes adjustable mounting hardware.",
        "price": 1999,
        "category": "Visor",
        "sku": "WS-CLR-002",
        "quantity_in_stock": 42,
        "available_colors": json.dumps(["Clear"]),
        "available_sizes": json.dumps(["S", "M", "L"]),
    },
    {
        "name": "Sport Visor — Tinted Flyscreen",
        "description": "Compact tinted flyscreen/sport visor for street and naked bikes. Aerodynamic profile, reduces helmet lift at speed, easy bolt-on install.",
        "price": 1299,
        "category": "Visor",
        "sku": "WS-FLY-003",
        "quantity_in_stock": 60,
        "available_colors": json.dumps(["Dark Tint", "Smoked", "Iridium"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Windshield Extension — Clip-On",
        "description": "Universal clip-on windshield extension that adds 8 inches of coverage. Adjustable angle, fits over any existing windshield up to 6mm thick.",
        "price": 799,
        "category": "Visor",
        "sku": "WS-EXT-004",
        "quantity_in_stock": 95,
        "available_colors": json.dumps(["Smoked", "Clear"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Pannier Box (4) ---
    {
        "name": "Pannier Box Set 36L (Pair) — Aluminum",
        "description": "Matched pair of 36L waterproof aluminum pannier boxes with quick-release locking system. Internal dividers, reflective rear panels, dual key set.",
        "price": 14999,
        "category": "Pannier Box",
        "sku": "PB-AL-001",
        "quantity_in_stock": 14,
        "available_colors": json.dumps(["Silver", "Matte Black"]),
        "available_sizes": json.dumps(["36L"]),
    },
    {
        "name": "Pannier Box Set 28L (Pair) — Compact",
        "description": "Compact 28L aluminum side cases perfect for daily commuters who need extra storage. Slim profile doesn't add excessive width.",
        "price": 11499,
        "category": "Pannier Box",
        "sku": "PB-AL-002",
        "quantity_in_stock": 20,
        "available_colors": json.dumps(["Silver", "Black"]),
        "available_sizes": json.dumps(["28L"]),
    },
    {
        "name": "Pannier Mounting Rails — Universal",
        "description": "Heavy-duty pannier mounting rails designed for universal pannier compatibility. Stainless steel construction with plastic end caps.",
        "price": 3999,
        "category": "Pannier Box",
        "sku": "PB-RAIL-003",
        "quantity_in_stock": 30,
        "available_colors": json.dumps(["Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Soft Pannier Set (Pair) — 25L Textile",
        "description": "Semi-rigid textile pannier bags with waterproof inner lining. Roll-top closure, hi-viz rain covers included, quick-clip mounting system.",
        "price": 5999,
        "category": "Pannier Box",
        "sku": "PB-TX-004",
        "quantity_in_stock": 50,
        "available_colors": json.dumps(["Black", "Olive Green", "Grey"]),
        "available_sizes": json.dumps(["25L"]),
    },

    # --- Saddle Stay (4) ---
    {
        "name": "Saddle Stay with Jerry Can Mount",
        "description": "Heavy-duty saddle stay with integrated rotopax jerry can mount. Supports up to 15 kg per side, powder-coated finish, stainless hardware.",
        "price": 3999,
        "category": "Saddle Stay",
        "sku": "SS-JC-001",
        "quantity_in_stock": 22,
        "available_colors": json.dumps(["Matte Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Saddle Stay — Tubular Steel",
        "description": "Simple tubular steel saddle stay for mounting saddle bags or soft luggage. Clean design, minimal visual footprint when bags are removed.",
        "price": 1999,
        "category": "Saddle Stay",
        "sku": "SS-TB-002",
        "quantity_in_stock": 45,
        "available_colors": json.dumps(["Black", "Chrome"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Saddle Stay — Quick Detach System",
        "description": "Quick-detach saddle stay with tool-free removal in under 30 seconds. Ideal for riders who switch between daily and touring setups.",
        "price": 4999,
        "category": "Saddle Stay",
        "sku": "SS-QD-003",
        "quantity_in_stock": 10,
        "available_colors": json.dumps(["Matte Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Saddle Stay with Pannier Rails",
        "description": "Saddle stay with integrated pannier mounting rails for aluminum side cases. Supports GIVI, SW-Motech, and other major pannier systems.",
        "price": 5499,
        "category": "Saddle Stay",
        "sku": "SS-PR-004",
        "quantity_in_stock": 16,
        "available_colors": json.dumps(["Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },

    # --- Extra curated products (6) ---
    {
        "name": "Engine Guard Combo with Highway Footrest",
        "description": "Dual-purpose engine guard with integrated foldable highway footrest for long-distance comfort. Reinforced tube structure with anti-corrosion coating.",
        "price": 7299,
        "category": "Engine Guard",
        "sku": "EG-HF-005",
        "quantity_in_stock": 14,
        "available_colors": json.dumps(["Matte Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Fog Light Clamp Pro with Relay Harness",
        "description": "Heavy-duty fog light clamp kit with premium relay harness and waterproof connectors. Designed for vibration-heavy Indian roads.",
        "price": 3199,
        "category": "Fog Lights",
        "sku": "FL-CL-005",
        "quantity_in_stock": 37,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Touring Top Box Backrest Pad",
        "description": "Ergonomic top box backrest pad compatible with most 45L and 55L boxes. Adds pillion comfort during long rides and weekend touring.",
        "price": 1299,
        "category": "Top Box",
        "sku": "TB-BR-005",
        "quantity_in_stock": 54,
        "available_colors": json.dumps(["Black"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Adjustable Touring Visor Spoiler",
        "description": "Clip-on adjustable visor spoiler for reducing wind buffeting at highway speeds. Multi-angle articulation with quick clamp lock.",
        "price": 1499,
        "category": "Visor",
        "sku": "WS-SP-005",
        "quantity_in_stock": 47,
        "available_colors": json.dumps(["Smoked", "Clear"]),
        "available_sizes": json.dumps(["Universal"]),
    },
    {
        "name": "Frame Slider with Metal Core",
        "description": "Impact-focused frame slider kit with replaceable UHMW pucks and aerospace-grade metal core. Built for aggressive street riding.",
        "price": 2799,
        "category": "Frame Slider",
        "sku": "FS-MC-005",
        "quantity_in_stock": 24,
        "available_colors": json.dumps(["Black", "Orange", "Blue"]),
        "available_sizes": json.dumps(["M", "L"]),
    },
    {
        "name": "Universal Handlebar Crossbar Mount",
        "description": "CNC handlebar crossbar mount for phone, GPS, and action camera accessories. Adds stability and declutters the cockpit area.",
        "price": 999,
        "category": "Mounts",
        "sku": "MM-CB-005",
        "quantity_in_stock": 66,
        "available_colors": json.dumps(["Black", "Silver"]),
        "available_sizes": json.dumps(["Universal"]),
    },
]


async def seed():
    """Drop all tables, recreate them, and populate with seed data."""
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
        await conn.run_sync(SQLModel.metadata.create_all)

    async with async_session() as session:
        # --- Brands & Vehicle Models ---
        all_vehicle_models = []
        brand_models_map: dict[str, list] = {}  # brand_name → list of VehicleModel objects

        for brand_name, data in SEED_DATA.items():
            brand = Brand(name=brand_name, logo_url=data.get("logo"))
            session.add(brand)
            await session.flush()

            brand_vms = []
            for model_name, year in data["models"]:
                vm = VehicleModel(name=model_name, year=year, brand_id=brand.id)
                session.add(vm)
                await session.flush()
                all_vehicle_models.append(vm)
                brand_vms.append(vm)
            brand_models_map[brand_name] = brand_vms

        # --- Products ---
        category_image_map = {
            "Crash Guard": "/static/products/crash_guard.png",
            "Fog Lights": "/static/products/fog_lights.png",
            "Top Box": "/static/products/top_box.png",
            "Frame Slider": "/static/products/frame_slider.png",
            "Handlebar": "/static/products/handlebar.png",
            "Radiator Guard": "/static/products/radiator_guard.png",
            # Reuse similar ones for other categories to avoid fallback gear icons
            "Engine Guard": "/static/products/crash_guard.png",
            "Pannier Box": "/static/products/top_box.png",
            "Mounts": "/static/products/radiator_guard.png",
            "Saddle Stay": "/static/products/crash_guard.png",
            "Tail Tidy": "/static/products/frame_slider.png",
            "Visor": "/static/products/radiator_guard.png",
        }

        for prod_data in PRODUCTS:
            # Map category image if available, else use fallback
            cat_img = category_image_map.get(prod_data["category"], FALLBACK_IMG)
            prod_data.setdefault("image_url", cat_img)
            prod_data.setdefault("thumbnail_url", cat_img)

            product = Product(**prod_data)
            session.add(product)
            await session.flush()

            # Link to ~60% of vehicle models with some randomness
            for vm in all_vehicle_models:
                if random.random() < 0.6:
                    link = ProductVehicleModel(
                        product_id=product.id,
                        vehicle_model_id=vm.id,
                    )
                    session.add(link)

        await session.commit()

        # --- Admin User ---
        async with async_session() as admin_session:
            admin_password = bcrypt.hashpw("Admin@1234".encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
            admin_user = User(
                email="admin@bikewala.in",
                phone="9876543210",
                first_name="Admin",
                last_name="Bikewala",
                password_hash=admin_password,
                is_admin=True,
            )
            admin_session.add(admin_user)
            await admin_session.commit()
            print("✅ Created admin user: admin@bikewala.in / Admin@1234")

        # --- Seed Reviews ---
        REVIEW_USERS = [
            ("Rahul", "Sharma", "rahul@test.com", "9000000001"),
            ("Priya", "Patel", "priya@test.com", "9000000002"),
            ("Amit", "Kumar", "amit@test.com", "9000000003"),
            ("Sneha", "Reddy", "sneha@test.com", "9000000004"),
            ("Vikram", "Singh", "vikram@test.com", "9000000005"),
        ]

        REVIEW_TITLES = [
            "Excellent quality!", "Good value for money", "Highly recommended",
            "Perfect fitment", "Decent product", "Worth every rupee",
            "Solid build quality", "Great for touring", "Must have accessory",
            "Superb finish", "Does the job well", "Premium feel",
        ]

        REVIEW_COMMENTS = [
            "Installed it myself in 20 minutes. Fits perfectly and looks great on the bike.",
            "Been using it for 3 months now, no issues at all. Very happy with the purchase.",
            "The build quality is excellent. Way better than what I expected at this price point.",
            "Ordered for my RE Classic 350. Fitment was spot on, no modifications needed.",
            "Good product overall. Packaging could have been better but the product itself is solid.",
            "This is my second purchase from Bikewala. Quality is consistently great.",
            "Compared this with other brands and Bikewala offers the best value. Recommended!",
            "Took it on a 2000km road trip. Held up perfectly even on rough off-road sections.",
            "The finish and attention to detail is impressive. You can tell it's a quality product.",
            "Easy installation, great looks, and functional too. What more could you want?",
        ]

        async with async_session() as review_session:
            # Create reviewer users
            reviewer_ids = []
            test_password = bcrypt.hashpw("Test@1234".encode("utf-8"), bcrypt.gensalt()).decode("utf-8")
            for first, last, email, phone in REVIEW_USERS:
                reviewer = User(
                    email=email, phone=phone,
                    first_name=first, last_name=last,
                    password_hash=test_password,
                )
                review_session.add(reviewer)
                await review_session.flush()
                reviewer_ids.append(reviewer.id)

            # Get all product IDs
            result = await review_session.execute(
                select(Product.id).where(Product.is_active == True)
            )
            product_ids = [row[0] for row in result.all()]

            # Add 2-4 reviews per product
            review_count = 0
            for pid in product_ids:
                num_reviews = random.randint(3, 6)
                reviewers = random.sample(reviewer_ids, min(num_reviews, len(reviewer_ids)))
                for uid in reviewers:
                    selected_comment = random.choice(REVIEW_COMMENTS)
                    review = Review(
                        product_id=pid,
                        user_id=uid,
                        rating=random.choices([5, 4, 3, 2, 1], weights=[34, 32, 18, 10, 6])[0],
                        title=random.choice(REVIEW_TITLES),
                        text=selected_comment,
                        comment=selected_comment,
                        is_approved=True,
                    )
                    review_session.add(review)
                    review_count += 1

            await review_session.commit()
            print(f"✅ Seeded {review_count} reviews from {len(reviewer_ids)} users")

        print(
            f"✅ Seeded {len(SEED_DATA)} brands, "
            f"{len(all_vehicle_models)} vehicle models, "
            f"{len(PRODUCTS)} products"
        )
        print(f"   Categories: {len(set(p['category'] for p in PRODUCTS))}")


if __name__ == "__main__":
    asyncio.run(seed())
