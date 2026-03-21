"""
SEO Routes
Sitemap.xml generation with product, category, and static page URLs.
"""

from fastapi import APIRouter, Depends
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from database import get_session
from models import Product

router = APIRouter(tags=["seo"])

SITE_URL = "https://bikewala.in"

STATIC_PAGES = [
    {"loc": "/", "priority": "1.0", "changefreq": "daily"},
    {"loc": "/about", "priority": "0.6", "changefreq": "monthly"},
    {"loc": "/contact", "priority": "0.6", "changefreq": "monthly"},
    {"loc": "/shipping-policy", "priority": "0.4", "changefreq": "yearly"},
    {"loc": "/returns-policy", "priority": "0.4", "changefreq": "yearly"},
    {"loc": "/privacy-policy", "priority": "0.4", "changefreq": "yearly"},
    {"loc": "/terms", "priority": "0.4", "changefreq": "yearly"},
]

CATEGORY_SLUGS = [
    "crash-guard", "fog-lights", "top-box", "frame-slider",
    "handlebar", "radiator-guard", "mounts", "engine-guard",
    "tail-tidy", "visor", "pannier-box", "saddle-stay",
]


@router.get("/sitemap.xml")
async def sitemap(session: AsyncSession = Depends(get_session)):
    """Generate dynamic XML sitemap"""
    urls = []

    # Static pages
    for page in STATIC_PAGES:
        urls.append(
            f'  <url>\n'
            f'    <loc>{SITE_URL}{page["loc"]}</loc>\n'
            f'    <changefreq>{page["changefreq"]}</changefreq>\n'
            f'    <priority>{page["priority"]}</priority>\n'
            f'  </url>'
        )

    # Category pages
    for slug in CATEGORY_SLUGS:
        urls.append(
            f'  <url>\n'
            f'    <loc>{SITE_URL}/category/{slug}</loc>\n'
            f'    <changefreq>weekly</changefreq>\n'
            f'    <priority>0.8</priority>\n'
            f'  </url>'
        )

    # Product pages
    result = await session.execute(
        select(Product.id, Product.updated_at)
        .where(Product.is_active == True)
        .order_by(Product.id)
    )
    products = result.all()

    for pid, updated_at in products:
        lastmod = updated_at.strftime("%Y-%m-%d") if updated_at else ""
        urls.append(
            f'  <url>\n'
            f'    <loc>{SITE_URL}/product/{pid}</loc>\n'
            f'    <lastmod>{lastmod}</lastmod>\n'
            f'    <changefreq>weekly</changefreq>\n'
            f'    <priority>0.9</priority>\n'
            f'  </url>'
        )

    xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "\n".join(urls) + "\n"
        '</urlset>'
    )

    return Response(content=xml, media_type="application/xml")
