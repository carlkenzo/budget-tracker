"""
API ViewSets for the Budget Tracker application.
Provides CRUD operations for Student, Payment, and Fee models.
"""
from rest_framework import viewsets, filters, status
from rest_framework.decorators import api_view, permission_classes, action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django.db import models
from django.db.models import Count, Q
from django_filters.rest_framework import DjangoFilterBackend
from .models import Student, Payment, Fee, PaymentEvent, PaymentEventRecord, PaymentTransaction
from .serializers import (
    StudentSerializer, PaymentSerializer, FeeSerializer, UserSerializer,
    PaymentEventSerializer, PaymentEventCreateSerializer, PaymentEventUpdateSerializer,
    PaymentEventRecordSerializer, PaymentTransactionSerializer
)


class StudentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Student model providing CRUD operations.
    
    Endpoints:
    - GET /api/students/ - List all students
    - POST /api/students/ - Create new student
    - GET /api/students/{id}/ - Retrieve student details
    - PUT /api/students/{id}/ - Update student
    - PATCH /api/students/{id}/ - Partial update student
    - DELETE /api/students/{id}/ - Delete student
    """
    queryset = Student.objects.all()
    serializer_class = StudentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['enrollment_year', 'program', 'year_level']
    search_fields = ['student_id', 'full_name', 'email']
    ordering_fields = ['created_at', 'enrollment_year', 'full_name', 'year_level']
    ordering = ['-created_at']


class PaymentViewSet(viewsets.ModelViewSet):
    """
    Enhanced ViewSet for Payment model with transaction support.
    
    Endpoints:
    - GET /api/payments/ - List all payments
    - GET /api/payments/?student={id} - Filter by student
    - GET /api/payments/?status={status} - Filter by status
    - GET /api/payments/?payment_event={id} - Filter by payment event
    - GET /api/payments/?student__year_level={level} - Filter by year level
    - POST /api/payments/ - Create new payment
    - GET /api/payments/{id}/ - Retrieve payment details
    - PUT /api/payments/{id}/ - Update payment
    - PATCH /api/payments/{id}/ - Partial update payment
    - DELETE /api/payments/{id}/ - Delete payment
    - GET /api/payments/{id}/transactions/ - Get all transactions for payment
    - GET /api/payments/{id}/summary/ - Get payment summary with stats
    """
    queryset = Payment.objects.select_related(
        'student', 'payment_event'
    ).prefetch_related('transactions').all()
    serializer_class = PaymentSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['student', 'status', 'payment_event', 'student__year_level']
    search_fields = ['student__full_name', 'student__student_id', 'payment_event__event_name']
    ordering_fields = ['created_at', 'total_amount_due', 'amount_paid', 'remaining_balance']
    ordering = ['-created_at']
    
    @action(detail=True, methods=['get'])
    def transactions(self, request, pk=None):
        """
        Get all transactions for a specific payment.
        GET /api/payments/{id}/transactions/
        """
        from .serializers import PaymentTransactionSerializer
        
        payment = self.get_object()
        transactions = payment.transactions.all()
        serializer = PaymentTransactionSerializer(transactions, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """
        Get payment summary with transaction statistics.
        GET /api/payments/{id}/summary/
        """
        from .serializers import PaymentTransactionSerializer
        
        payment = self.get_object()
        transactions = payment.transactions.all()
        
        summary = {
            'payment_id': payment.id,
            'student_name': payment.student.full_name,
            'payment_event_name': payment.payment_event.event_name,
            'total_amount_due': str(payment.total_amount_due),
            'amount_paid': str(payment.amount_paid),
            'remaining_balance': str(payment.remaining_balance),
            'status': payment.status,
            'progress_percentage': (payment.amount_paid / payment.total_amount_due * 100) if payment.total_amount_due > 0 else 0,
            'transaction_count': transactions.count(),
            'transactions': PaymentTransactionSerializer(transactions, many=True).data
        }
        
        return Response(summary)


class PaymentTransactionViewSet(viewsets.ModelViewSet):
    """
    ViewSet for PaymentTransaction model.
    
    Endpoints:
    - GET /api/payment-transactions/ - List all transactions
    - GET /api/payment-transactions/?payment={id} - Filter by payment
    - GET /api/payment-transactions/?payment_method={method} - Filter by payment method
    - GET /api/payment-transactions/?payment__student={id} - Filter by student
    - POST /api/payment-transactions/ - Create new transaction
    - GET /api/payment-transactions/{id}/ - Retrieve transaction details
    - PUT /api/payment-transactions/{id}/ - Update transaction
    - PATCH /api/payment-transactions/{id}/ - Partial update transaction
    - DELETE /api/payment-transactions/{id}/ - Delete transaction
    """
    queryset = PaymentTransaction.objects.select_related(
        'payment__student', 'payment__payment_event', 'created_by'
    ).all()
    serializer_class = PaymentTransactionSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['payment', 'payment_method', 'payment__student']
    search_fields = ['reference_number', 'remarks', 'payment__student__full_name']
    ordering_fields = ['payment_date', 'amount_paid', 'created_at']
    ordering = ['-payment_date', '-created_at']
    
    def perform_create(self, serializer):
        """Set created_by to current user when creating transaction."""
        serializer.save(created_by=self.request.user)
    
    def perform_update(self, serializer):
        """Update transaction and trigger payment recalculation."""
        serializer.save()
        # Signal will automatically update parent payment
    
    def perform_destroy(self, instance):
        """Delete transaction and trigger payment recalculation."""
        instance.delete()
        # Signal will automatically update parent payment


class FeeViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Fee model providing CRUD operations with filtering.
    
    Endpoints:
    - GET /api/fees/ - List all fees
    - GET /api/fees/?academic_year={year} - Filter by academic year
    - GET /api/fees/?fee_type={type} - Filter by fee type
    - POST /api/fees/ - Create new fee
    - GET /api/fees/{id}/ - Retrieve fee details
    - PUT /api/fees/{id}/ - Update fee
    - PATCH /api/fees/{id}/ - Partial update fee
    - DELETE /api/fees/{id}/ - Delete fee
    """
    queryset = Fee.objects.all()
    serializer_class = FeeSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['academic_year', 'fee_type']
    search_fields = ['fee_name', 'description']
    ordering_fields = ['academic_year', 'amount', 'created_at']
    ordering = ['-academic_year']


