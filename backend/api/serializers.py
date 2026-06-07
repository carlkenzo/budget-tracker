"""
Serializers for the Budget Tracker API.
Handles data validation and transformation between Python objects and JSON.
"""
from rest_framework import serializers
from django.contrib.auth.models import User
from django.db import transaction
from .models import Student, Payment, Fee, PaymentEvent, PaymentEventRecord, PaymentTransaction
import re
from datetime import datetime


class StudentSerializer(serializers.ModelSerializer):
    """
    Serializer for Student model with email and phone number validation.
    """
    
    class Meta:
        model = Student
        fields = [
            'id', 'student_id', 'full_name', 'email', 'phone_number',
            'enrollment_year', 'year_level', 'program', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_email(self, value):
        """
        Validate email format and uniqueness.
        """
        if not value:
            raise serializers.ValidationError("Email is required.")
        
        # Email format validation (additional to Django's EmailField)
        email_pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        if not re.match(email_pattern, value):
            raise serializers.ValidationError("Enter a valid email address.")
        
        # Check uniqueness (excluding current instance during updates)
        instance_id = self.instance.id if self.instance else None
        if Student.objects.filter(email=value).exclude(id=instance_id).exists():
            raise serializers.ValidationError("A student with this email already exists.")
        
        return value.lower()
    
    def validate_phone_number(self, value):
        """
        Validate phone number format.
        """
        if not value:
            raise serializers.ValidationError("Phone number is required.")
        
        # Remove common separators for validation
        cleaned_number = re.sub(r'[\s\-\(\)]', '', value)
        
        # Check if it contains only digits and optional + at start
        if not re.match(r'^\+?\d{10,15}$', cleaned_number):
            raise serializers.ValidationError(
                "Phone number must contain 10-15 digits and may start with +."
            )
        
        return value
    
    def validate_enrollment_year(self, value):
        """
        Validate enrollment year is within reasonable range.
        """
        current_year = datetime.now().year
        if value < 2000 or value > current_year + 1:
            raise serializers.ValidationError(
                f"Enrollment year must be between 2000 and {current_year + 1}."
            )
        
        return value
    
    def validate_student_id(self, value):
        """
        Validate student ID uniqueness.
        """
        if not value:
            raise serializers.ValidationError("Student ID is required.")
        
        # Check uniqueness (excluding current instance during updates)
        instance_id = self.instance.id if self.instance else None
        if Student.objects.filter(student_id=value).exclude(id=instance_id).exists():
            raise serializers.ValidationError("A student with this ID already exists.")
        
        return value


class PaymentSerializer(serializers.ModelSerializer):
    """
    Enhanced serializer for Payment model with transaction support.
    """
    student_name = serializers.CharField(source='student.full_name', read_only=True)
    student_id = serializers.CharField(source='student.student_id', read_only=True)
    student_year_level = serializers.CharField(source='student.year_level', read_only=True)
    payment_event_name = serializers.CharField(source='payment_event.event_name', read_only=True)
    payment_event_id = serializers.IntegerField(source='payment_event.id', read_only=True)
    transaction_count = serializers.SerializerMethodField()
    progress_percentage = serializers.SerializerMethodField()
    
    class Meta:
        model = Payment
        fields = [
            'id', 'payment_event', 'payment_event_id', 'payment_event_name',
            'student', 'student_name', 'student_id', 'student_year_level',
            'total_amount_due', 'amount_paid', 'remaining_balance',
            'status', 'transaction_count', 'progress_percentage',
            'notes', 'created_at', 'updated_at'
        ]
        read_only_fields = [
            'id', 'amount_paid', 'remaining_balance', 'status',
            'created_at', 'updated_at'
        ]
    
    def get_transaction_count(self, obj):
        """Return the number of transactions for this payment."""
        return obj.transactions.count()
    
    def get_progress_percentage(self, obj):
        """Calculate payment progress as percentage."""
        if obj.total_amount_due == 0:
            return 0
        percentage = (obj.amount_paid / obj.total_amount_due) * 100
        return round(percentage, 2)
    
    def validate_payment_event(self, value):
        """Validate payment event exists."""
        if not value:
            raise serializers.ValidationError("Payment event is required.")
        return value
    
    def validate_total_amount_due(self, value):
        """Validate total amount due is positive."""
        if value <= 0:
            raise serializers.ValidationError("Total amount due must be positive.")
        if value > 9999999.99:
            raise serializers.ValidationError("Amount exceeds maximum allowed value.")
        return value
    
    def validate_student(self, value):
        """
        Validate student exists.
        """
        if not value:
            raise serializers.ValidationError("Student is required.")
        
        return value
    
    def create(self, validated_data):
        """Create payment with initial values."""
        # Set initial amount_paid to 0 and calculate remaining_balance
        validated_data['amount_paid'] = 0
        validated_data['remaining_balance'] = validated_data['total_amount_due']
        validated_data['status'] = 'pending'
        return super().create(validated_data)


class FeeSerializer(serializers.ModelSerializer):
    """
    Serializer for Fee model with academic year validation.
    """
    
    class Meta:
        model = Fee
        fields = [
            'id', 'fee_name', 'amount', 'academic_year', 'fee_type',
            'description', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at']
    
    def validate_amount(self, value):
        """
        Validate fee amount is positive.
        """
        if value is None:
            raise serializers.ValidationError("Amount is required.")
        
        if value <= 0:
            raise serializers.ValidationError("Amount must be a positive value.")
        
        if value > 9999999.99:
            raise serializers.ValidationError("Amount exceeds maximum allowed value.")
        
        return value
    
    def validate_academic_year(self, value):
        """
        Validate academic year format (YYYY-YYYY).
        """
        if not value:
            raise serializers.ValidationError("Academic year is required.")
        
        # Expected format: YYYY-YYYY (e.g., 2024-2025)
        pattern = r'^\d{4}-\d{4}$'
        if not re.match(pattern, value):
            raise serializers.ValidationError(
                "Academic year must be in format YYYY-YYYY (e.g., 2024-2025)."
            )
        
        # Validate the years are consecutive
        years = value.split('-')
        start_year = int(years[0])
        end_year = int(years[1])
        
        if end_year != start_year + 1:
            raise serializers.ValidationError(
                "Academic year must represent consecutive years (e.g., 2024-2025)."
            )
        
        # Validate years are within reasonable range
        current_year = datetime.now().year
        if start_year < 2000 or start_year > current_year + 5:
            raise serializers.ValidationError(
                f"Academic year must be between 2000 and {current_year + 5}."
            )
        
        return value
    
    def validate_fee_name(self, value):
        """
        Validate fee name is not empty.
        """
        if not value or not value.strip():
            raise serializers.ValidationError("Fee name is required.")
        
        return value.strip()


class UserSerializer(serializers.ModelSerializer):
    """
    Serializer for User model (for authentication responses).
    """
    
    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name']
        read_only_fields = ['id']



class PaymentEventSerializer(serializers.ModelSerializer):
    """
    Serializer for PaymentEvent model with validation for basic CRUD operations.
    """
    affected_students_count = serializers.SerializerMethodField()
    created_by = UserSerializer(read_only=True)
    
    class Meta:
        model = PaymentEvent
        fields = [
            'id', 'event_name', 'amount', 'description', 'academic_year',
            'application_mode', 'target_year_levels', 'due_date', 'created_by',
            'affected_students_count', 'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']
    
    def get_affected_students_count(self, obj):
        """
        Calculate the number of students affected by this payment event.
        """
        return obj.records.count()
    
    def validate_event_name(self, value):
        """
        Validate event name is not empty and has minimum 3 characters.
        """
        if not value or not value.strip():
            raise serializers.ValidationError("Event name is required.")
        
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Event name must be at least 3 characters.")
        
        return value.strip()
    
    def validate_amount(self, value):
        """
        Validate payment event amount is positive and within limits.
        """
        if value is None:
            raise serializers.ValidationError("Amount is required.")
        
        if value <= 0:
            raise serializers.ValidationError("Amount must be a positive value.")
        
        if value > 9999999.99:
            raise serializers.ValidationError("Amount must not exceed 9999999.99.")
        
        return value
    
    def validate_academic_year(self, value):
        """
        Validate academic year format (YYYY-YYYY) with consecutive years.
        """
        if not value:
            raise serializers.ValidationError("Academic year is required.")
        
        # Expected format: YYYY-YYYY (e.g., 2024-2025)
        pattern = r'^\d{4}-\d{4}$'
        if not re.match(pattern, value):
            raise serializers.ValidationError(
                "Academic year must be in format YYYY-YYYY (e.g., 2024-2025)."
            )
        
        # Validate the years are consecutive
        years = value.split('-')
        start_year = int(years[0])
        end_year = int(years[1])
        
        if end_year != start_year + 1:
            raise serializers.ValidationError(
                "Academic year must represent consecutive years (e.g., 2024-2025)."
            )
        
        # Validate years are within reasonable range
        current_year = datetime.now().year
        if start_year < 2000 or start_year > current_year + 5:
            raise serializers.ValidationError(
                f"Academic year must be between 2000 and {current_year + 5}."
            )
        
        return value
    
    def validate(self, data):
        """
        Validate duplicate event_name per academic_year.
        """
        event_name = data.get('event_name')
        academic_year = data.get('academic_year')
        
        # Only check for duplicates if both fields are provided
        if event_name and academic_year:
            # Check uniqueness (excluding current instance during updates)
            instance_id = self.instance.id if self.instance else None
            query = PaymentEvent.objects.filter(
                event_name=event_name,
                academic_year=academic_year
            )
            
            if instance_id:
                query = query.exclude(id=instance_id)
            
            if query.exists():
                raise serializers.ValidationError(
                    f"A payment event with the name '{event_name}' already exists for academic year {academic_year}."
                )
        
        return data


class PaymentEventCreateSerializer(PaymentEventSerializer):
    """
    Serializer for creating PaymentEvent with bulk PaymentEventRecord creation.
    """
    target_students = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
        allow_empty=False
    )
    target_year_levels = serializers.ListField(
        child=serializers.CharField(),
        write_only=True,
        required=False,
        allow_empty=False
    )
    
    class Meta(PaymentEventSerializer.Meta):
        fields = PaymentEventSerializer.Meta.fields + ['target_students', 'target_year_levels']
    
    def validate(self, data):
        """
        Validate that exactly one targeting method is provided and at least one target is selected.
        """
        # First run parent validation
        data = super().validate(data)
        
        target_students = data.get('target_students')
        target_year_levels = data.get('target_year_levels')
        application_mode = data.get('application_mode')
        
        # Ensure exactly one targeting method is provided
        if target_students and target_year_levels:
            raise serializers.ValidationError(
                "Please provide either target_students or target_year_levels, not both."
            )
        
        if not target_students and not target_year_levels:
            raise serializers.ValidationError(
                "At least one student or year level must be selected."
            )
        
        # Validate application_mode matches the provided targeting method
        if target_students and application_mode != 'students':
            raise serializers.ValidationError(
                "Application mode must be 'students' when target_students is provided."
            )
        
        if target_year_levels and application_mode != 'year_levels':
            raise serializers.ValidationError(
                "Application mode must be 'year_levels' when target_year_levels is provided."
            )
        
        # Validate target_year_levels values if provided
        if target_year_levels:
            valid_year_levels = ['1st Year', '2nd Year', '3rd Year', '4th Year']
            for year_level in target_year_levels:
                if year_level not in valid_year_levels:
                    raise serializers.ValidationError(
                        f"Invalid year level: {year_level}. Must be one of {valid_year_levels}."
                    )
        
        # Validate target_students exist if provided
        if target_students:
            existing_students = Student.objects.filter(id__in=target_students)
            if existing_students.count() != len(target_students):
                raise serializers.ValidationError(
                    "One or more selected students do not exist."
                )
        
        return data
    
    def create(self, validated_data):
        """
        Create PaymentEvent and bulk create PaymentEventRecord instances.
        """
        # Extract targeting data
        target_students = validated_data.pop('target_students', None)
        target_year_levels = validated_data.pop('target_year_levels', None)
        
        # Store target_year_levels in the model if application_mode is year_levels
        if validated_data.get('application_mode') == 'year_levels':
            validated_data['target_year_levels'] = target_year_levels
        
        # Use atomic transaction for bulk creation
        with transaction.atomic():
            # Create the PaymentEvent
            payment_event = PaymentEvent.objects.create(**validated_data)
            
            # Determine target students based on application_mode
            if target_students:
                students = Student.objects.filter(id__in=target_students)
            else:  # target_year_levels
                students = Student.objects.filter(year_level__in=target_year_levels)
            
            # Bulk create PaymentEventRecord instances
            records = [
                PaymentEventRecord(
                    payment_event=payment_event,
                    student=student,
                    amount=payment_event.amount,
                    due_date=payment_event.due_date,
                    status='pending'
                )
                for student in students
            ]
            
            PaymentEventRecord.objects.bulk_create(records)
        
        return payment_event


class PaymentEventUpdateSerializer(PaymentEventSerializer):
    """
    Serializer for updating PaymentEvent with restrictions on certain fields.
    """
    warning_message = serializers.CharField(read_only=True, required=False)
    
    class Meta(PaymentEventSerializer.Meta):
        fields = PaymentEventSerializer.Meta.fields + ['warning_message']
        read_only_fields = PaymentEventSerializer.Meta.read_only_fields + [
            'application_mode', 'target_year_levels'
        ]
    
    def validate(self, data):
        """
        Validate that restricted fields are not being modified.
        """
        # First run parent validation
        data = super().validate(data)
        
        # Check if restricted fields are being modified
        if self.instance:
            if 'application_mode' in data and data['application_mode'] != self.instance.application_mode:
                raise serializers.ValidationError(
                    "Cannot modify application mode after creation."
                )
            
            if 'target_year_levels' in data and data['target_year_levels'] != self.instance.target_year_levels:
                raise serializers.ValidationError(
                    "Cannot modify target year levels after creation."
                )
        
        return data
    
    def update(self, instance, validated_data):
        """
        Update PaymentEvent and propagate due_date changes to associated records.
        """
        # Check if due_date is being updated
        new_due_date = validated_data.get('due_date')
        due_date_changed = new_due_date and new_due_date != instance.due_date
        
        # Check if any records have completed status
        completed_count = instance.records.filter(status='completed').count()
        
        # Update the instance
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Propagate due_date change to all non-completed records
        if due_date_changed:
            instance.records.exclude(status='completed').update(due_date=new_due_date)
        
        # Add warning message if completed records exist
        if completed_count > 0:
            instance.warning_message = (
                f"Warning: This payment event has {completed_count} completed payment(s). "
                "Changes to the event will not affect already completed payments."
            )
        
        return instance



class PaymentEventRecordSerializer(serializers.ModelSerializer):
    """
    Serializer for PaymentEventRecord with nested student and payment event data.
    """
    # Nested student data (read-only)
    student_data = serializers.SerializerMethodField()
    
    # Nested payment event data (read-only)
    payment_event_data = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentEventRecord
        fields = [
            'id', 'payment_event', 'student', 'student_data', 'payment_event_data',
            'amount', 'amount_paid', 'remaining_balance', 'due_date', 'status', 'payment', 'notes',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'student_data', 'payment_event_data']
    
    def get_student_data(self, obj):
        """
        Return nested student data including student_id, full_name, and year_level.
        """
        return {
            'student_id': obj.student.student_id,
            'full_name': obj.student.full_name,
            'year_level': obj.student.year_level
        }
    
    def get_payment_event_data(self, obj):
        """
        Return nested payment event data including event_name and amount.
        """
        return {
            'event_name': obj.payment_event.event_name,
            'amount': str(obj.payment_event.amount)
        }
    
    def validate_amount(self, value):
        """
        Validate that amount matches parent event amount.
        """
        if value is None:
            raise serializers.ValidationError("Amount is required.")
        
        if value <= 0:
            raise serializers.ValidationError("Amount must be a positive value.")
        
        if value > 9999999.99:
            raise serializers.ValidationError("Amount must not exceed 9999999.99.")
        
        # Check if amount matches parent event amount (only during updates)
        if self.instance and self.instance.payment_event:
            if value != self.instance.payment_event.amount:
                raise serializers.ValidationError(
                    f"Amount must match the parent payment event amount of {self.instance.payment_event.amount}."
                )
        
        return value
    
    def validate_status(self, value):
        """
        Validate status field transitions.
        """
        if not value:
            raise serializers.ValidationError("Status is required.")
        
        # Valid status choices
        valid_statuses = ['pending', 'completed', 'failed', 'cancelled']
        if value not in valid_statuses:
            raise serializers.ValidationError(
                f"Invalid status. Must be one of: {', '.join(valid_statuses)}."
            )
        
        # Validate status transitions if updating an existing record
        if self.instance:
            old_status = self.instance.status
            
            # Define valid transitions
            valid_transitions = {
                'pending': ['completed', 'failed', 'cancelled'],
                'failed': ['pending', 'cancelled'],
                'completed': [],  # Cannot transition from completed
                'cancelled': []   # Cannot transition from cancelled
            }
            
            # Check if transition is valid
            if old_status != value:
                allowed_statuses = valid_transitions.get(old_status, [])
                if value not in allowed_statuses:
                    raise serializers.ValidationError(
                        f"Cannot transition from '{old_status}' to '{value}'. "
                        f"Allowed transitions: {', '.join(allowed_statuses) if allowed_statuses else 'none'}."
                    )
        
        return value
    
    def validate(self, data):
        """
        Additional validation for the entire record.
        """
        # If creating a new record, ensure amount matches payment event amount
        if not self.instance:
            payment_event = data.get('payment_event')
            amount = data.get('amount')
            
            if payment_event and amount:
                if amount != payment_event.amount:
                    raise serializers.ValidationError({
                        'amount': f"Amount must match the payment event amount of {payment_event.amount}."
                    })
        
        return data



class PaymentEventRecordUpdateSerializer(serializers.ModelSerializer):
    """
    Serializer for updating PaymentEventRecord with restricted fields.
    Only allows updating status, payment, and notes.
    """
    class Meta:
        model = PaymentEventRecord
        fields = ['id', 'status', 'payment', 'notes', 'updated_at']
        read_only_fields = ['id', 'updated_at']
    
    def validate_status(self, value):
        """
        Validate status field transitions for updates.
        """
        if not value:
            raise serializers.ValidationError("Status is required.")
        
        # Valid status choices
        valid_statuses = ['pending', 'completed', 'failed', 'cancelled']
        if value not in valid_statuses:
            raise serializers.ValidationError(
                f"Invalid status. Must be one of: {', '.join(valid_statuses)}."
            )
        
        # Validate status transitions
        if self.instance:
            old_status = self.instance.status
            
            # Define valid transitions (pending→completed/failed, failed→pending)
            valid_transitions = {
                'pending': ['completed', 'failed', 'cancelled'],
                'failed': ['pending', 'cancelled'],
                'completed': [],  # Cannot transition from completed
                'cancelled': []   # Cannot transition from cancelled
            }
            
            # Check if transition is valid
            if old_status != value:
                allowed_statuses = valid_transitions.get(old_status, [])
                if value not in allowed_statuses:
                    raise serializers.ValidationError(
                        f"Cannot transition from '{old_status}' to '{value}'. "
                        f"Allowed transitions: {', '.join(allowed_statuses) if allowed_statuses else 'none'}."
                    )
        
        return value
    
    def validate(self, data):
        """
        Validate that payment link is required when status is set to completed.
        """
        status = data.get('status')
        payment = data.get('payment')
        
        # If status is being set to completed, require payment link
        if status == 'completed':
            # Check if payment is provided in the update data
            if payment is None:
                # If not provided in update, check if instance already has a payment
                if not self.instance or not self.instance.payment:
                    raise serializers.ValidationError({
                        'payment': "Payment link is required when status is set to completed."
                    })
        
        return data
    
    def update(self, instance, validated_data):
        """
        Update only the allowed fields: status, payment, and notes.
        """
        # Only update allowed fields
        instance.status = validated_data.get('status', instance.status)
        instance.payment = validated_data.get('payment', instance.payment)
        instance.notes = validated_data.get('notes', instance.notes)
        instance.save()
        
        return instance


class PaymentTransactionSerializer(serializers.ModelSerializer):
    """Serializer for PaymentTransaction model."""
    payment_details = serializers.SerializerMethodField()
    created_by_username = serializers.CharField(source='created_by.username', read_only=True)
    
    class Meta:
        model = PaymentTransaction
        fields = [
            'id', 'payment', 'payment_details', 'amount_paid',
            'payment_date', 'payment_method', 'reference_number',
            'remarks', 'created_by', 'created_by_username',
            'created_at', 'updated_at'
        ]
        read_only_fields = ['id', 'created_at', 'updated_at', 'created_by']
    
    def get_payment_details(self, obj):
        """Return basic payment information."""
        return {
            'student_name': obj.payment.student.full_name,
            'student_id': obj.payment.student.student_id,
            'payment_event_name': obj.payment.payment_event.event_name,
            'total_amount_due': str(obj.payment.total_amount_due),
            'remaining_balance': str(obj.payment.remaining_balance)
        }
    
    def validate_amount_paid(self, value):
        """Validate transaction amount is positive and reasonable."""
        if value <= 0:
            raise serializers.ValidationError("Amount paid must be positive.")
        if value > 9999999.99:
            raise serializers.ValidationError("Amount exceeds maximum allowed value.")
        return value
    
    def validate_payment_date(self, value):
        """Validate payment date is not too far in future or past."""
        from datetime import datetime, timedelta
        current_date = datetime.now().date()
        
        if value > current_date + timedelta(days=30):
            raise serializers.ValidationError(
                "Payment date cannot be more than 30 days in the future."
            )
        
        if value < current_date - timedelta(days=3650):  # 10 years
            raise serializers.ValidationError(
                "Payment date cannot be more than 10 years in the past."
            )
        
        return value
    
    def validate(self, data):
        """Validate transaction doesn't exceed remaining balance excessively."""
        from decimal import Decimal
        
        payment = data.get('payment')
        amount_paid = data.get('amount_paid')
        
        if payment and amount_paid:
            # Allow small overpayment (e.g., 1% tolerance for rounding)
            tolerance = payment.total_amount_due * Decimal('0.01')
            max_allowed = payment.remaining_balance + tolerance
            
            if amount_paid > max_allowed:
                raise serializers.ValidationError({
                    'amount_paid': f"Amount paid ({amount_paid}) exceeds remaining balance "
                                  f"({payment.remaining_balance}). Maximum allowed: {max_allowed:.2f}"
                })
        
        return data
