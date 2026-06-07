"""
Script to create the MySQL database if it doesn't exist.
Run this before applying migrations.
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
    
    # Create database if it doesn't exist
    cursor.execute(f"CREATE DATABASE IF NOT EXISTS {DB_NAME}")
    print(f"✓ Database '{DB_NAME}' created successfully (or already exists)")
    
    cursor.close()
    connection.close()
    
except MySQLdb.Error as e:
    print(f"✗ Error creating database: {e}")
    print("\nPlease ensure:")
    print("1. XAMPP MySQL is running")
    print("2. MySQL credentials in .env are correct")
    exit(1)