class PaymentEventViewSet(viewsets.ModelViewSet):
    """
    ViewSet for PaymentEvent model providing CRUD operations with filtering.
    
    Endpoints:
    - GET /api/payment-events/ - List all payment events
    - POST /api/payment-events/ - Create new payment event
    - GET /api/payment-events/{id}/ - Retrieve payment event details
    - PUT /api/payment-events/{id}/ - Update payment event
    - PATCH /api/payment-events/{id}/ - Partial update payment event
    - DELETE /api/payment-events/{id}/ - Delete payment event
    - GET /api/payment-events/{id}/records/ - List records for specific event
    - GET /api/payment-events/{id}/summary/ - Get status summary
    """
    queryset = PaymentEvent.objects.select_related('created_by').all()
    serializer_class = PaymentEventSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['application_mode', 'academic_year']
    search_fields = ['event_name', 'description']
    ordering_fields = ['created_at', 'due_date', 'amount']
    ordering = ['-created_at']
    
    def get_serializer_class(self):
        """
        Return appropriate serializer class based on action.
        """
        if self.action == 'create':
            return PaymentEventCreateSerializer
        elif self.action in ['update', 'partial_update']:
            return PaymentEventUpdateSerializer
        return PaymentEventSerializer
    
    def perform_create(self, serializer):
        """
        Set the created_by field to the current user when creating a payment event.
        """
        serializer.save(created_by=self.request.user)
    
    @action(detail=True, methods=['get'])
    def records(self, request, pk=None):
        """
        Custom action to retrieve all payment event records for a specific event.
        
        GET /api/payment-events/{id}/records/
        Query parameters:
        - status: Filter by record status (pending, completed, failed, cancelled)
        """
        payment_event = self.get_object()
        queryset = PaymentEventRecord.objects.filter(
            payment_event=payment_event
        ).select_related('student', 'payment_event')
        
        # Filter by status if provided
        status_filter = request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        serializer = PaymentEventRecordSerializer(queryset, many=True)
        return Response(serializer.data)
    
    @action(detail=True, methods=['get'])
    def summary(self, request, pk=None):
        """
        Custom action to get status summary statistics for a payment event.
        
        GET /api/payment-events/{id}/summary/
        
        Returns:
        {
            "total_affected_students": 45,
            "pending_count": 30,
            "partially_paid_count": 5,
            "completed_count": 10,
            "failed_count": 3,
            "cancelled_count": 2,
            "total_amount_due": 450000.00,
            "total_amount_collected": 285000.00,
            "total_outstanding": 165000.00,
            "collection_rate": 63.33
        }
        """
        payment_event = self.get_object()
        
        # Calculate status counts
        records = payment_event.records.all()
        
        # Calculate financial totals
        from django.db.models import Sum
        from decimal import Decimal
        
        total_amount_due = records.aggregate(Sum('amount'))['amount__sum'] or Decimal('0.00')
        total_amount_collected = records.aggregate(Sum('amount_paid'))['amount_paid__sum'] or Decimal('0.00')
        total_outstanding = total_amount_due - total_amount_collected
        
        # Calculate collection rate as percentage
        if total_amount_due > 0:
            collection_rate = (total_amount_collected / total_amount_due) * 100
            collection_rate = round(float(collection_rate), 2)
        else:
            collection_rate = 0.00
        
        summary = {
            'total_affected_students': records.count(),
            'pending_count': records.filter(status='pending').count(),
            'partially_paid_count': records.filter(status='partially_paid').count(),
            'completed_count': records.filter(status='completed').count(),
            'failed_count': records.filter(status='failed').count(),
            'cancelled_count': records.filter(status='cancelled').count(),
            'total_amount_due': float(total_amount_due),
            'total_amount_collected': float(total_amount_collected),
            'total_outstanding': float(total_outstanding),
            'collection_rate': collection_rate,
        }
        
        return Response(summary)
    
    @action(detail=True, methods=['get'], url_path='export')
    def export(self, request, pk=None):
        """
        Custom action to export payment event records in various formats.
        
        GET /api/payment-events/{id}/export/?export_format={format}&status={status}
        
        Query parameters:
        - export_format: pdf | csv | excel (required) - renamed from 'format' to avoid DRF conflict
        - format: pdf | csv | excel (alternative, for backwards compatibility)
        - status: Filter by record status (optional)
        
        Returns:
        File download with appropriate content-type and filename
        """
        from django.http import HttpResponse
        from .services import ExportService
        import logging
        from datetime import datetime
        
        logger = logging.getLogger(__name__)
        
        payment_event = self.get_object()
        
        # Get format parameter - check both 'export_format' and 'format' for compatibility
        export_format = request.query_params.get('export_format', '').lower()
        if not export_format:
            export_format = request.query_params.get('format', '').lower()
        
        # Validate format parameter
        valid_formats = ['pdf', 'csv', 'excel']
        if not export_format:
            return Response(
                {'detail': 'Format parameter is required. Use export_format=csv|pdf|excel'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if export_format not in valid_formats:
            return Response(
                {'detail': f'Invalid format "{export_format}". Must be one of: pdf, csv, excel'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Query PaymentEventRecord with filters applied
        queryset = PaymentEventRecord.objects.filter(
            payment_event=payment_event
        ).select_related('student', 'payment_event')
        
        # Apply optional status filter
        status_filter = request.query_params.get('status', None)
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Order by student ID for consistent output
        queryset = queryset.order_by('student__student_id')
        
        # Handle case where no records match filter
        if not queryset.exists():
            return Response(
                {'detail': 'No records found matching the specified filters.'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Convert queryset to list for processing
        records = list(queryset)
        
        # Generate filename
        event_name_safe = payment_event.event_name.replace(' ', '-').replace('/', '-')
        date_str = datetime.now().strftime('%Y%m%d')
        
        try:
            # Call appropriate ExportService method based on format
            if export_format == 'pdf':
                file_content = ExportService.generate_pdf(payment_event, records, request.user)
                content_type = 'application/pdf'
                file_extension = 'pdf'
            elif export_format == 'csv':
                file_content = ExportService.generate_csv(payment_event, records)
                content_type = 'text/csv'
                file_extension = 'csv'
            elif export_format == 'excel':
                file_content = ExportService.generate_excel(payment_event, records)
                content_type = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
                file_extension = 'xlsx'
            
            # Create filename
            filename = f'payment-event-{event_name_safe}-{date_str}.{file_extension}'
            
            # Log export activity
            logger.info(
                f'Export generated: format={export_format}, event={payment_event.id}, '
                f'user={request.user.username}, records={len(records)}, '
                f'timestamp={datetime.now().isoformat()}'
            )
            
            # Create response with appropriate headers
            response = HttpResponse(file_content, content_type=content_type)
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            
            return response
            
        except Exception as e:
            # Handle file generation errors gracefully
            logger.error(
                f'Export generation failed: format={export_format}, event={payment_event.id}, '
                f'user={request.user.username}, error={str(e)}, '
                f'timestamp={datetime.now().isoformat()}'
            )
            
            return Response(
                {'detail': f'Error generating export file: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    def destroy(self, request, *args, **kwargs):
        """
        Override destroy method to check for payments with transactions before deletion.
        Supports force deletion with cascade when force_delete=true query parameter is provided.
        Shows confirmation dialog with count of payments and transactions.
        Implements cascade deletion for payments and transactions when allowed.
        """
        from django.db import transaction as db_transaction
        
        instance = self.get_object()
        force_delete = request.query_params.get('force_delete', '').lower() == 'true'
        
        # Get all payments linked to this payment event
        payments = instance.payments.all()
        payment_count = payments.count()
        
        # Check if any payments have transactions
        payments_with_transactions = []
        total_transaction_count = 0
        
        for payment in payments:
            transaction_count = payment.transactions.count()
            if transaction_count > 0:
                payments_with_transactions.append({
                    'payment_id': payment.id,
                    'student_name': payment.student.full_name,
                    'transaction_count': transaction_count
                })
                total_transaction_count += transaction_count
        
        # If transactions exist and force_delete is not set, return error with details
        if payments_with_transactions and not force_delete:
            return Response(
                {
                    'detail': f'Cannot delete payment event with existing transactions. '
                             f'{len(payments_with_transactions)} payment(s) have {total_transaction_count} transaction(s).',
                    'payments_with_transactions': payments_with_transactions,
                    'total_payments': payment_count,
                    'total_transactions': total_transaction_count,
                    'can_force_delete': True,
                    'force_delete_warning': 'All associated payments and transactions will be permanently deleted.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # If force_delete is true, perform cascade deletion
        if force_delete and payments_with_transactions:
            try:
                with db_transaction.atomic():
                    # Delete all transactions first
                    for payment in payments:
                        payment.transactions.all().delete()
                    
                    # Delete all payments
                    payments.delete()
                    
                    # Delete all payment event records
                    instance.records.all().delete()
                    
                    # Finally delete the payment event
                    instance.delete()
                    
                    return Response(
                        {
                            'detail': f'Payment event deleted successfully. '
                                     f'Deleted {payment_count} payment(s) and {total_transaction_count} transaction(s).'
                        },
                        status=status.HTTP_200_OK
                    )
            except Exception as e:
                return Response(
                    {'detail': f'Error during cascade deletion: {str(e)}'},
                    status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )
        
        # Check if any associated records have completed status (only if not force deleting)
        if not force_delete:
            completed_count = instance.records.filter(status='completed').count()
            
            if completed_count > 0:
                return Response(
                    {
                        'detail': f'Cannot delete payment event with completed payments. {completed_count} student(s) have already paid.',
                        'can_force_delete': True,
                        'force_delete_warning': 'All associated payments and transactions will be permanently deleted.'
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # If no transactions exist and all records are pending/failed/cancelled, allow deletion
        # Cascade deletion will handle:
        # - PaymentEventRecords (via on_delete=CASCADE)
        # - Payments will be prevented by on_delete=PROTECT if they exist
        # - PaymentTransactions will cascade from Payments (via on_delete=CASCADE)
        
        # Provide information about what will be deleted
        record_count = instance.records.count()
        
        # Since payments have on_delete=PROTECT, we need to manually delete them if they have no transactions
        if payment_count > 0:
            # Delete payments without transactions (safe since we already checked)
            payments.delete()
        
        # Now delete the payment event (records will cascade)
        self.perform_destroy(instance)
        
        return Response(
            {
                'detail': 'Payment event deleted successfully.',
                'deleted_payments': payment_count,
                'deleted_records': record_count
            },
            status=status.HTTP_200_OK
        )
    
    def update(self, request, *args, **kwargs):
        """
        Override update method to detect completed payment records and add warning.
        """
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        
        # Check if trying to modify restricted fields
        if 'application_mode' in request.data and request.data['application_mode'] != instance.application_mode:
            return Response(
                {'detail': 'Cannot modify application mode after creation.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if 'target_year_levels' in request.data and request.data['target_year_levels'] != instance.target_year_levels:
            return Response(
                {'detail': 'Cannot modify target year levels after creation.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)
        
        if getattr(instance, '_prefetched_objects_cache', None):
            instance._prefetched_objects_cache = {}
        
        return Response(serializer.data)


class PaymentEventRecordViewSet(viewsets.ModelViewSet):
    """
    ViewSet for PaymentEventRecord model providing list and retrieve operations.
    
    Endpoints:
    - GET /api/payment-event-records/ - List all payment event records
    - GET /api/payment-event-records/{id}/ - Retrieve payment event record details
    - PATCH /api/payment-event-records/{id}/ - Update payment event record
    - POST /api/payment-event-records/{id}/mark-paid/ - Mark record as paid
    - POST /api/payment-event-records/{id}/update-payment/ - Update payment with transaction
    - POST /api/payment-event-records/bulk-update/ - Bulk update multiple payment records
    """
    queryset = PaymentEventRecord.objects.select_related('student', 'payment_event').all()
    serializer_class = PaymentEventRecordSerializer
    permission_classes = [IsAuthenticated]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ['payment_event', 'student', 'status']
    search_fields = ['student__full_name', 'student__student_id']
    ordering_fields = ['due_date', 'created_at']
    ordering = ['due_date']
    
    @action(detail=True, methods=['post'])
    def mark_paid(self, request, pk=None):
        """
        Custom action to mark a payment event record as paid.
        
        POST /api/payment-event-records/{id}/mark-paid/
        Request body (optional):
        {
            "payment_id": 123
        }
        
        Returns the updated record.
        """
        record = self.get_object()
        
        # Validate status transition (must be pending or failed)
        if record.status not in ['pending', 'failed']:
            return Response(
                {
                    'detail': f'Cannot mark record as paid. Current status is "{record.status}". Only pending or failed records can be marked as paid.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Get optional payment_id from request body
        payment_id = request.data.get('payment_id')
        
        # If payment_id is provided, validate it exists
        if payment_id:
            try:
                payment = Payment.objects.get(id=payment_id)
                record.payment = payment
            except Payment.DoesNotExist:
                return Response(
                    {'detail': f'Payment with id {payment_id} does not exist.'},
                    status=status.HTTP_400_BAD_REQUEST
                )
        
        # Update status to completed
        record.status = 'completed'
        record.save()
        
        # Return updated record
        serializer = self.get_serializer(record)
        return Response(serializer.data)
    
    @action(detail=True, methods=['post'])
    def update_payment(self, request, pk=None):
        """
        Custom action to update payment record with transaction details.
        
        POST /api/payment-event-records/{id}/update-payment/
        Request body:
        {
            "amount_paid": 5000.00,
            "payment_date": "2024-11-28",
            "payment_method": "cash",
            "reference_number": "REF-2024-001",
            "remarks": "First installment payment"
        }
        
        Returns the updated record with transaction details.
        """
        from decimal import Decimal
        from datetime import datetime, timedelta
        from django.db import transaction as db_transaction
        
        record = self.get_object()
        
        # Validate payment record exists and is not cancelled
        if record.status == 'cancelled':
            return Response(
                {'detail': 'Cannot update payment for cancelled record.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Extract and validate request data
        amount_paid = request.data.get('amount_paid')
        payment_date = request.data.get('payment_date')
        payment_method = request.data.get('payment_method')
        reference_number = request.data.get('reference_number', '').strip()
        remarks = request.data.get('remarks', '').strip()
        
        errors = {}
        
        # Validate amount_paid - allow zero for waivers or marking as paid
        if amount_paid is None:
            errors['amount_paid'] = 'Amount paid is required.'
        else:
            try:
                amount_paid = Decimal(str(amount_paid))
                if amount_paid < 0:
                    errors['amount_paid'] = 'Amount paid cannot be negative.'
                elif amount_paid > 0:
                    # Only validate max amount if amount is greater than zero
                    # Validate amount doesn't exceed total due (with 1% tolerance)
                    tolerance = record.amount * Decimal('0.01')
                    max_allowed = record.amount + tolerance
                    if amount_paid > max_allowed:
                        errors['amount_paid'] = f'Amount paid ({amount_paid}) exceeds total due ({record.amount}). Maximum allowed: {max_allowed:.2f}'
            except (ValueError, TypeError):
                errors['amount_paid'] = 'Invalid amount format.'
        
        # Validate payment_date
        if not payment_date:
            errors['payment_date'] = 'Payment date is required.'
        else:
            try:
                payment_date_obj = datetime.strptime(payment_date, '%Y-%m-%d').date()
                current_date = datetime.now().date()
                
                # Validate payment_date is not more than 30 days in future
                if payment_date_obj > current_date + timedelta(days=30):
                    errors['payment_date'] = 'Payment date cannot be more than 30 days in the future.'
                
                # Validate payment_date is not more than 10 years in past
                if payment_date_obj < current_date - timedelta(days=3650):
                    errors['payment_date'] = 'Payment date cannot be more than 10 years in the past.'
                
                payment_date = payment_date_obj
            except (ValueError, TypeError):
                errors['payment_date'] = 'Invalid date format. Use YYYY-MM-DD.'
        
        # Validate payment_method
        valid_payment_methods = ['cash', 'bank_transfer', 'credit_card', 'debit_card', 'online_payment', 'check']
        if not payment_method:
            errors['payment_method'] = 'Payment method is required.'
        elif payment_method not in valid_payment_methods:
            errors['payment_method'] = f'Invalid payment method. Must be one of: {", ".join(valid_payment_methods)}.'
        
        # Check for duplicate reference_number if provided
        if reference_number:
            if PaymentTransaction.objects.filter(reference_number=reference_number).exists():
                errors['reference_number'] = 'A transaction with this reference number already exists.'
        
        # Return validation errors if any
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        # Use atomic transaction for data consistency
        try:
            with db_transaction.atomic():
                # Create or get Payment record for student and payment event
                payment, created = Payment.objects.get_or_create(
                    payment_event=record.payment_event,
                    student=record.student,
                    defaults={
                        'total_amount_due': record.amount,
                        'amount_paid': Decimal('0'),
                        'remaining_balance': record.amount,
                        'status': 'pending'
                    }
                )
                
                # Create PaymentTransaction record
                payment_transaction = PaymentTransaction.objects.create(
                    payment=payment,
                    amount_paid=amount_paid,
                    payment_date=payment_date,
                    payment_method=payment_method,
                    reference_number=reference_number if reference_number else None,
                    remarks=remarks,
                    created_by=request.user
                )
                
                # Update Payment.amount_paid by summing all transactions
                total_paid = payment.transactions.aggregate(
                    total=models.Sum('amount_paid')
                )['total'] or Decimal('0')
                payment.amount_paid = total_paid
                
                # Calculate Payment.remaining_balance and update status
                payment.remaining_balance = payment.calculate_remaining_balance()
                payment.update_status()
                payment.save()
                
                # Sync PaymentEventRecord from Payment using update_from_payment()
                record.payment = payment
                record.update_from_payment()
                record.save()
                
                # Prepare response with updated record and transaction details
                record_serializer = self.get_serializer(record)
                transaction_serializer = PaymentTransactionSerializer(payment_transaction)
                
                response_data = record_serializer.data
                response_data['transaction'] = transaction_serializer.data
                
                return Response(response_data, status=status.HTTP_200_OK)
                
        except Exception as e:
            return Response(
                {'detail': f'Error updating payment: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
    
    @action(detail=False, methods=['post'])
    def bulk_update(self, request):
        """
        Custom action to bulk update multiple payment records with transaction details.
        
        POST /api/payment-event-records/bulk-update/
        Request body:
        {
            "record_ids": [123, 124, 125],
            "update_data": {
                "amount_paid": 5000.00,
                "payment_date": "2024-11-28",
                "payment_method": "cash",
                "remarks": "Bulk payment processing"
            }
        }
        
        Returns summary with updated_count, failed_count, results array, and errors array.
        """
        from decimal import Decimal
        from datetime import datetime, timedelta
        from django.db import transaction as db_transaction
        import logging
        
        logger = logging.getLogger(__name__)
        
        # Extract request data
        record_ids = request.data.get('record_ids', [])
        update_data = request.data.get('update_data', {})
        
        # Validate record_ids is provided and is a list
        if not record_ids or not isinstance(record_ids, list):
            return Response(
                {'detail': 'record_ids must be a non-empty array.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Validate all record_ids exist
        records = PaymentEventRecord.objects.filter(id__in=record_ids).select_related(
            'student', 'payment_event', 'payment'
        )
        
        if records.count() != len(record_ids):
            found_ids = set(records.values_list('id', flat=True))
            missing_ids = set(record_ids) - found_ids
            return Response(
                {
                    'detail': f'Some record IDs do not exist: {list(missing_ids)}',
                    'missing_ids': list(missing_ids)
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Note: Removed validation requiring all records to belong to same payment event
        # This allows bulk updates across different payment events
        
        # Extract and validate update_data fields
        amount_paid = update_data.get('amount_paid')
        payment_date = update_data.get('payment_date')
        payment_method = update_data.get('payment_method')
        reference_number_prefix = update_data.get('reference_number', '').strip()
        remarks = update_data.get('remarks', '').strip()
        
        # Validate common fields (these apply to all records)
        errors = {}
        
        # Validate amount_paid - allow zero for waivers or marking as paid
        if amount_paid is None:
            errors['amount_paid'] = 'Amount paid is required.'
        else:
            try:
                amount_paid = Decimal(str(amount_paid))
                if amount_paid < 0:
                    errors['amount_paid'] = 'Amount paid cannot be negative.'
            except (ValueError, TypeError):
                errors['amount_paid'] = 'Invalid amount format.'
        
        # Validate payment_date
        if not payment_date:
            errors['payment_date'] = 'Payment date is required.'
        else:
            try:
                payment_date_obj = datetime.strptime(payment_date, '%Y-%m-%d').date()
                current_date = datetime.now().date()
                
                # Validate payment_date is not more than 30 days in future
                if payment_date_obj > current_date + timedelta(days=30):
                    errors['payment_date'] = 'Payment date cannot be more than 30 days in the future.'
                
                # Validate payment_date is not more than 10 years in past
                if payment_date_obj < current_date - timedelta(days=3650):
                    errors['payment_date'] = 'Payment date cannot be more than 10 years in the past.'
                
                payment_date = payment_date_obj
            except (ValueError, TypeError):
                errors['payment_date'] = 'Invalid date format. Use YYYY-MM-DD.'
        
        # Validate payment_method
        valid_payment_methods = ['cash', 'bank_transfer', 'credit_card', 'debit_card', 'online_payment', 'check']
        if not payment_method:
            errors['payment_method'] = 'Payment method is required.'
        elif payment_method not in valid_payment_methods:
            errors['payment_method'] = f'Invalid payment method. Must be one of: {", ".join(valid_payment_methods)}.'
        
        # Return validation errors if any
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        
        # Process each record
        results = []
        error_list = []
        updated_count = 0
        failed_count = 0
        
        # Log bulk update operation
        logger.info(
            f'Bulk update initiated by user {request.user.username} for {len(record_ids)} records '
            f'at {datetime.now().isoformat()}'
        )
        
        for record in records:
            # Wrap each individual record update in database transaction
            try:
                with db_transaction.atomic():
                    # Validate record is not cancelled
                    if record.status == 'cancelled':
                        raise ValueError('Cannot update payment for cancelled record.')
                    
                    # Validate amount doesn't exceed total due (with 1% tolerance) - only if amount > 0
                    if amount_paid > 0:
                        tolerance = record.amount * Decimal('0.01')
                        max_allowed = record.amount + tolerance
                        if amount_paid > max_allowed:
                            raise ValueError(
                                f'Amount paid ({amount_paid}) exceeds total due ({record.amount}). '
                                f'Maximum allowed: {max_allowed:.2f}'
                            )
                    
                    # Generate unique reference number if prefix provided
                    reference_number = None
                    if reference_number_prefix:
                        reference_number = f'{reference_number_prefix}-{record.id}'
                        # Check for duplicate
                        if PaymentTransaction.objects.filter(reference_number=reference_number).exists():
                            raise ValueError(f'Reference number {reference_number} already exists.')
                    
                    # Create or get Payment record for student and payment event
                    payment, created = Payment.objects.get_or_create(
                        payment_event=record.payment_event,
                        student=record.student,
                        defaults={
                            'total_amount_due': record.amount,
                            'amount_paid': Decimal('0'),
                            'remaining_balance': record.amount,
                            'status': 'pending'
                        }
                    )
                    
                    # Create PaymentTransaction record
                    payment_transaction = PaymentTransaction.objects.create(
                        payment=payment,
                        amount_paid=amount_paid,
                        payment_date=payment_date,
                        payment_method=payment_method,
                        reference_number=reference_number,
                        remarks=remarks,
                        created_by=request.user
                    )
                    
                    # Update Payment.amount_paid by summing all transactions
                    total_paid = payment.transactions.aggregate(
                        total=models.Sum('amount_paid')
                    )['total'] or Decimal('0')
                    payment.amount_paid = total_paid
                    
                    # Calculate Payment.remaining_balance and update status
                    payment.remaining_balance = payment.calculate_remaining_balance()
                    payment.update_status()
                    payment.save()
                    
                    # Sync PaymentEventRecord from Payment using update_from_payment()
                    record.payment = payment
                    record.update_from_payment()
                    record.save()
                    
                    # Track success
                    results.append({
                        'record_id': record.id,
                        'student_id': record.student.student_id,
                        'student_name': record.student.full_name,
                        'status': 'success',
                        'transaction_id': payment_transaction.id
                    })
                    updated_count += 1
                    
            except Exception as e:
                # Continue processing on individual failures (don't rollback all)
                # Collect detailed error information for failed updates
                error_detail = {
                    'record_id': record.id,
                    'student_id': record.student.student_id,
                    'student_name': record.student.full_name,
                    'status': 'failed',
                    'error': str(e)
                }
                error_list.append(error_detail)
                results.append(error_detail)
                failed_count += 1
                
                # Log individual failure
                logger.error(
                    f'Failed to update record {record.id} for student {record.student.student_id}: {str(e)}'
                )
        
        # Log completion
        logger.info(
            f'Bulk update completed by user {request.user.username}: '
            f'{updated_count} successful, {failed_count} failed at {datetime.now().isoformat()}'
        )
        
        # Return summary with detailed results
        return Response({
            'success': failed_count == 0,
            'updated_count': updated_count,
            'failed_count': failed_count,
            'total_count': len(record_ids),
            'results': results,
            'errors': error_list
        }, status=status.HTTP_200_OK if failed_count == 0 else status.HTTP_207_MULTI_STATUS)


# Authentication Views

@api_view(['POST'])
@permission_classes([AllowAny])
def login_view(request):
    """
    Custom login view that returns user data with JWT tokens.
    
    POST /api/auth/login/
    Request body:
    {
        "username": "admin",
        "password": "password"
    }
    
    Response:
    {
        "access": "jwt_access_token",
        "refresh": "jwt_refresh_token",
        "user": {
            "id": 1,
            "username": "admin",
            "email": "admin@example.com",
            "first_name": "Admin",
            "last_name": "User"
        }
    }
    """
    username = request.data.get('username')
    password = request.data.get('password')
    
    if not username or not password:
        return Response(
            {'detail': 'Username and password are required.'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Authenticate user
    user = authenticate(username=username, password=password)
    
    if user is None:
        return Response(
            {'detail': 'Invalid credentials.'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    if not user.is_active:
        return Response(
            {'detail': 'User account is disabled.'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    # Generate JWT tokens
    refresh = RefreshToken.for_user(user)
    
    # Serialize user data
    user_serializer = UserSerializer(user)
    
    return Response({
        'access': str(refresh.access_token),
        'refresh': str(refresh),
        'user': user_serializer.data
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout_view(request):
    """
    Logout view with token blacklisting.
    
    POST /api/auth/logout/
    Request body:
    {
        "refresh": "jwt_refresh_token"
    }
    
    Response:
    {
        "detail": "Successfully logged out."
    }
    """
    try:
        refresh_token = request.data.get('refresh')
        
        if not refresh_token:
            return Response(
                {'detail': 'Refresh token is required.'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Blacklist the refresh token
        token = RefreshToken(refresh_token)
        token.blacklist()
        
        return Response(
            {'detail': 'Successfully logged out.'},
            status=status.HTTP_200_OK
        )
    except Exception as e:
        return Response(
            {'detail': 'Invalid token or token already blacklisted.'},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def current_user_view(request):
    """
    Get current authenticated user information.
    
    GET /api/auth/user/
    
    Response:
    {
        "id": 1,
        "username": "admin",
        "email": "admin@example.com",
        "first_name": "Admin",
        "last_name": "User"
    }
    """
    serializer = UserSerializer(request.user)
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def dashboard_export_summary(request):
    """
    Export all payment event records as a CSV summary report.
    
    GET /api/dashboard/export-summary/
    
    Returns a CSV file with one row per student and columns for each payment event.
    Each event has 3 columns: Amount Due, Amount Paid, Status.
    Includes summary totals row at the end.
    """
    import csv
    from django.http import HttpResponse
    from datetime import date
    from decimal import Decimal
    from collections import defaultdict
    
    # Get all payment events ordered by name
    payment_events = list(PaymentEvent.objects.order_by('event_name'))
    
    # Query all payment event records with related data
    records = PaymentEventRecord.objects.select_related(
        'student', 'payment_event'
    ).order_by('student__full_name')
    
    # Build student data dictionary: {student_id: {student_info, events: {event_id: record}}}
    students_data = {}
    for record in records:
        student_id = record.student.id
        if student_id not in students_data:
            students_data[student_id] = {
                'student_id': record.student.student_id,
                'full_name': record.student.full_name,
                'year_level': record.student.year_level,
                'program': record.student.program,
                'events': {}
            }
        students_data[student_id]['events'][record.payment_event.id] = {
            'amount_due': record.amount or Decimal('0.00'),
            'amount_paid': record.amount_paid or Decimal('0.00'),
            'status': record.status
        }
    
    # Create CSV response
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="payment-summary-report-{date.today()}.csv"'
    
    writer = csv.writer(response)
    
    # Build header row: Student info + 3 columns per event + Total columns
    headers = ['Student ID', 'Student Name', 'Year Level', 'Program']
    for event in payment_events:
        headers.extend([
            f'{event.event_name} - Due',
            f'{event.event_name} - Paid',
            f'{event.event_name} - Status'
        ])
    headers.extend(['Total Due', 'Total Paid', 'Total Balance'])
    writer.writerow(headers)
    
    # Track grand totals
    grand_total_due = Decimal('0.00')
    grand_total_paid = Decimal('0.00')
    
    # Write data rows (one per student)
    for student_id, student_info in sorted(students_data.items(), key=lambda x: x[1]['full_name']):
        row = [
            student_info['student_id'],
            student_info['full_name'],
            student_info['year_level'],
            student_info['program']
        ]
        
        student_total_due = Decimal('0.00')
        student_total_paid = Decimal('0.00')
        
        for event in payment_events:
            event_data = student_info['events'].get(event.id)
            if event_data:
                row.extend([
                    f"{event_data['amount_due']:.2f}",
                    f"{event_data['amount_paid']:.2f}",
                    event_data['status']
                ])
                student_total_due += event_data['amount_due']
                student_total_paid += event_data['amount_paid']
            else:
                row.extend(['', '', ''])
        
        student_balance = student_total_due - student_total_paid
        row.extend([
            f'{student_total_due:.2f}',
            f'{student_total_paid:.2f}',
            f'{student_balance:.2f}'
        ])
        
        grand_total_due += student_total_due
        grand_total_paid += student_total_paid
        
        writer.writerow(row)
    
    # Write summary totals row
    total_row = ['', 'TOTAL', '', '']
    for event in payment_events:
        total_row.extend(['', '', ''])
    grand_balance = grand_total_due - grand_total_paid
    total_row.extend([
        f'{grand_total_due:.2f}',
        f'{grand_total_paid:.2f}',
        f'{grand_balance:.2f}'
    ])
    writer.writerow(total_row)
    
    return response
