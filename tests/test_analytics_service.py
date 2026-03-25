from datetime import date

from app.db.models_analytics import City, ProfessionCategory
from app.services.analytics_service import AnalyticsService


def test_salary_conversion_to_kzt():
    assert AnalyticsService._salary_to_kzt(1000, 2000, 'USD') == 765000.0
    assert AnalyticsService._salary_to_kzt(None, 100000, 'KZT') == 100000.0


def test_remove_outliers_drops_extreme_values():
    values = [180000, 200000, 210000, 220000, 10000000]
    filtered = AnalyticsService._remove_outliers(values)
    assert 10000000 not in filtered
    assert filtered == [180000, 200000, 210000, 220000]


def test_demo_snapshot_produces_valid_range():
    profession = ProfessionCategory(slug='software-engineer', market_cluster='technology')
    city = City(slug='almaty')

    snapshot = AnalyticsService._build_demo_snapshot(profession, city, date.today().replace(day=1))

    assert snapshot['min_salary'] <= snapshot['median_salary'] <= snapshot['max_salary']
    assert snapshot['average_salary'] >= snapshot['min_salary']
    assert snapshot['vacancies_count'] > 0
    assert 1 <= snapshot['demand_index'] <= 10
    assert 1 <= snapshot['competition_index'] <= 10
