from datetime import datetime

from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import relationship

from app.db.database import Base


class GraduateSpecialty(Base):
    __tablename__ = 'graduate_specialties'

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String, unique=True, nullable=False, index=True)
    source_slug = Column(String, nullable=False, index=True)
    source_specialty_id = Column(Integer, nullable=True, index=True)
    name_ru = Column(String, nullable=False, index=True)
    name_kz = Column(String, nullable=True)
    name_en = Column(String, nullable=True)
    education_level = Column(String, nullable=False, index=True)
    direction_key = Column(String, nullable=True, index=True)
    direction_slug = Column(String, nullable=True, index=True)
    direction_name = Column(String, nullable=True)
    summary = Column(Text, nullable=True)
    description = Column(Text, nullable=True)
    career_outlook = Column(Text, nullable=True)
    source_url = Column(String, nullable=False)
    institutions_source_url = Column(String, nullable=True)
    institutions_count = Column(Integer, nullable=False, default=0)
    cities_count = Column(Integer, nullable=False, default=0)
    matched_institutions_count = Column(Integer, nullable=False, default=0)
    average_employment_rate = Column(Float, nullable=True)
    average_students_count = Column(Integer, nullable=True)
    last_synced_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    institutions = relationship(
        'GraduateSpecialtyInstitution',
        back_populates='specialty',
        cascade='all, delete-orphan',
    )


class GraduateSpecialtyInstitution(Base):
    __tablename__ = 'graduate_specialty_institutions'
    __table_args__ = (
        UniqueConstraint('specialty_id', 'source_record_url', name='uq_graduate_specialty_source_record'),
    )

    id = Column(Integer, primary_key=True, index=True)
    specialty_id = Column(Integer, ForeignKey('graduate_specialties.id'), nullable=False, index=True)
    university_id = Column(Integer, ForeignKey('universities.id'), nullable=True, index=True)
    institution_name = Column(String, nullable=False, index=True)
    institution_city = Column(String, nullable=True, index=True)
    institution_kind = Column(String, nullable=True, index=True)
    source_record_url = Column(String, nullable=True)
    source_logo_url = Column(String, nullable=True)
    website_snapshot = Column(String, nullable=True)
    total_students_snapshot = Column(Integer, nullable=True)
    employment_rate_snapshot = Column(Float, nullable=True)
    rating_snapshot = Column(Float, nullable=True)
    programs_count_snapshot = Column(Integer, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    specialty = relationship('GraduateSpecialty', back_populates='institutions')
    university = relationship('University')
