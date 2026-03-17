"""
Seed script — populates the database with sample brands, models, and products.
Run: python seed.py
"""

import asyncio
from sqlmodel import SQLModel
from database import engine, async_session
from models import Brand, VehicleModel, Product, ProductVehicleModel


SEED_DATA = {
    "Royal Enfield": {
        "models": [
            ("Himalayan 450", 2025),
            ("Classic 350", 2024),
            ("Hunter 350", 2024),
            ("Guerrilla 450", 2025),
        ],
    },
    "KTM": {
        "models": [
            ("Duke 390 Gen3", 2025),
            ("Duke 200", 2024),
            ("Adventure 390", 2025),
            ("RC 390", 2024),
        ],
    },
    "Yamaha": {
        "models": [
            ("MT-15 V2", 2024),
            ("R15 V4", 2024),
            ("FZ-S FI", 2024),
            ("Aerox 155", 2024),
        ],
    },
    "Honda": {
        "models": [
            ("CB300F", 2024),
            ("Hornet 2.0", 2024),
            ("Highness 350", 2024),
            ("SP125", 2024),
        ],
    },
    "Bajaj": {
        "models": [
            ("Pulsar NS400Z", 2025),
            ("Pulsar NS200", 2024),
            ("Dominar 400", 2024),
        ],
    },
    "TVS": {
        "models": [
            ("Apache RTR 310", 2025),
            ("Apache RR 310", 2024),
            ("Ronin 225", 2024),
        ],
    },
}

