from datetime import date, datetime

from sqlalchemy import Boolean, Column, Date, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class City(Base):
    __tablename__ = 'analytics_cities'

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False, index=True)
    name_ru = Column(String, nullable=False)
    name_kz = Column(String, nullable=True)
    name_en = Column(String, nullable=True)
    hh_area_id = Column(Integer, nullable=True, unique=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    forecasts = relationship('MarketForecast', back_populates='city', cascade='all, delete-orphan')
    skills = relationship('ProfessionSkill', back_populates='city')


class ProfessionCategory(Base):
    __tablename__ = 'profession_categories'

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    name = Column(String, nullable=False, index=True)
    name_ru = Column(String, nullable=False)
    name_kz = Column(String, nullable=True)
    name_en = Column(String, nullable=True)
    search_query = Column(String, nullable=False)
    market_cluster = Column(String, nullable=False, default='general')
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    forecasts = relationship('MarketForecast', back_populates='profession', cascade='all, delete-orphan')
    skills = relationship('ProfessionSkill', back_populates='profession', cascade='all, delete-orphan')


class MarketForecast(Base):
    __tablename__ = 'market_forecasts'

    id = Column(Integer, primary_key=True, index=True)
    profession_id = Column(Integer, ForeignKey('profession_categories.id'), nullable=False, index=True)
    city_id = Column(Integer, ForeignKey('analytics_cities.id'), nullable=True, index=True)
    average_salary = Column(Float, nullable=True)
    median_salary = Column(Float, nullable=True)
    min_salary = Column(Float, nullable=True)
    max_salary = Column(Float, nullable=True)
    vacancies_count = Column(Integer, nullable=False, default=0)
    demand_index = Column(Float, nullable=False, default=1.0)
    competition_index = Column(Float, nullable=False, default=1.0)
    source_label = Column(String, nullable=True, default='demo')
    source_notes = Column(Text, nullable=True)
    snapshot_date = Column(Date, nullable=False, index=True, default=date.today)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    profession = relationship('ProfessionCategory', back_populates='forecasts')
    city = relationship('City', back_populates='forecasts')


class ProfessionSkill(Base):
    __tablename__ = 'profession_skills'

    id = Column(Integer, primary_key=True, index=True)
    profession_id = Column(Integer, ForeignKey('profession_categories.id'), nullable=False, index=True)
    city_id = Column(Integer, ForeignKey('analytics_cities.id'), nullable=True, index=True)
    snapshot_date = Column(Date, nullable=False, index=True, default=date.today)
    skill_name = Column(String, nullable=False, index=True)
    mention_percentage = Column(Float, nullable=False, default=0.0)
    source_label = Column(String, nullable=True, default='demo')
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    profession = relationship('ProfessionCategory', back_populates='skills')
    city = relationship('City', back_populates='skills')
