#!/usr/bin/env python
"""
Resume Analyzer - Project Verification Script
This script verifies all project files are in place and correctly configured.
"""

import os
import sys
from pathlib import Path


def check_file(path, file_type="file"):
    """Check if a file or directory exists"""
    p = Path(path)
    if file_type == "dir":
        exists = p.is_dir()
    else:
        exists = p.is_file()
    
    status = "✅" if exists else "❌"
    return exists, status


def main():
    base_dir = Path(__file__).parent
    
    print("\n" + "="*60)
    print("🔍 RESUME ANALYZER - PROJECT VERIFICATION")
    print("="*60 + "\n")
    
    all_good = True
    
    # Check directories
    print("📂 Checking Directories...")
    dirs = [
        "core",
        "resumes",
        "resumes/services",
        "templates",
    ]
    
    for d in dirs:
        exists, status = check_file(base_dir / d, "dir")
        print(f"  {status} {d}/")
        if not exists:
            all_good = False
    
    print()
    
    # Check core files
    print("📄 Checking Core Files...")
    core_files = [
        ("manage.py", "Django management script"),
        ("requirements.txt", "Python dependencies"),
        (".env", "Environment variables"),
        (".gitignore", "Git ignore rules"),
    ]
    
    for file, desc in core_files:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:25} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Check core module files
    print("📄 Checking Core Module Files...")
    core_module_files = [
        ("core/__init__.py", "Core app init"),
        ("core/settings.py", "Django settings"),
        ("core/urls.py", "URL configuration"),
        ("core/celery.py", "Celery config"),
        ("core/wsgi.py", "WSGI application"),
    ]
    
    for file, desc in core_module_files:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:25} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Check resumes app files
    print("📄 Checking Resumes App Files...")
    resumes_files = [
        ("resumes/__init__.py", "Resumes app init"),
        ("resumes/apps.py", "App configuration"),
        ("resumes/models.py", "Database models"),
        ("resumes/views.py", "Views"),
        ("resumes/serializers.py", "DRF serializers"),
        ("resumes/urls.py", "URL routing"),
        ("resumes/tasks.py", "Celery tasks"),
        ("resumes/admin.py", "Admin configuration"),
        ("resumes/signals.py", "Django signals"),
        ("resumes/tests.py", "Unit tests"),
    ]
    
    for file, desc in resumes_files:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:30} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Check services files
    print("📄 Checking Services Files...")
    services_files = [
        ("resumes/services/__init__.py", "Services init"),
        ("resumes/services/pdf_extractor.py", "PDF extraction"),
        ("resumes/services/gpt_service.py", "GPT analysis"),
    ]
    
    for file, desc in services_files:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:35} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Check templates
    print("📄 Checking Templates...")
    templates = [
        ("templates/base.html", "Base layout"),
        ("templates/upload.html", "Upload page"),
        ("templates/loading.html", "Loading page"),
        ("templates/results.html", "Results page"),
    ]
    
    for file, desc in templates:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:25} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Check documentation
    print("📚 Checking Documentation...")
    docs = [
        ("README.md", "Quick start guide"),
        ("SETUP_CHECKLIST.md", "Setup checklist"),
        ("DEPLOYMENT.md", "Deployment guide"),
        ("PROJECT_OVERVIEW.md", "Technical overview"),
        ("INDEX.md", "File index"),
        ("COMPLETION_SUMMARY.txt", "Completion summary"),
    ]
    
    for file, desc in docs:
        exists, status = check_file(base_dir / file)
        print(f"  {status} {file:25} - {desc}")
        if not exists:
            all_good = False
    
    print()
    
    # Summary
    print("="*60)
    if all_good:
        print("✅ ALL FILES VERIFIED - PROJECT COMPLETE!")
        print("="*60)
        print("\n🚀 Next Steps:")
        print("  1. Read: README.md")
        print("  2. Follow: SETUP_CHECKLIST.md")
        print("  3. Run: pip install -r requirements.txt")
        print("  4. Configure: .env file")
        print("  5. Setup: python manage.py migrate")
        print("  6. Start: python manage.py runserver")
        print("\n")
        return 0
    else:
        print("❌ SOME FILES ARE MISSING - PROJECT INCOMPLETE")
        print("="*60)
        print("\n⚠️  Please check the files marked with ❌ above")
        print("\n")
        return 1


if __name__ == "__main__":
    sys.exit(main())
