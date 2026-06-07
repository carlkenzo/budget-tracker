# Generated migration to make payment_event required
from django.db import migrations, models
import django.db.models.deletion


def check_payment_events(apps, schema_editor):
    """Ensure all payments have a payment_event before making it required."""
    Payment = apps.get_model('api', 'Payment')
    payments_without_event = Payment.objects.filter(payment_event__isnull=True).count()
    if payments_without_event > 0:
        raise Exception(
            f"Cannot make payment_event required: {payments_without_event} payments "
            "exist without a payment_event. Please assign payment events to all payments first."
        )


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0004_payment_transactions_feature'),
    ]

    operations = [
        # First, verify all payments have a payment_event
        migrations.RunPython(check_payment_events, reverse_code=migrations.RunPython.noop),
        
        # Then make the field non-nullable
        migrations.AlterField(
            model_name='payment',
            name='payment_event',
            field=models.ForeignKey(
                on_delete=django.db.models.deletion.PROTECT,
                related_name='payments',
                to='api.paymentevent'
            ),
        ),
    ]