PRODUCTS = [
    {
        "name": "Premium Crash Guard - Stainless Steel",
        "description": "Heavy-duty stainless steel crash guard with mounting hardware",
        "price": 3499,
        "category": "Crash Guard",
        "sku": "CG-SS-001",
        "image_url": "https://placehold.co/600x400/1a1a2e/f97316?font=raleway&text=Crash+Guard%0AStainless+Steel",
        "thumbnail_url": "https://placehold.co/300x200/1a1a2e/f97316?font=raleway&text=Crash+Guard",
    },
    {
        "name": "LED Fog Light Kit (Pair)",
        "description": "40W CREE LED fog lights with wiring harness and switch",
        "price": 2799,
        "category": "Fog Lights",
        "sku": "FL-LED-001",
        "image_url": "https://placehold.co/600x400/0f3460/ffdd57?font=raleway&text=LED+Fog+Light%0A40W+CREE+Kit",
        "thumbnail_url": "https://placehold.co/300x200/0f3460/ffdd57?font=raleway&text=Fog+Lights",
    },
    {
        "name": "Aluminum Top Box 45L",
        "description": "Waterproof aluminum top box with universal mounting plate",
        "price": 8999,
        "category": "Top Box",
        "sku": "TB-AL-001",
        "image_url": "https://placehold.co/600x400/16213e/00d4aa?font=raleway&text=Top+Box+45L%0AWaterproof+Aluminum",
        "thumbnail_url": "https://placehold.co/300x200/16213e/00d4aa?font=raleway&text=Top+Box+45L",
    },
    {
        "name": "Frame Slider Kit - CNC Machined",
        "description": "CNC machined Delrin frame sliders with titanium bolts",
        "price": 1899,
        "category": "Frame Slider",
        "sku": "FS-CNC-001",
        "image_url": "https://placehold.co/600x400/533483/e0aaff?font=raleway&text=Frame+Sliders%0ACNC+Machined",
        "thumbnail_url": "https://placehold.co/300x200/533483/e0aaff?font=raleway&text=Frame+Sliders",
    },
    {
        "name": "Handle Bar Riser 25mm",
        "description": "CNC aluminum handle bar riser for upright riding position",
        "price": 1299,
        "category": "Handlebar",
        "sku": "HB-RSR-001",
        "image_url": "https://placehold.co/600x400/e94560/ffffff?font=raleway&text=Bar+Riser%0A25mm+CNC+Aluminum",
        "thumbnail_url": "https://placehold.co/300x200/e94560/ffffff?font=raleway&text=Bar+Riser",
    },
    {
        "name": "Radiator Guard - Stainless Mesh",
        "description": "Precision-cut stainless steel radiator guard",
        "price": 999,
        "category": "Radiator Guard",
        "sku": "RG-SS-001",
        "image_url": "https://placehold.co/600x400/2b2d42/8d99ae?font=raleway&text=Radiator+Guard%0AStainless+Mesh",
        "thumbnail_url": "https://placehold.co/300x200/2b2d42/8d99ae?font=raleway&text=Radiator+Guard",
    },
    {
        "name": "Mobile Mount with Charger",
        "description": "Vibration-dampened phone mount with QC 3.0 USB charger",
        "price": 1499,
        "category": "Mounts",
        "sku": "MM-QC-001",
        "image_url": "https://placehold.co/600x400/f97316/ffffff?font=raleway&text=Mobile+Mount%0AQC+3.0+Charger",
        "thumbnail_url": "https://placehold.co/300x200/f97316/ffffff?font=raleway&text=Mobile+Mount",
    },
    {
        "name": "Engine Guard / Skid Plate",
        "description": "3mm thick aluminum engine bash plate",
        "price": 4299,
        "category": "Engine Guard",
        "sku": "EG-AL-001",
        "image_url": "https://placehold.co/600x400/3c096c/d0bfff?font=raleway&text=Engine+Guard%0A3mm+Aluminum+Plate",
        "thumbnail_url": "https://placehold.co/300x200/3c096c/d0bfff?font=raleway&text=Engine+Guard",
    },
    {
        "name": "Tail Tidy / Fender Eliminator",
        "description": "Stainless steel tail tidy with LED number plate light",
        "price": 899,
        "category": "Tail Tidy",
        "sku": "TT-SS-001",
        "image_url": "https://placehold.co/600x400/1b4332/95d5b2?font=raleway&text=Tail+Tidy%0ALED+Number+Plate",
        "thumbnail_url": "https://placehold.co/300x200/1b4332/95d5b2?font=raleway&text=Tail+Tidy",
    },
    {
        "name": "Touring Windshield - Adjustable",
        "description": "Smoked acrylic adjustable touring windshield",
        "price": 2499,
        "category": "Visor",
        "sku": "WS-ADJ-001",
        "image_url": "https://placehold.co/600x400/023e8a/90e0ef?font=raleway&text=Windshield%0AAdjustable+Touring",
        "thumbnail_url": "https://placehold.co/300x200/023e8a/90e0ef?font=raleway&text=Windshield",
    },
    {
        "name": "Pannier Box Set 36L (Pair)",
        "description": "Matched pair of waterproof aluminum pannier boxes",
        "price": 14999,
        "category": "Pannier Box",
        "sku": "PB-AL-001",
        "image_url": "https://placehold.co/600x400/4a4e69/c9ada7?font=raleway&text=Pannier+Boxes%0A36L+Aluminum+Pair",
        "thumbnail_url": "https://placehold.co/300x200/4a4e69/c9ada7?font=raleway&text=Pannier+Boxes",
    },
    {
        "name": "Saddle Stay with Jerry Can Mount",
        "description": "Heavy-duty saddle stay with rotopax jerry can mount",
        "price": 3999,
        "category": "Saddle Stay",
        "sku": "SS-JC-001",
        "image_url": "https://placehold.co/600x400/6c584c/ddb892?font=raleway&text=Saddle+Stay%0AJerry+Can+Mount",
        "thumbnail_url": "https://placehold.co/300x200/6c584c/ddb892?font=raleway&text=Saddle+Stay",
    },
]


async def seed():
    async with engine.begin() as conn:
        await conn.run_sync(SQLModel.metadata.drop_all)
        await conn.run_sync(SQLModel.metadata.create_all)

    async with async_session() as session:
        # Create brands and models
        all_vehicle_models = []
        for brand_name, data in SEED_DATA.items():
            brand = Brand(name=brand_name)
            session.add(brand)
            await session.flush()

            for model_name, year in data["models"]:
                vm = VehicleModel(name=model_name, year=year, brand_id=brand.id)
                session.add(vm)
                await session.flush()
                all_vehicle_models.append(vm)

        # Create products and link to random vehicle models
        for i, prod_data in enumerate(PRODUCTS):
            product = Product(**prod_data, quantity_in_stock=50)
            session.add(product)
            await session.flush()

            # Link each product to several vehicle models
            for j, vm in enumerate(all_vehicle_models):
                if (i + j) % 3 != 0:  # ~66% compatibility
                    link = ProductVehicleModel(
                        product_id=product.id,
                        vehicle_model_id=vm.id,
                    )
                    session.add(link)

        await session.commit()
        print(f"Seeded {len(SEED_DATA)} brands, {len(all_vehicle_models)} models, {len(PRODUCTS)} products")


if __name__ == "__main__":
    asyncio.run(seed())
