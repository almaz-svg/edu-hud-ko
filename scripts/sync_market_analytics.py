import argparse
import asyncio

from app.db.database import AsyncSessionLocal
from app.services.analytics_service import AnalyticsService


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description='Sync market analytics data from HH.kz or prepare demo data.')
    parser.add_argument('--demo-only', action='store_true', help='Only prepare demo analytics data')
    parser.add_argument('--profession-slug', action='append', dest='profession_slugs', default=None, help='Limit sync to one or more profession slugs')
    parser.add_argument('--city-slug', action='append', dest='city_slugs', default=None, help='Limit sync to one or more city slugs')
    return parser.parse_args()


async def main() -> None:
    args = parse_args()
    async with AsyncSessionLocal() as db:
        result = await AnalyticsService.refresh_forecasts(
            db,
            profession_slugs=args.profession_slugs,
            city_slugs=args.city_slugs,
            live=not args.demo_only,
        )
        print(result)


if __name__ == '__main__':
    asyncio.run(main())
