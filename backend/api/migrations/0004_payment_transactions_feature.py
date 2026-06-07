# Generated migration for Payment Transactions feature
import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0003_paymentevent_paymenteventrecord_and_more'),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        # Step 1: Remove old Payment indexes FIRST (before removing fields)
        migrations.RemoveIndex(
            model_name='payment',
            name='payments_student_6ae6ae_idx',
        ),
        migrations.RemoveIndex(
            model_name='payment',
            name='payments_referen_a186d6_idx',
        ),
        
        # Step 2: Remove old fields from Payment model
        migrations.RemoveField(
            model_name='payment',
            name='amount',
        ),
        migrations.RemoveField(
            model_name='payment',
            name='payment_date',
        ),
        migrations.RemoveField(
            model_name='payment',
            name='payment_method',
        ),
        migrations.RemoveField(
            model_name='payment',
            name='reference_number',
        ),
        
        # Step 3: Add new fields to Payment model
        # Note: payment_event is nullable initially to allow migration of existing data
        # In a production scenario, you would need a data migration to populate this field
        # before making it non-nullable
        migrations.AddField(
            model_name='payment',
            name='payment_event',
            field=models.ForeignKey(
                null=True,
                blank=True,
                on_delete=django.db.models.deletion.PROTECT,
                related_name='payments',
                to='api.paymentevent'
            ),
        ),
        migrations.AddField(
            model_name='payment',
            name='total_amount_due',
            field=models.DecimalField(decimal_places=2, max_digits=10, default=0),
            preserve_default=False,
        ),
        migrations.AddField(
            model_name='payment',
            name='amount_paid',
            field=models.DecimalField(decimal_places=2, default=0, max_digits=10),
        ),
        migrations.AddField(
            model_name='payment',
            name='remaining_balance',
            field=models.DecimalField(decimal_places=2, max_digits=10, default=0),
            preserve_default=False,
        ),
        
        # Step 4: Modify status field choices
        migrations.AlterField(
            model_name='payment',
            name='status',
            field=models.CharField(
                choices=[
                    ('pending', 'Pending'),
                    ('partially_paid', 'Partially Paid'),
                    ('paid', 'Paid'),
                ],
                db_index=True,
                default='pending',
                max_length=20
            ),
        ),
        
        # Step 5: Create PaymentTransaction model
        migrations.CreateModel(
            name='PaymentTransaction',
            fields=[
                ('id', models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name='ID')),
                ('amount_paid', models.DecimalField(decimal_places=2, max_digits=10)),
                ('payment_date', models.DateField()),
                ('payment_method', models.CharField(
                    choices=[
                        ('cash', 'Cash'),
                        ('bank_transfer', 'Bank Transfer'),
                        ('credit_card', 'Credit Card'),
                        ('debit_card', 'Debit Card'),
                        ('online_payment', 'Online Payment'),
                        ('check', 'Check'),
                    ],
                    max_length=50
                )),
                ('reference_number', models.CharField(blank=True, max_length=100, null=True, unique=True)),
                ('remarks', models.TextField(blank=True, max_length=500)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('created_by', models.ForeignKey(
                    null=True,
                    on_delete=django.db.models.deletion.SET_NULL,
                    related_name='payment_transactions',
                    to=settings.AUTH_USER_MODEL
                )),
                ('payment', models.ForeignKey(
                    on_delete=django.db.models.deletion.CASCADE,
                    related_name='transactions',
                    to='api.payment'
                )),
            ],
            options={
                'db_table': 'payment_transactions',
                'ordering': ['-payment_date', '-created_at'],
            },
        ),
        
        # Step 6: Add new Payment indexes
        migrations.AddIndex(
            model_name='payment',
            index=models.Index(fields=['payment_event', 'student'], name='payments_payment_student_idx'),
        ),
        migrations.AddIndex(
            model_name='payment',
            index=models.Index(fields=['student'], name='payments_student_idx'),
        ),
        
        # Step 7: Add PaymentTransaction indexes
        migrations.AddIndex(
            model_name='paymenttransaction',
            index=models.Index(fields=['payment', 'payment_date'], name='payment_trx_payment_date_idx'),
        ),
        migrations.AddIndex(
            model_name='paymenttransaction',
            index=models.Index(fields=['payment_date'], name='payment_trx_date_idx'),
        ),
        migrations.AddIndex(
            model_name='paymenttransaction',
            index=models.Index(fields=['reference_number'], name='payment_trx_ref_idx'),
        ),
        
        # Step 8: Add unique_together constraint for Payment
        migrations.AlterUniqueTogether(
            name='payment',
            unique_together={('payment_event', 'student')},
        ),
        
        # Step 9: Alter Payment ordering
        migrations.AlterModelOptions(
            name='payment',
            options={'ordering': ['-created_at']},
        ),
    ]
