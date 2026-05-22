# -*- coding: utf-8 -*-
"""
Base settings for ClaimChase Django project.
Configuration common to all environments (dev, prod, test).
"""

import os
from pathlib import Path
from decouple import config

# Build paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
APPS_DIR = BASE_DIR / "claimchase" / "apps"

# SECURITY
SECRET_KEY = config('SECRET_KEY', default='django-insecure-change-me-in-production')
DEBUG = config('DEBUG', default=False, cast=bool)
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1', cast=lambda v: [s.strip() for s in v.split(',')])

# Django apps
INSTALLED_APPS = [
    'unfold',  # Modern admin UI - must be first
    'adminpanel.apps.UnfoldAdminConfig',  # Custom admin using Unfold
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    
    # Unfold contrib apps
    'unfold.contrib.filters',
    'unfold.contrib.forms',
    'unfold.contrib.inlines',
    
    # Third-party apps
    'rest_framework',
    'rest_framework_simplejwt',
    'corsheaders',
    'drf_spectacular',
    'storages',
    
    # Local apps
    'claimchase.apps.users.apps.UsersConfig',
    'claimchase.apps.grievance_core.apps.GrievanceCoreConfig',
    'claimchase.apps.consumer_disputes.apps.ConsumerDisputesConfig',
    'claimchase.apps.medical_review.apps.MedicalReviewConfig',
    'claimchase.apps.legal.apps.LegalConfig',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'whitenoise.middleware.WhiteNoiseMiddleware',  # Serve static files in production
    'corsheaders.middleware.CorsMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'claimchase.urls'

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [BASE_DIR / 'templates'],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'claimchase.wsgi.application'

# Database (override in dev.py/prod.py)
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('DB_NAME', default='claimchase_db'),
        'USER': config('DB_USER', default='postgres'),
        'PASSWORD': config('DB_PASSWORD', default='postgres'),
        'HOST': config('DB_HOST', default='localhost'),
        'PORT': config('DB_PORT', default='5432'),
    }
}

# Password validation
AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# Internationalization
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True

# Static & Media files
STATIC_URL = '/static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'
STATICFILES_DIRS = [BASE_DIR / 'static'] if (BASE_DIR / 'static').exists() else []

MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# Auth
AUTH_USER_MODEL = 'users.CustomUser'

# REST Framework
REST_FRAMEWORK = {
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 20,
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'claimchase.apps.users.cookie_auth.JWTCookieAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_FILTER_BACKENDS': [
        'django_filters.rest_framework.DjangoFilterBackend',
        'rest_framework.filters.SearchFilter',
        'rest_framework.filters.OrderingFilter',
    ],
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}

from datetime import timedelta

SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(minutes=15),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'ROTATE_REFRESH_TOKENS': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
}

# CORS
CORS_ALLOWED_ORIGINS = config(
    'CORS_ALLOWED_ORIGINS',
    default='http://localhost:8080',
    cast=lambda v: [s.strip() for s in v.split(',')]
)

CORS_ALLOW_CREDENTIALS = True
CORS_ALLOW_HEADERS = [
    'accept',
    'accept-encoding',
    'authorization',
    'content-type',
    'dnt',
    'origin',
    'user-agent',
    'x-csrftoken',
    'x-requested-with',
]
CORS_ALLOW_METHODS = [
    'DELETE',
    'GET',
    'OPTIONS',
    'PATCH',
    'POST',
    'PUT',
]

# Frontend URL for document proxying (hides backend API URL)
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:3001')

# Allowed origins for document downloads (security)
ALLOWED_DOCUMENT_ORIGINS = CORS_ALLOWED_ORIGINS + [FRONTEND_URL]

# Default primary key field type
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# Cloudflare R2 Storage
R2_ACCOUNT_ID = config('R2_ACCOUNT_ID', default='')
R2_ACCESS_KEY_ID = config('R2_ACCESS_KEY_ID', default='')
R2_SECRET_ACCESS_KEY = config('R2_SECRET_ACCESS_KEY', default='')
R2_BUCKET_NAME = config('R2_BUCKET_NAME', default='claimchase-documents')
R2_CUSTOM_DOMAIN = config('R2_CUSTOM_DOMAIN', default='')

