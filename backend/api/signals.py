"""
Signal handlers for automatic payment updates.

This module contains signal handlers that automatically update Payment records
when PaymentTransaction records are created, updated, or deleted.
"""
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from django.db.models import Sum
from .models import PaymentTransaction, Payment


@receiver(post_save, sender=PaymentTransaction)
def update_payment_on_transaction_create(sender, instance, created, **kwargs):
    """
    Automatically update parent payment record when a transaction is created or updated.
    
    This signal handler:
    1. Calculates the total amount paid from all transactions
    2. Updates the payment record's amount_paid field
    3. Triggers Payment.save() which automatically updates status and remaining_balance
    
    Args:
        sender: The model class (PaymentTransaction)
        instance: The actual PaymentTransaction instance being saved
        created: Boolean indicating if this is a new record
        **kwargs: Additional keyword arguments
    """
    payment = instance.payment
    
    # Calculate total amount paid from all transactions
    total_paid = payment.transactions.aggregate(
        total=Sum('amount_paid')
    )['total'] or 0
    
    # Update payment record
    # This will trigger Payment.save() which updates status and remaining_balance
    payment.amount_paid = total_paid
    payment.save()


@receiver(post_delete, sender=PaymentTransaction)
def update_payment_on_transaction_delete(sender, instance, **kwargs):
    """
    Automatically update parent payment record when a transaction is deleted.
    
    This signal handler:
    1. Recalculates the total amount paid from remaining transactions
    2. Updates the payment record's amount_paid field
    3. Triggers Payment.save() which automatically updates status and remaining_balance
    
    Args:
        sender: The model class (PaymentTransaction)
        instance: The actual PaymentTransaction instance being deleted
        **kwargs: Additional keyword arguments
    """
    payment = instance.payment
    
    # Recalculate total amount paid from remaining transactions
    total_paid = payment.transactions.aggregate(
        total=Sum('amount_paid')
    )['total'] or 0
    
    # Update payment record
    # This will trigger Payment.save() which updates status and remaining_balance
    payment.amount_paid = total_paid
    payment.save()
