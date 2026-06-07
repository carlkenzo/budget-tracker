"""
URL routing configuration for the API application.
Uses Django REST Framework routers for automatic URL generation.
"""
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    StudentViewSet, PaymentViewSet, FeeViewSet, PaymentEventViewSet,
    PaymentEventRecordViewSet, PaymentTransactionViewSet, login_view, logout_view, current_user_view,
    dashboard_export_summary
)

# Create a router and register viewsets
router = DefaultRouter()
router.register(r'students', StudentViewSet, basename='student')
router.register(r'payments', PaymentViewSet, basename='payment')
router.register(r'payment-transactions', PaymentTransactionViewSet, basename='payment-transaction')
router.register(r'fees', FeeViewSet, basename='fee')
router.register(r'payment-events', PaymentEventViewSet, basename='payment-event')
router.register(r'payment-event-records', PaymentEventRecordViewSet, basename='payment-event-record')

# URL patterns
urlpatterns = [
    # Authentication endpoints
    path('auth/login/', login_view, name='login'),
    path('auth/logout/', logout_view, name='logout'),
    path('auth/user/', current_user_view, name='current-user'),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    
    # Dashboard endpoints
    path('dashboard/export-summary/', dashboard_export_summary, name='dashboard-export-summary'),
    
    # API endpoints
    path('', include(router.urls)),
]