# Google Cloud Vision — service account path takes priority, API key as fallback
GOOGLE_APPLICATION_CREDENTIALS = config('GOOGLE_APPLICATION_CREDENTIALS', default='')
GOOGLE_CLOUD_VISION_API = config('GOOGLE_CLOUD_VISION_API', default='')

AWS_S3_ENDPOINT_URL = f'https://{R2_ACCOUNT_ID}.r2.cloudflarestorage.com'
AWS_ACCESS_KEY_ID = R2_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY = R2_SECRET_ACCESS_KEY
AWS_STORAGE_BUCKET_NAME = R2_BUCKET_NAME
AWS_S3_REGION_NAME = 'auto'
AWS_DEFAULT_ACL = None
AWS_QUERYSTRING_AUTH = True
AWS_QUERYSTRING_EXPIRE = 900  # 15 min — matches DocumentAccessToken.TOKEN_EXPIRY
AWS_S3_SIGNATURE_VERSION = 's3v4'
AWS_S3_FILE_OVERWRITE = False
AWS_S3_OBJECT_PARAMETERS = {'CacheControl': 'max-age=86400'}

# Logging


LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'INFO',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'claimchase': {
            'handlers': ['console'],
            'level': 'DEBUG',
            'propagate': False,
        },
    },
}

# Google OAuth & Gmail Integration
GOOGLE_OAUTH_CLIENT_ID = config('GOOGLE_OAUTH_CLIENT_ID', default='')
GOOGLE_OAUTH_CLIENT_SECRET = config('GOOGLE_OAUTH_CLIENT_SECRET', default='')
GOOGLE_OAUTH_REDIRECT_URI = config('GOOGLE_OAUTH_REDIRECT_URI', default='http://localhost:8000/api/auth/gmail/callback/')
FRONTEND_URL = config('FRONTEND_URL', default='http://localhost:5173')

# Gmail OAuth Scopes - Minimal permissions for privacy compliance
# gmail.send: Send emails on behalf of user
GMAIL_SCOPES = [
    'https://www.googleapis.com/auth/gmail.send',
]

# Google Login (SSO) — includes identity + Gmail send in one consent
GOOGLE_LOGIN_REDIRECT_URI = config('GOOGLE_LOGIN_REDIRECT_URI', default='http://localhost:8080/auth/google/callback')
GOOGLE_LOGIN_SCOPES = [
    'openid',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
    'https://www.googleapis.com/auth/gmail.send',
]

# Gmail Pub/Sub Configuration for incoming email notifications
# Format: projects/{project_id}/topics/{topic_name}
GMAIL_PUBSUB_TOPIC = config(
    'GMAIL_PUBSUB_TOPIC', 
    default='projects/your-gcp-project-id/topics/gmail-notifications'
)

# Encryption key for storing sensitive tokens (use SECRET_KEY)
ENCRYPTION_KEY = SECRET_KEY[:32]  # First 32 chars of SECRET_KEY

# File storage — Cloudflare R2 via django-storages
# NOTE: DEFAULT_FILE_STORAGE was removed in Django 4.2+. Use STORAGES dict instead.
STORAGES = {
    "default": {
        "BACKEND": "storages.backends.s3boto3.S3Boto3Storage",
    },
    "staticfiles": {
        "BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage",
    },
}

# Log storage backend on startup so misconfiguration is immediately visible
import logging as _logging
_startup_logger = _logging.getLogger('claimchase.storage')
_r2_configured = bool(R2_ACCOUNT_ID and R2_ACCESS_KEY_ID and R2_SECRET_ACCESS_KEY)
_startup_logger.info(
    "[STORAGE] Backend: %s | R2 bucket: %s | Credentials present: %s | Endpoint: %s",
    STORAGES["default"]["BACKEND"],
    R2_BUCKET_NAME,
    _r2_configured,
    AWS_S3_ENDPOINT_URL,
)
if not _r2_configured:
    _startup_logger.warning(
        "[STORAGE] WARNING: R2 credentials missing — uploads will FAIL. "
        "Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY in .env"
    )

