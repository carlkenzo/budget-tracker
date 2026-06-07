"""
Custom MySQL database backend for compatibility with older MariaDB versions (10.4.x).
This backend disables features not supported in MariaDB 10.4.
"""
from django.db.backends.mysql.base import DatabaseWrapper as MySQLDatabaseWrapper
from .features import DatabaseFeatures


class DatabaseWrapper(MySQLDatabaseWrapper):
    """Custom database wrapper that bypasses version checks."""
    
    features_class = DatabaseFeatures
    
    def check_database_version_supported(self):
        """Skip database version check for older MariaDB."""
        pass
