const MOCK_SYNC_DATE = '2026-03-30T08:00:00.000Z';

const rawSpecialties = [
  {
    slug: 'university-information-systems',
    name: 'Информационные системы',
    education_level: 'university',
    direction_key: 'university:digital-technologies',
    direction_slug: 'digital-technologies',
    direction_name: 'Цифровые технологии',
    summary:
      'Профиль для абитуриентов, которые хотят сочетать бизнес-логику, аналитику и разработку цифровых продуктов.',
    description:
      'Специальность готовит специалистов для аналитики, проектирования и сопровождения корпоративных цифровых платформ. Выпускники чаще всего работают на стыке продуктовой команды, бизнеса и технической архитектуры.',
    career_outlook:
      'Выпускники могут работать системными аналитиками, product-менеджерами, BI-специалистами и координаторами цифровой трансформации.',
    source_url: 'https://www.vipusknik.kz/specialties/information-systems',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=information-systems',
    institutions: [
      {
        institution_name: 'Astana IT University',
        institution_city: 'Астана',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/astana-it-university',
        website: 'https://astanait.edu.kz',
        total_students: 9300,
        employment_rate: 86.4,
        rating: 4.5,
        programs_count: 18,
      },
      {
        institution_name: 'Satbayev University',
        institution_city: 'Алматы',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/satbayev-university',
        website: 'https://satbayev.university',
        total_students: 12500,
        employment_rate: 82.1,
        rating: 4.4,
        programs_count: 25,
      },
      {
        institution_name: 'SDU University',
        institution_city: 'Каскелен',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/sdu',
        website: 'https://sdu.edu.kz',
        total_students: 8200,
        employment_rate: 84.7,
        rating: 4.3,
        programs_count: 17,
      },
    ],
  },
  {
    slug: 'university-software-engineering',
    name: 'Программная инженерия',
    education_level: 'university',
    direction_key: 'university:digital-technologies',
    direction_slug: 'digital-technologies',
    direction_name: 'Цифровые технологии',
    summary:
      'Траектория для тех, кто хочет строить архитектуру сервисов, писать код и отвечать за жизненный цикл продукта.',
    description:
      'Программная инженерия фокусируется на проектировании, разработке, тестировании и поддержке программных систем. Внутри профиля обычно сильный уклон в практику, командную разработку и инженерные стандарты.',
    career_outlook:
      'Выпускники чаще всего выходят в backend, frontend, mobile, QA automation и инженерные роли, связанные с DevOps-практиками.',
    source_url: 'https://www.vipusknik.kz/specialties/software-engineering',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=software-engineering',
    institutions: [
      {
        institution_name: 'Astana IT University',
        institution_city: 'Астана',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/astana-it-university',
        website: 'https://astanait.edu.kz',
        total_students: 9300,
        employment_rate: 88.2,
        rating: 4.5,
        programs_count: 18,
      },
      {
        institution_name: 'Nazarbayev University',
        institution_city: 'Астана',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/nazarbayev-university',
        website: 'https://nu.edu.kz',
        total_students: 6900,
        employment_rate: 91.3,
        rating: 4.8,
        programs_count: 14,
      },
      {
        institution_name: 'SDU University',
        institution_city: 'Каскелен',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/sdu',
        website: 'https://sdu.edu.kz',
        total_students: 8200,
        employment_rate: 85.6,
        rating: 4.3,
        programs_count: 17,
      },
    ],
  },
  {
    slug: 'university-journalism',
    name: 'Журналистика',
    education_level: 'university',
    direction_key: 'university:media-communications',
    direction_slug: 'media-communications',
    direction_name: 'Медиа и коммуникации',
    summary:
      'Специальность для работы с редакцией, медиапродуктом, фактчекингом и цифровыми форматами повествования.',
    description:
      'Профиль охватывает редакционную работу, мультимедийный контент, исследование аудитории и медиаменеджмент. Большая часть траектории строится вокруг сильного письма, визуальных форматов и полевой практики.',
    career_outlook:
      'Выпускники могут развиваться в редакциях, digital-медиа, коммуникационных агентствах, PR и контент-командах.',
    source_url: 'https://www.vipusknik.kz/specialties/journalism',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=journalism',
    institutions: [
      {
        institution_name: 'КазНУ имени аль-Фараби',
        institution_city: 'Алматы',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/kaznu',
        website: 'https://farabi.university',
        total_students: 16300,
        employment_rate: 78.4,
        rating: 4.6,
        programs_count: 28,
      },
      {
        institution_name: 'ЕНУ имени Л.Н. Гумилева',
        institution_city: 'Астана',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/enu',
        website: 'https://enu.kz',
        total_students: 14200,
        employment_rate: 75.8,
        rating: 4.4,
        programs_count: 24,
      },
      {
        institution_name: 'Университет Туран',
        institution_city: 'Алматы',
        institution_kind: 'university',
        source_record_url: 'https://www.vipusknik.kz/institutions/university/turan',
        website: 'https://turan-edu.kz',
        total_students: 8700,
        employment_rate: 73.5,
        rating: 4.1,
        programs_count: 19,
      },
    ],
  },
  {
    slug: 'college-web-development',
    name: 'Веб-разработка',
    education_level: 'college',
    direction_key: 'college:digital-practice',
    direction_slug: 'digital-practice',
    direction_name: 'Цифровая практика',
    summary:
      'Прикладной маршрут с фокусом на интерфейсы, сайты, CMS и быстрый выход в junior-позиции или на стажировки.',
    description:
      'Программа обычно строится вокруг HTML, CSS, JavaScript, баз данных и практики по созданию клиентских и серверных частей веб-сервисов. Важную роль играют портфолио-проекты и работа с заказным брифом.',
    career_outlook:
      'Выпускники стартуют как junior web-разработчики, контент-инженеры, QA-стажеры и специалисты по поддержке цифровых продуктов.',
    source_url: 'https://www.vipusknik.kz/specialties/web-development',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=web-development',
    institutions: [
      {
        institution_name: 'Алматинский колледж цифровых технологий',
        institution_city: 'Алматы',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/almaty-digital-college',
        website: null,
        total_students: 2100,
        employment_rate: 71.2,
        rating: 4.1,
        programs_count: 9,
      },
      {
        institution_name: 'Астанинский политехнический колледж',
        institution_city: 'Астана',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/astana-polytechnic',
        website: null,
        total_students: 2800,
        employment_rate: 74.8,
        rating: 4.0,
        programs_count: 12,
      },
      {
        institution_name: 'Карагандинский высший политехнический колледж',
        institution_city: 'Караганда',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/karaganda-polytechnic',
        website: null,
        total_students: 2400,
        employment_rate: 69.9,
        rating: 3.9,
        programs_count: 11,
      },
    ],
  },
  {
    slug: 'college-hotel-service',
    name: 'Гостиничный сервис',
    education_level: 'college',
    direction_key: 'college:service-tourism',
    direction_slug: 'service-tourism',
    direction_name: 'Сервис и туризм',
    summary:
      'Траектория для операционной работы в гостиницах, сервисных центрах, туризме и клиентском сопровождении.',
    description:
      'Программа собирает сервисные сценарии, стандарты гостеприимства, основы продаж и организацию клиентского опыта. Многое завязано на офлайн-практику, дисциплину и коммуникацию.',
    career_outlook:
      'Выпускники работают администраторами, супервайзерами смен, координаторами приема гостей и ассистентами в индустрии туризма.',
    source_url: 'https://www.vipusknik.kz/specialties/hotel-service',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=hotel-service',
    institutions: [
      {
        institution_name: 'Алматинский колледж туризма и гостеприимства',
        institution_city: 'Алматы',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/almaty-hospitality',
        website: null,
        total_students: 1850,
        employment_rate: 67.4,
        rating: 3.8,
        programs_count: 8,
      },
      {
        institution_name: 'Шымкентский сервисный колледж',
        institution_city: 'Шымкент',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/shymkent-service',
        website: null,
        total_students: 1600,
        employment_rate: 65.1,
        rating: 3.7,
        programs_count: 7,
      },
      {
        institution_name: 'Колледж гостеприимства Актау',
        institution_city: 'Актау',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/aktau-hospitality',
        website: null,
        total_students: 1320,
        employment_rate: 68.6,
        rating: 3.9,
        programs_count: 6,
      },
    ],
  },
  {
    slug: 'college-accounting-audit',
    name: 'Учет и аудит',
    education_level: 'college',
    direction_key: 'college:economics-management',
    direction_slug: 'economics-management',
    direction_name: 'Экономика и управление',
    summary:
      'Практический профиль для бухгалтерии, документооборота, финансовой отчетности и офисных финансовых процессов.',
    description:
      'Специальность дает базу по бухгалтерскому учету, налоговым режимам, электронному документообороту и работе с первичной финансовой документацией. Маршрут часто подходит тем, кто ищет стабильный офисный старт.',
    career_outlook:
      'Выпускники идут в junior-бухгалтерию, финансовую поддержку, казначейские процессы и внутренний документооборот компаний.',
    source_url: 'https://www.vipusknik.kz/specialties/accounting-audit',
    institutions_source_url: 'https://www.vipusknik.kz/specialties?specialty=accounting-audit',
    institutions: [
      {
        institution_name: 'Алматинский экономический колледж',
        institution_city: 'Алматы',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/almaty-economics',
        website: null,
        total_students: 2600,
        employment_rate: 72.5,
        rating: 4.0,
        programs_count: 10,
      },
      {
        institution_name: 'Кокшетауский высший колледж',
        institution_city: 'Кокшетау',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/kokshetau-college',
        website: null,
        total_students: 1900,
        employment_rate: 69.8,
        rating: 3.9,
        programs_count: 9,
      },
      {
        institution_name: 'Костанайский бизнес-колледж',
        institution_city: 'Костанай',
        institution_kind: 'college',
        source_record_url: 'https://www.vipusknik.kz/institutions/college/kostanay-business',
        website: null,
        total_students: 1740,
        employment_rate: 71.6,
        rating: 3.8,
        programs_count: 8,
      },
    ],
  },
];