# OpenRouter AI configuration
OPENROUTER_API_KEY = config('OPENROUTER_API_KEY', default='')
# Fast/cheap model — runs on every document upload
OPENROUTER_SUMMARY_MODEL = config('OPENROUTER_SUMMARY_MODEL', default='google/gemini-2.0-flash-001')
# Quality model — runs only when user clicks "Generate with AI"
OPENROUTER_DRAFT_MODEL = config('OPENROUTER_DRAFT_MODEL', default='google/gemini-2.0-flash-001')

# Unfold Admin configuration
UNFOLD = {
    # Branding
    "SITE_TITLE": "AmicusClaims",
    "SITE_HEADER": "AmicusClaims",
    "SITE_SUBHEADER": "Insurance Grievance Management",
    "SITE_URL": "/",
    "SITE_SYMBOL": "gavel",
    
    # Features
    "SHOW_HISTORY": True,
    "SHOW_VIEW_ON_SITE": True,
    "SHOW_BACK_BUTTON": True,
    
    # Environment indicator
    "ENVIRONMENT": "claimchase.admin_callbacks.environment_callback",
    
    # Dashboard callback
    "DASHBOARD_CALLBACK": "claimchase.admin_callbacks.dashboard_callback",
    
    # App-specific dashboard callbacks
    "APPS": {
        "medical_review": {
            "DASHBOARD_CALLBACK": "claimchase.admin_callbacks.medical_review_dashboard_callback",
        },
        "consumer_disputes": {
            "DASHBOARD_CALLBACK": "claimchase.admin_callbacks.consumer_disputes_dashboard_callback",
        },
    },
    
    # Modern OKLCH Color Scheme - Professional Blue Theme
    "COLORS": {
        "base": {
            "50": "oklch(98% .01 250)",
            "100": "oklch(96% .015 250)",
            "200": "oklch(92% .02 250)",
            "300": "oklch(86% .025 250)",
            "400": "oklch(70% .03 250)",
            "500": "oklch(55% .04 250)",
            "600": "oklch(45% .04 250)",
            "700": "oklch(37% .04 250)",
            "800": "oklch(27% .03 250)",
            "900": "oklch(20% .025 250)",
            "950": "oklch(14% .02 250)",
        },
        "primary": {
            "50": "oklch(97% .02 250)",
            "100": "oklch(94% .05 250)",
            "200": "oklch(88% .09 250)",
            "300": "oklch(80% .14 250)",
            "400": "oklch(70% .18 250)",
            "500": "oklch(60% .22 250)",
            "600": "oklch(52% .22 250)",
            "700": "oklch(45% .2 250)",
            "800": "oklch(38% .16 250)",
            "900": "oklch(32% .12 250)",
            "950": "oklch(24% .09 250)",
        },
    },
    
    # Rounded borders for modern look
    "BORDER_RADIUS": "8px",
    
    # Sidebar configuration - Custom navigation only
    "SIDEBAR": {
        "show_search": True,
        "show_all_applications": False,  # Hide default app list, use custom navigation only
        "navigation": [
            # ══════════════════════════════════════════════════════════════
            # DASHBOARD
            # ══════════════════════════════════════════════════════════════
            {
                "title": "🏠 Dashboard",
                "separator": False,
                "collapsible": False,
                "items": [
                    {
                        "title": "Overview",
                        "icon": "dashboard",
                        "link": "/admin/",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # INSURANCE GRIEVANCES
            # ══════════════════════════════════════════════════════════════
            {
                "title": "🛡️ Insurance Grievances",
                "separator": True,
                "collapsible": True,
                "items": [
                    {
                        "title": "Cases",
                        "icon": "folder",
                        "link": "/admin/grievance_core/case/",
                        "badge": "claimchase.admin_callbacks.badge_callback_cases",
                        "badge_class": "bg-primary-600 text-white",
                    },
                    {
                        "title": "Documents",
                        "icon": "description",
                        "link": "/admin/grievance_core/document/",
                        "badge": "claimchase.admin_callbacks.badge_callback_documents",
                        "badge_class": "bg-amber-600 text-white",
                    },
                    {
                        "title": "Timeline",
                        "icon": "timeline",
                        "link": "/admin/grievance_core/casetimeline/",
                    },
                    {
                        "title": "Email Tracking",
                        "icon": "email",
                        "link": "/admin/grievance_core/emailtracking/",
                    },
                    {
                        "title": "Consents",
                        "icon": "verified",
                        "link": "/admin/grievance_core/consent/",
                    },
                    {
                        "title": "Insurance Companies",
                        "icon": "business",
                        "link": "/admin/grievance_core/insurancecompany/",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # CONSUMER DISPUTES
            # ══════════════════════════════════════════════════════════════
            {
                "title": "⚖️ Consumer Disputes",
                "separator": True,
                "collapsible": True,
                "items": [
                    {
                        "title": "Disputes",
                        "icon": "warning",
                        "link": "/admin/consumer_disputes/consumerdispute/",
                    },
                    {
                        "title": "Categories",
                        "icon": "category",
                        "link": "/admin/consumer_disputes/disputecategory/",
                    },
                    {
                        "title": "Entities",
                        "icon": "store",
                        "link": "/admin/consumer_disputes/entity/",
                    },
                    {
                        "title": "Dispute Documents",
                        "icon": "attachment",
                        "link": "/admin/consumer_disputes/disputedocument/",
                    },
                    {
                        "title": "Dispute Timeline",
                        "icon": "history",
                        "link": "/admin/consumer_disputes/disputetimeline/",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # MEDICAL REVIEW
            # ══════════════════════════════════════════════════════════════
            {
                "title": "🏥 Medical Review",
                "separator": True,
                "collapsible": True,
                "items": [
                    {
                        "title": "Assignments",
                        "icon": "assignment",
                        "link": "/admin/medical_review/reviewassignment/",
                        "badge": "claimchase.admin_callbacks.badge_callback_pending_reviews",
                        "badge_class": "bg-red-600 text-white",
                    },
                    {
                        "title": "Document Reviews",
                        "icon": "rate_review",
                        "link": "/admin/medical_review/documentreview/",
                    },
                    {
                        "title": "Reviewer Profiles",
                        "icon": "badge",
                        "link": "/admin/medical_review/medicalreviewerprofile/",
                    },
                    {
                        "title": "Statistics",
                        "icon": "analytics",
                        "link": "/admin/medical_review/reviewerstats/",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # EXPERT REVIEW
            # ══════════════════════════════════════════════════════════════
            {
                "title": "🎓 Expert Review",
                "separator": True,
                "collapsible": True,
                "items": [
                    {
                        "title": "Assignments",
                        "icon": "assignment",
                        "link": "/admin/consumer_disputes/disputeassignment/",
                        "badge": "claimchase.admin_callbacks.badge_callback_pending_expert_assignments",
                        "badge_class": "bg-purple-600 text-white",
                    },
                    {
                        "title": "Document Reviews",
                        "icon": "rate_review",
                        "link": "/admin/consumer_disputes/disputedocumentreview/",
                    },
                    {
                        "title": "Expert Profiles",
                        "icon": "school",
                        "link": "/admin/consumer_disputes/expertprofile/",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # USER MANAGEMENT
            # ══════════════════════════════════════════════════════════════
            {
                "title": "👥 User Management",
                "separator": True,
                "collapsible": True,
                "items": [
                    {
                        "title": "Users",
                        "icon": "people",
                        "link": "/admin/users/customuser/",
                        "badge": "claimchase.admin_callbacks.badge_callback_users",
                        "badge_class": "bg-emerald-600 text-white",
                    },
                ],
            },
            # ══════════════════════════════════════════════════════════════
            # AI SETTINGS
            # ══════════════════════════════════════════════════════════════
            {
                "title": "🤖 AI Settings",
                "separator": True,
                "collapsible": False,
                "items": [
                    {
                        "title": "Model Configuration",
                        "icon": "psychology",
                        "link": "/admin/grievance_core/aiconfig/",
                    },
                ],
            },
        ],
    },
}