import argparse
import sys
import os

# Ensure backend directory is in python path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))

from app.database import SessionLocal, engine, Base
from app.models.user import User
from app.routes.auth import get_password_hash
from app.models.conversation import ConversationLog # Import to register with Base metadata

def create_super_admin(username, email, password):
    # Initialize all database tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    try:
        # Check if username or email already exists
        existing_user = db.query(User).filter((User.username == username) | (User.email == email)).first()
        if existing_user:
            print(f"Error: User with username '{username}' or email '{email}' already exists.")
            # Upgrade user to super_admin if requested
            confirm = input("Would you like to upgrade this user to super_admin? (y/n): ")
            if confirm.lower() == 'y':
                existing_user.role = "super_admin"
                db.commit()
                print(f"Success: Upgraded '{username}' to super_admin!")
            return
        
        # Hash password and create super_admin
        hashed_password = get_password_hash(password)
        new_admin = User(
            username=username,
            email=email,
            full_name="System Super Admin",
            hashed_password=hashed_password,
            disabled=False,
            role="super_admin"
        )
        db.add(new_admin)
        db.commit()
        print(f"Success: Created super_admin user '{username}' successfully!")
    except Exception as e:
        print(f"Failed to create super admin: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Create or upgrade a super_admin user.")
    parser.add_argument("--username", required=True, help="Username of the super admin")
    parser.add_argument("--email", required=True, help="Email of the super admin")
    parser.add_argument("--password", required=True, help="Password of the super admin")
    
    args = parser.parse_args()
    create_super_admin(args.username, args.email, args.password)
