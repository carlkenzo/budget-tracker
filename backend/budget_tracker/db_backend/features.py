"""
Custom database features for older MariaDB versions.
"""
from django.db.backends.mysql.features import DatabaseFeatures as MySQLDatabaseFeatures


class DatabaseFeatures(MySQLDatabaseFeatures):
    """Custom features that disable RETURNING clause for MariaDB 10.4."""
    
    # Disable RETURNING clause (not supported in MariaDB 10.4)
    can_return_columns_from_insert = False
    can_return_rows_from_bulk_insert = False
