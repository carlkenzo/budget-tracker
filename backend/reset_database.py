"""
Script to drop and recreate the MySQL database.
Use this to start fresh with migrations.
"""
import MySQLdb
from decouple import config

# Load environment variables
DB_NAME = config('DB_NAME', default='budget_tracker_db')
DB_USER = config('DB_USER', default='root')
DB_PASSWORD = config('DB_PASSWORD', default='')
DB_HOST = config('DB_HOST', default='localhost')
DB_PORT = config('DB_PORT', default=3306, cast=int)

try:
    # Connect to MySQL without specifying a database
    connection = MySQLdb.connect(
        host=DB_HOST,
        user=DB_USER,
        password=DB_PASSWORD,
        port=DB_PORT
    )
    
    cursor = connection.cursor()
    
    # Drop database if it exists
    cursor.execute(f"DROP DATABASE IF EXISTS {DB_NAME}")
    print(f"✓ Database '{DB_NAME}' dropped")
    
    # Create database
    cursor.execute(f"CREATE DATABASE {DB_NAME}")
    print(f"✓ Database '{DB_NAME}' created successfully")
    
    cursor.close()
    connection.close()
    
except MySQLdb.Error as e:
    print(f"✗ Error resetting database: {e}")
    exit(1)
