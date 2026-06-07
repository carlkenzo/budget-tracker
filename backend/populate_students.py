"""
Script to populate the database with BSIT students organized by year level.
"""
import os
import django
import sys

# Setup Django environment
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'budget_tracker.settings')
django.setup()

from api.models import Student

def populate_students():
    """Populate the database with students grouped by year level."""
    
    students_data = [
        # 1st Year BSIT
        {"full_name": "Abragon, Mark Yves", "year_level": "1st Year"},
        {"full_name": "Abuel, Harold", "year_level": "1st Year"},
        {"full_name": "Alcala, Allen Vaughn", "year_level": "1st Year"},
        {"full_name": "Alviso, Dave Matthew", "year_level": "1st Year"},
        {"full_name": "Bamba, Allexis Kaizer D.", "year_level": "1st Year"},
        {"full_name": "Boongaling, Jerohmeil", "year_level": "1st Year"},
        {"full_name": "Burtenshaw, Matthew", "year_level": "1st Year"},
        {"full_name": "Castro, Rassel", "year_level": "1st Year"},
        {"full_name": "Cavida, Zymon", "year_level": "1st Year"},
        {"full_name": "Cruz, Princess Shiera", "year_level": "1st Year"},
        {"full_name": "Dela Cruz, Francheska", "year_level": "1st Year"},
        {"full_name": "Ferrer, Ma. Angelica", "year_level": "1st Year"},
        {"full_name": "Francia, Gweneth", "year_level": "1st Year"},
        {"full_name": "Garcia, Rafael", "year_level": "1st Year"},
        {"full_name": "Gonzales, Louise Gene", "year_level": "1st Year"},
        {"full_name": "Jose, Aliyah", "year_level": "1st Year"},
        {"full_name": "Marquez, John Timothy", "year_level": "1st Year"},
        {"full_name": "Mendoza, John Bernard", "year_level": "1st Year"},
        {"full_name": "Nicholas, Rob Louie", "year_level": "1st Year"},
        {"full_name": "Ontolan, Jimboy", "year_level": "1st Year"},
        {"full_name": "Palillo, Ashley Jhoy", "year_level": "1st Year"},
        {"full_name": "Pizarro, Juan Miguel", "year_level": "1st Year"},
        {"full_name": "Rodriguez, John Paul", "year_level": "1st Year"},
        {"full_name": "Salvacion, Prince Patrick", "year_level": "1st Year"},
        {"full_name": "Sacristia, Emmanuel", "year_level": "1st Year"},
        {"full_name": "Uriarte, Aljohn", "year_level": "1st Year"},
        {"full_name": "Ursolino, Jereco", "year_level": "1st Year"},
        {"full_name": "Villatuya, Emman", "year_level": "1st Year"},
        
        # 2nd Year
        {"full_name": "Bataller Magtibay, Mj", "year_level": "2nd Year"},
        {"full_name": "Bautista, Chlarize", "year_level": "2nd Year"},
        {"full_name": "Espiritu, Kurt Mikkhail", "year_level": "2nd Year"},
        {"full_name": "Gonzales, Joash Paul", "year_level": "2nd Year"},
        {"full_name": "Jose, Nicholo", "year_level": "2nd Year"},
        {"full_name": "Llego, Danito", "year_level": "2nd Year"},
        {"full_name": "Lopez, Mark", "year_level": "2nd Year"},
        {"full_name": "Lucing, John Marco", "year_level": "2nd Year"},
        {"full_name": "Mañago, Roland", "year_level": "2nd Year"},
        {"full_name": "Marquez, Erich Fhey", "year_level": "2nd Year"},
        {"full_name": "Meligrito, Luis Gerico", "year_level": "2nd Year"},
        {"full_name": "Nabong, Zachary", "year_level": "2nd Year"},
        {"full_name": "Natividad, James Brian N.", "year_level": "2nd Year"},
        {"full_name": "Nicolas, Kenneth Dave", "year_level": "2nd Year"},
        {"full_name": "Raffie, John", "year_level": "2nd Year"},
        
        # 3rd Year
        {"full_name": "Atienza, Warien", "year_level": "3rd Year"},
        {"full_name": "Atendido, Kory Chester", "year_level": "3rd Year"},
        {"full_name": "Bico, Kherlyn Trinidad", "year_level": "3rd Year"},
        {"full_name": "Cueto, Kate Quimora", "year_level": "3rd Year"},
        {"full_name": "De Mesa, Nico", "year_level": "3rd Year"},
        {"full_name": "Deligente, James Berniel", "year_level": "3rd Year"},
        {"full_name": "Duro, Keybe M.", "year_level": "3rd Year"},
        {"full_name": "Eta, Mon Gabriel", "year_level": "3rd Year"},
        {"full_name": "Monsalve, Dan Cedreck", "year_level": "3rd Year"},
        {"full_name": "Ortega, Dave Marione", "year_level": "3rd Year"},
        {"full_name": "Panganiban, Benjamine Andrei", "year_level": "3rd Year"},
        {"full_name": "Remolin, Carl Vincent", "year_level": "3rd Year"},
        {"full_name": "Ritardo, Justin Timothy", "year_level": "3rd Year"},
        
        # 4th Year
        {"full_name": "Abrea, Jude Ivan", "year_level": "4th Year"},
        {"full_name": "Almaden, Justine Jude", "year_level": "4th Year"},
        {"full_name": "Alvarez, Mark Louie", "year_level": "4th Year"},
        {"full_name": "Benavente, Carl Kenzo", "year_level": "4th Year"},
        {"full_name": "Cananca, Mark Jovan", "year_level": "4th Year"},
        {"full_name": "Del Monte, Reiner", "year_level": "4th Year"},
        {"full_name": "Dumaop, Andrei", "year_level": "4th Year"},
        {"full_name": "Felicisimo, John Gregg", "year_level": "4th Year"},
        {"full_name": "Forbes, Alessandra", "year_level": "4th Year"},
        {"full_name": "Madrid, Mark Vincent", "year_level": "4th Year"},
        {"full_name": "Maningas, Genesis Johann", "year_level": "4th Year"},
        {"full_name": "Marte, John Zeus", "year_level": "4th Year"},
        {"full_name": "Nanadiego, Dale", "year_level": "4th Year"},
        {"full_name": "Pabon, Vincent", "year_level": "4th Year"},
        {"full_name": "Rabina, Jacob", "year_level": "4th Year"},
    ]
    
    created_count = 0
    skipped_count = 0
    
    for idx, student_data in enumerate(students_data, start=1):
        # Generate student ID based on year level and sequence
        year_level = student_data["year_level"]
        year_prefix = year_level.split()[0][0]  # Get first character (1, 2, 3, 4)
        student_id = f"BSIT-{year_prefix}Y-{idx:03d}"
        
        # Generate email from full name
        name_parts = student_data["full_name"].replace(",", "").lower().split()
        email = f"{'.'.join(name_parts[:2])}@student.edu.ph"
        
        # Determine enrollment year based on year level (assuming current year is 2025)
        year_map = {
            "1st Year": 2025,
            "2nd Year": 2024,
            "3rd Year": 2023,
            "4th Year": 2022,
        }
        enrollment_year = year_map[year_level]
        
        # Check if student already exists
        if Student.objects.filter(student_id=student_id).exists():
            print(f"Skipped: {student_data['full_name']} (already exists)")
            skipped_count += 1
            continue
        
        # Create student record
        student = Student.objects.create(
            student_id=student_id,
            full_name=student_data["full_name"],
            email=email,
            phone_number=f"+63-9{idx:09d}",  # Generate dummy phone numbers
            enrollment_year=enrollment_year,
            year_level=year_level,
            program="BSIT"
        )
        
        print(f"Created: {student.full_name} ({student.student_id}) - {student.year_level}")
        created_count += 1
    
    print(f"\n{'='*60}")
    print(f"Summary:")
    print(f"  Created: {created_count} students")
    print(f"  Skipped: {skipped_count} students (already exist)")
    print(f"  Total: {len(students_data)} students")
    print(f"{'='*60}")

if __name__ == "__main__":
    print("Starting student population...")
    print(f"{'='*60}\n")
    populate_students()
    print("\nStudent population completed!")