const roundToOne = (value) => Math.round(value * 10) / 10;

const buildMetrics = (institutions) => {
  const students = institutions.map((item) => item.total_students).filter((value) => value != null);
  const employment = institutions.map((item) => item.employment_rate).filter((value) => value != null);
  const cities = new Set(institutions.map((item) => item.institution_city).filter(Boolean));

  return {
    institutions_count: institutions.length,
    cities_count: cities.size,
    matched_institutions_count: institutions.length,
    average_employment_rate: employment.length ? roundToOne(employment.reduce((sum, value) => sum + value, 0) / employment.length) : null,
    average_students_count: students.length ? Math.round(students.reduce((sum, value) => sum + value, 0) / students.length) : null,
    top_city: (() => {
      const counts = new Map();
      institutions.forEach((item) => {
        if (!item.institution_city) return;
        counts.set(item.institution_city, (counts.get(item.institution_city) || 0) + 1);
      });
      return [...counts.entries()].sort((left, right) => right[1] - left[1])[0]?.[0] || null;
    })(),
    highest_employment_rate: employment.length ? Math.max(...employment) : null,
    largest_student_body: students.length ? Math.max(...students) : null,
  };
};

const buildCityDistribution = (institutions) => {
  const counts = institutions.reduce((accumulator, item) => {
    if (!item.institution_city) {
      return accumulator;
    }
    accumulator[item.institution_city] = (accumulator[item.institution_city] || 0) + 1;
    return accumulator;
  }, {});

  return Object.entries(counts)
    .sort((left, right) => right[1] - left[1])
    .map(([label, value]) => ({ label, value }));
};

const buildValueLeaders = (institutions, key) =>
  institutions
    .filter((item) => item[key] != null)
    .sort((left, right) => right[key] - left[key])
    .map((item) => ({
      label: item.institution_name,
      value: item[key],
    }));

const specialtyDetails = rawSpecialties.map((specialty) => ({
  slug: specialty.slug,
  name: specialty.name,
  name_ru: specialty.name,
  education_level: specialty.education_level,
  direction_key: specialty.direction_key,
  direction_slug: specialty.direction_slug,
  direction_name: specialty.direction_name,
  summary: specialty.summary,
  description: specialty.description,
  career_outlook: specialty.career_outlook,
  source_url: specialty.source_url,
  institutions_source_url: specialty.institutions_source_url,
  last_synced_at: MOCK_SYNC_DATE,
  metrics: buildMetrics(specialty.institutions),
  city_distribution: buildCityDistribution(specialty.institutions),
  employment_leaders: buildValueLeaders(specialty.institutions, 'employment_rate'),
  student_distribution: buildValueLeaders(specialty.institutions, 'total_students'),
  institutions: specialty.institutions,
}));

const specialtyIndex = new Map(specialtyDetails.map((item) => [item.slug, item]));

const specialtyList = specialtyDetails
  .map((item) => ({
    slug: item.slug,
    name: item.name,
    name_ru: item.name_ru,
    education_level: item.education_level,
    direction_key: item.direction_key,
    direction_slug: item.direction_slug,
    direction_name: item.direction_name,
    summary: item.summary,
    career_outlook: item.career_outlook,
    institutions_count: item.metrics.institutions_count,
    cities_count: item.metrics.cities_count,
    matched_institutions_count: item.metrics.matched_institutions_count,
    average_employment_rate: item.metrics.average_employment_rate,
    average_students_count: item.metrics.average_students_count,
  }))
  .sort((left, right) => {
    if (right.institutions_count !== left.institutions_count) {
      return right.institutions_count - left.institutions_count;
    }
    return left.name.localeCompare(right.name, 'ru');
  });

const levelLabels = {
  university: 'University',
  college: 'College',
};

const filterSpecialties = ({ query = '', educationLevel = '', directionKey = '' }) => {
  const normalizedQuery = query.trim().toLowerCase();

  return specialtyList.filter((item) => {
    if (educationLevel && item.education_level !== educationLevel) {
      return false;
    }

    if (directionKey && item.direction_key !== directionKey) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const searchBlob = [item.name, item.summary, item.career_outlook, item.direction_name]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    return searchBlob.includes(normalizedQuery);
  });
};

export const getGraduateAnalyticsMockFilters = () => {
  const levelCounts = specialtyList.reduce((accumulator, item) => {
    accumulator[item.education_level] = (accumulator[item.education_level] || 0) + 1;
    return accumulator;
  }, {});

  const directionCounts = specialtyList.reduce((accumulator, item) => {
    if (!item.direction_key) {
      return accumulator;
    }

    if (!accumulator[item.direction_key]) {
      accumulator[item.direction_key] = {
        slug: item.direction_key,
        label: item.direction_name || item.direction_key,
        count: 0,
      };
    }

    accumulator[item.direction_key].count += 1;
    return accumulator;
  }, {});

  return {
    total_specialties: specialtyList.length,
    education_levels: Object.entries(levelCounts).map(([slug, count]) => ({
      slug,
      label: levelLabels[slug] || slug,
      count,
    })),
    directions: Object.values(directionCounts).sort((left, right) => left.label.localeCompare(right.label, 'ru')),
  };
};

export const getGraduateAnalyticsMockSpecialties = ({
  query = '',
  educationLevel = '',
  directionKey = '',
  page = 1,
  perPage = 12,
} = {}) => {
  const filtered = filterSpecialties({ query, educationLevel, directionKey });
  const safePerPage = Math.max(1, perPage);
  const totalPages = filtered.length ? Math.ceil(filtered.length / safePerPage) : 0;
  const safePage = totalPages ? Math.min(Math.max(page, 1), totalPages) : 1;
  const startIndex = (safePage - 1) * safePerPage;

  return {
    items: filtered.slice(startIndex, startIndex + safePerPage),
    total: filtered.length,
    page: safePage,
    per_page: safePerPage,
    total_pages: totalPages,
  };
};

export const getGraduateAnalyticsMockSpecialtyDetail = (slug) => {
  const detail = specialtyIndex.get(slug);
  if (!detail) {
    return null;
  }

  const relatedPool = specialtyList.filter(
    (item) =>
      item.slug !== detail.slug &&
      (item.direction_key === detail.direction_key || item.education_level === detail.education_level)
  );

  return {
    ...detail,
    related_specialties: relatedPool.slice(0, 6).map((item) => ({
      slug: item.slug,
      name: item.name,
      education_level: item.education_level,
      institutions_count: item.institutions_count,
    })),
  };
};
